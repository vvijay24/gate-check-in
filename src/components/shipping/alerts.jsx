import { useEffect, useRef, useState } from 'react'
import * as ui from '../../ui'
import { Icon } from '../../icons'
import { clock12, clockTime, duration, minutesLate } from '../../time'
import { DOCKS } from '../../yard'
import { isDrop } from '../../metrics'
import { awaitingRelease, inYard } from '../../handoff'
import { STAGES, currentStage } from '../../stages'
import { detentionClockStart, detentionState } from '../../detention'
import { REASONS, reasonById, suggestReason } from '../../delayReasons'
import { contactFor } from '../../schedule'
import { DETENTION } from '../../turnaround/targets'
import { dockKey, occupiedDocks } from '../AssignDock'
import { FoldButton, usePanel } from './collapse'

// Shipping → Live board: "Alerts · act now". Open problems, worst first: red before amber, and within each
// type the one furthest gone first. Every alert is worked out from the live data each time the board
// refreshes, so it clears by itself once its cause is fixed. Each row has one action: Call carrier (LATE),
// Assign Dock N (when a dock is free for the truck) or Log reason (a short list of the reasons that fit).

const MIN = 60000
// Product above this is a TEMP alert (°F, the load sheet's box reading).
export const TEMP_MAX_F = 40
// A pickup this close to the end of its free time is AT RISK (minutes).
const AT_RISK_MIN = 30
// A booked truck not checked in this long after its time is LATE (minutes).
const LATE_AFTER_MIN = 30
// A dropped trailer needs a dock this long before its pickup: loading (the top of its target) plus 30 min.
const DROP_LEAD_MIN = STAGES.load.max + 30
const FREE_MS = DETENTION.freeMin * MIN

// The alert types, in the order they're listed (worst first). `tone`: red or amber. `reasons`: what Log
// reason offers (null = every reason).
export const ALERTS = {
  detention: { tag: 'DETENTION', tone: 'red', reasons: null },
  temp: { tag: 'TEMP', tone: 'red', reasons: ['temp', 'precool', 'qa', 'other'] },
  seal: { tag: 'MISSING SEAL/DOC', tone: 'red', reasons: ['paperwork', 'qa', 'inspection', 'other'] },
  risk: { tag: 'AT RISK', tone: 'amber', reasons: ['dock', 'order', 'crew', 'equipment', 'other'] },
  drop: { tag: 'DROP DUE', tone: 'amber', reasons: ['dock', 'crew', 'equipment', 'other'] },
  late: { tag: 'LATE', tone: 'amber', reasons: null },
  nodock: { tag: 'NO DOCK FREE', tone: 'amber', reasons: ['dock', 'crew', 'equipment', 'other'] },
}
const TYPE_ORDER = Object.keys(ALERTS)
const TONE = {
  red: { pill: 'border-danger/30 bg-danger-soft text-danger', icon: 'warning' },
  amber: { pill: 'border-warn-edge/50 bg-warn text-warn-ink', icon: 'waiting' },
}

const loadType = (e) => (isDrop(e) ? 'Drop trailer' : 'Pickup')
const loadNo = (e) => e.pickupNumber || `Trailer ${e.trailerNumber}`
const dockWords = (e) => (e.dockDoor ? `Dock ${e.dockDoor}` : inYard(e) ? 'Released' : 'No dock')
// Where a truck is now, in a few words.
const whereNow = (e) => {
  if (!e.dockDoor) return e.orderReadyAt ? 'waiting for a dock' : 'waiting for its order'
  const st = currentStage(e)
  return st ? STAGES[st.key]?.label.toLowerCase() ?? 'at the dock' : 'at the dock'
}

// SAMPLE until bookings carry it: a dropped trailer's pickup time is the booking with the same order no.
// (not its own drop-off booking), else the time the sample gave it.
export function dropPickupMs(e, schedule) {
  const b = schedule.find((a) => a.orderNo && a.orderNo === e.pickupNumber && a.entryId !== e.id)
  return b?.ms ?? e.dropPickupAt ?? null
}

// Every open alert, worst first. Each: { key, type, tone, line, reason, ... } plus what its action needs:
// `e` (the truck), `a` (a booking), `ids` (NO DOCK FREE: every waiting truck) and `dock` (a free dock).
export function alertsFor({ entries, schedule, now, plan, calls = {} }) {
  const out = []
  const onSite = entries.filter((e) => !e.timeOut)
  const busy = occupiedDocks(entries)
  const free = DOCKS.filter((d) => !busy.has(dockKey(d)))
  // A free dock for this truck: the one the line-up gives it, else one nobody in line is promised.
  const promised = new Map((plan?.rows ?? []).filter((x) => x.inMin === 0).map((x) => [dockKey(x.dock), x.e.id]))
  const dockFor = (e) => free.find((d) => promised.get(dockKey(d)) === e.id) ?? free.find((d) => !promised.has(dockKey(d))) ?? free[0]
  const canAssign = (e) => !e.dockDoor && !inYard(e) && free.length > 0
  const push = (type, sort, rest) => out.push({ type, tone: ALERTS[type].tone, sort, ...rest })

  for (const e of onSite) {
    const head = { e, line: [loadType(e), loadNo(e), dockWords(e)] }
    const det = detentionState(e, now)
    // DETENTION: a pickup on site past its free time.
    if (det?.level === 'over') {
      const over = now - detentionClockStart(e) - FREE_MS
      push('detention', -over, { key: 'detention-' + e.id, ...head, reason: `${duration(over)} past free time · about $${Math.round(det.fee)} so far` })
    }
    // AT RISK: a pickup within 30 minutes of the end of its free time.
    else if (!isDrop(e) && (minutesLate(e) ?? 0) <= DETENTION.lateGraceMin) {
      const left = FREE_MS - (now - detentionClockStart(e))
      if (left > 0 && left <= AT_RISK_MIN * MIN)
        push('risk', left, { key: 'risk-' + e.id, ...head, reason: `Free time ends in ${duration(left)} · ${whereNow(e)}`, dock: canAssign(e) ? dockFor(e) : null })
    }
    // TEMP: the load sheet's box reading is above 40 °F.
    const box = e.loadSheet?.boxTemp
    if (box != null && box > TEMP_MAX_F) push('temp', -box, { key: 'temp-' + e.id, ...head, reason: `Box at ${box} °F, above ${TEMP_MAX_F} °F` })
    // MISSING SEAL/DOC: passed inspection and waiting for release, but no seal recorded.
    if (awaitingRelease(e) && !String(e.loadingInspection?.sealApplied ?? '').trim())
      push('seal', e.loadingInspection.savedAt ?? 0, { key: 'seal-' + e.id, ...head, reason: 'Passed inspection, no seal number recorded' })
    // DROP DUE: an empty drop trailer with no dock, whose pickup is closer than loading time plus 30 min.
    if (isDrop(e) && !e.dockDoor && !inYard(e) && !e.loadFinishedAt) {
      const pickup = dropPickupMs(e, schedule)
      if (pickup != null && pickup - now < DROP_LEAD_MIN * MIN) {
        const left = pickup - now
        push('drop', pickup, {
          key: 'drop-' + e.id,
          ...head,
          reason:
            left > 0
              ? `Pickup booked ${clockTime(pickup)} · ${duration(left)} left, loading takes up to ${STAGES.load.max} min`
              : `Pickup booked ${clockTime(pickup)} · the pickup time has passed and it isn't loaded`,
          dock: canAssign(e) ? dockFor(e) : null,
        })
      }
    }
  }

  // LATE: a booked truck with no check-in 30 minutes after its time.
  for (const a of schedule) {
    if (a.entryId) continue
    const past = now - a.ms
    if (past <= LATE_AFTER_MIN * MIN) continue
    push('late', -past, {
      key: 'late-' + a.id,
      a,
      line: [a.type === 'Drop Trailer' ? 'Drop trailer' : 'Pickup', a.orderNo, a.carrier === 'Pickup' ? `${a.customer} (own truck)` : a.carrier],
      reason: `Booked ${clock12(a.time)} · ${duration(past)} late, not checked in`,
      calledAt: calls[a.id],
    })
  }

  // NO DOCK FREE: one row for every truck whose order is ready while all docks are busy.
  const waiting = onSite.filter((e) => !e.dockDoor && !inYard(e) && e.orderReadyAt)
  if (!free.length && waiting.length) {
    const soonest = (plan?.rows ?? []).filter((r) => r.inMin > 0).sort((x, y) => x.inMin - y.inMin)[0]
    push('nodock', 0, {
      key: 'nodock',
      ids: waiting.map((e) => e.id),
      waiting,
      line: [`${waiting.length} truck${waiting.length === 1 ? '' : 's'} ready`, `All ${DOCKS.length} docks busy`],
      reason: soonest ? `Next dock free in about ${Math.max(1, Math.round(soonest.inMin))} min` : 'Every dock is busy',
    })
  }

  return out.sort((x, y) => (x.tone === y.tone ? 0 : x.tone === 'red' ? -1 : 1) || TYPE_ORDER.indexOf(x.type) - TYPE_ORDER.indexOf(y.type) || x.sort - y.sort)
}

// ---------------------------------------------------------------- Log reason
// A button; tapped, it turns into a list of the reasons that fit the alert. Picking one saves it at once.
// Once a reason is saved the row says so, with Change to pick again.
export function LogReason({ alert, now, onDelayReason, id, label = 'Log reason' }) {
  const [open, setOpen] = useState(false)
  const sel = useRef(null)
  useEffect(() => {
    if (open) sel.current?.focus()
  }, [open])
  const trucks = alert.waiting ?? [alert.e]
  const saved = trucks.every((e) => e.delayReason) ? reasonById(trucks[0].delayReason.id) : null
  const same = saved && trucks.every((e) => reasonById(e.delayReason.id)?.id === saved.id)
  // The reasons for this alert; for DETENTION every reason, the one suggested for the truck first.
  const ids = ALERTS[alert.type].reasons ?? (() => {
    const sug = alert.e ? suggestReason(alert.e, now)?.reason.id : null
    return [...(sug ? [sug] : []), ...REASONS.map((r) => r.id).filter((x) => x !== sug)]
  })()
  const save = (reasonId) => {
    setOpen(false)
    onDelayReason(alert.ids ?? alert.e.id, reasonId)
  }

  if (open)
    return (
      <>
        <label htmlFor={id} className="sr-only">
          Reason for {alert.line.join(', ')}
        </label>
        <select
          id={id}
          ref={sel}
          value=""
          onChange={(ev) => ev.target.value && save(ev.target.value)}
          onBlur={() => setOpen(false)}
          onKeyDown={(ev) => ev.key === 'Escape' && setOpen(false)}
          className="min-h-11 max-w-[240px] cursor-pointer rounded-[10px] border-[1.5px] border-signal bg-panel px-2.5 text-[14px] font-semibold text-ink"
        >
          <option value="" disabled>
            Pick a reason…
          </option>
          {ids.map((x) => (
            <option key={x} value={x}>
              {reasonById(x)?.label}
            </option>
          ))}
        </select>
      </>
    )
  if (saved)
    return (
      <span className="inline-flex flex-wrap items-center justify-end gap-x-2 text-[13px]">
        <span className="text-muted">
          Reason: <b className="font-semibold text-ink">{same ? saved.label : 'logged'}</b>
        </span>
        <button type="button" onClick={() => setOpen(true)} className="min-h-11 cursor-pointer px-1 font-semibold text-signal hover:underline">
          Change
        </button>
      </span>
    )
  return (
    <button type="button" onClick={() => setOpen(true)} className={ui.btnSmall + ' whitespace-nowrap'}>
      <Icon name="edit" size={16} />
      {label}
    </button>
  )
}

function Action({ alert, now, onCall, onAssignDock, onDelayReason }) {
  if (alert.type === 'late') {
    const c = contactFor(alert.a)
    return (
      <span className="inline-flex flex-wrap items-center justify-end gap-2">
        {alert.calledAt && <span className="text-[13px] font-semibold whitespace-nowrap text-ok">Called {clockTime(alert.calledAt)}</span>}
        <a href={`tel:${c.phone.replace(/\D/g, '')}`} onClick={() => onCall(alert.a.id)} className={ui.btnSmall + ' whitespace-nowrap'}>
          <Icon name="phone" size={16} />
          {alert.calledAt ? 'Call again' : 'Call carrier'}
        </a>
      </span>
    )
  }
  if (alert.dock)
    return (
      <button
        type="button"
        onClick={() => onAssignDock(alert.e.id, alert.dock)}
        aria-label={`Assign trailer ${alert.e.trailerNumber} to Dock ${alert.dock}`}
        className={ui.btnSmallPrimary + ' whitespace-nowrap'}
      >
        <Icon name="dock" size={16} />
        Assign Dock {alert.dock}
      </button>
    )
  return <LogReason alert={alert} now={now} onDelayReason={onDelayReason} id={`reason-${alert.key}`} />
}

// On a desktop there is room for 10 before "Show more".
const SHOW = 10

export function AlertsPanel({ alerts, now, onCall, onAssignDock, onDelayReason }) {
  const [all, setAll] = useState(false)
  const [open, toggle] = usePanel('alerts')
  const red = alerts.filter((x) => x.tone === 'red').length
  const shown = all ? alerts : alerts.slice(0, SHOW)
  return (
    <section aria-labelledby="alerts-title" className="min-w-0 overflow-hidden rounded-xl border border-hair bg-panel shadow-card">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
        <h3 id="alerts-title" className="text-[17px] font-bold">
          Alerts · act now
        </h3>
        <span
          className={
            'rounded-full px-2.5 py-0.5 text-[13px] font-bold tabular-nums ' +
            (red ? 'bg-danger-soft text-danger' : alerts.length ? 'bg-warn text-warn-ink' : 'bg-ok-soft text-ok')
          }
        >
          {alerts.length} open
        </span>
        <span className="ml-auto text-[13px] text-muted max-sm:hidden">Worst first · clears when fixed</span>
        <FoldButton open={open} onToggle={toggle} name="Alerts" controls="alerts-body" className="max-sm:ml-auto" />
      </div>
      {/* Folded: the header with its count stays (red while any red alert is open). */}
      <div id="alerts-body" hidden={!open}>
      {alerts.length ? (
        <>
          <ul className="divide-y divide-hair border-t border-hair">
            {shown.map((x) => {
              const t = ALERTS[x.type]
              return (
                <li key={x.key} className="grid grid-cols-[minmax(0,1fr)] items-center gap-x-4 gap-y-2 px-4 py-3 sm:grid-cols-[150px_minmax(0,1fr)_auto]">
                  <span className={'inline-flex w-fit items-center gap-1 rounded-md border px-1.5 text-[12px] leading-[22px] font-bold tracking-wide whitespace-nowrap ' + TONE[t.tone].pill}>
                    <Icon name={TONE[t.tone].icon} size={14} />
                    {t.tag}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold">
                      {x.line.map((part, i) => (
                        <span key={i}>
                          {i > 0 && <span className="font-normal text-muted"> · </span>}
                          <span className={i === 1 ? 'code font-semibold' : ''}>{part}</span>
                        </span>
                      ))}
                    </p>
                    <p className={'text-[14px] leading-snug ' + (t.tone === 'red' ? 'text-danger' : 'text-muted')}>{x.reason}</p>
                  </div>
                  <div className="flex justify-start sm:justify-end">
                    <Action alert={x} now={now} onCall={onCall} onAssignDock={onAssignDock} onDelayReason={onDelayReason} />
                  </div>
                </li>
              )
            })}
          </ul>
          {alerts.length > SHOW && (
            <button type="button" onClick={() => setAll((v) => !v)} className={ui.btnGhost + ' mx-1 my-1.5'}>
              {all ? 'Show fewer' : `Show ${alerts.length - SHOW} more`}
            </button>
          )}
        </>
      ) : (
        <p className="flex items-center gap-2 border-t border-hair px-4 py-4 text-[15px] text-muted">
          <Icon name="done" size={18} className="text-ok" />
          No open alerts. A truck shows up here when something needs action.
        </p>
      )}
      </div>
    </section>
  )
}
