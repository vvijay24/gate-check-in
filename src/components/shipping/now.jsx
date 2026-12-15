import { useState } from 'react'
import * as ui from '../../ui'
import { Icon } from '../../icons'
import { arrivalMs, clock12, clockTime, duration } from '../../time'
import { DOCKS } from '../../yard'
import { isDrop } from '../../metrics'
import { atDockNow, awaitingRelease, inYard, isReleased } from '../../handoff'
import { STAGES, checkedInAt, currentStage, inspectionSavedAt, toneOf } from '../../stages'
import { detentionClockStart, detentionState } from '../../detention'
import { ASK_AFTER_MIN, REASONS, suggestReason } from '../../delayReasons'
import { contactFor, needsStaging, NO_SHOW_MIN } from '../../schedule'
import { HANDOFFS } from '../../impactSettings'
import { loadSummary, palletLine, productLine } from '../../loadSheet'
import { DETENTION } from '../../turnaround/targets'
import { dockKey, occupiedDocks } from '../AssignDock'
import { bookingState } from '../gate/GateHome'
import { LineUp, estimate } from './lineup'

// Shipping → Live board: "Action required" (one list of what to do, most urgent first) beside "Coming up"
// (the next bookings), then the dock wall (which docks are free, and who is next), the line-up waiting for a
// dock, and "Everyone on site" (folded at the bottom).

const MIN = 60000
const HOUR = 60 * MIN
const ORDER_MAX = STAGES.orderWait.max
const RELEASE_MAX = HANDOFFS.find((h) => h.key === 'toReleaseMs').target
const FREE_MS = DETENTION.freeMin * MIN
const DOCK_STEPS = [
  { key: 'preload', label: 'Getting ready', color: 'var(--color-chart-live)' },
  { key: 'load', label: 'Loading', color: 'var(--color-yard-load)' },
  { key: 'inspect', label: 'Inspection', color: 'var(--color-yard-insp)' },
]
// A trailer #, order no. or time inside a sentence, in DM Mono.
const Code = ({ children }) => <span className="code">{children}</span>
// A customer picking up with its own truck books under the carrier "Pickup".
export const carrierOf = (a) => (a.carrier === 'Pickup' ? `${a.customer} (own truck)` : a.carrier)
const entryCarrier = (e) => (e.truckName === 'Pickup' && e.customerPickupFor ? `${e.customerPickupFor} (own truck)` : e.truckName || '—')
const freeDocks = (entries) => {
  const busy = occupiedDocks(entries)
  return DOCKS.filter((d) => !busy.has(dockKey(d)))
}

// ---------------------------------------------------------------- Dock wall
function bayProgress(e, now) {
  const st = currentStage(e)
  if (!st) return null
  const at = st.key === 'checkout' ? 3 : DOCK_STEPS.findIndex((s) => s.key === st.key)
  const stage = STAGES[st.key]
  const minutes = (now - st.since) / MIN
  const fill = DOCK_STEPS.map((_, i) => (i < at ? 1 : i === at ? Math.min(1, minutes / stage.max) : 0))
  const name = st.recheck ? 'Re-check' : st.key === 'checkout' ? (isReleased(e) ? 'Released, leaving' : 'Passed, waiting for release') : stage.label
  return { fill, name, time: duration(now - st.since), tone: toneOf(minutes, stage) }
}

// `plan` (lineup.jsx): each dock's next truck in the line-up and when a busy dock should be free.
// Desk card on the right of the Live board: one tile per dock, two across. Busy: when it should be free
// and who is next (tap for the entry). Free: green, with Assign for the first truck in line.
// `picking`: a truck sent from Records to get a dock; every free dock offers it, until it has one.
export function DockWall({ entries, now, plan, picking, onCancelPick, onView, onAssignDock }) {
  const busy = occupiedDocks(entries)
  const open = DOCKS.filter((d) => !busy.has(dockKey(d)))
  return (
    <section aria-labelledby="dock-wall-title" className={BOX + ' min-w-0 px-4 pt-3 pb-4'}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 id="dock-wall-title" className="text-[17px] font-bold">
          Docks
        </h3>
        <span className="ml-auto text-[14px] text-muted">
          {open.length ? (
            <>
              <b className="font-semibold text-ok">{open.length} free</b> · {DOCKS.length - open.length} busy
            </>
          ) : (
            `All ${DOCKS.length} busy`
          )}
        </span>
      </div>
      {picking && (
        <div role="status" className="mt-3 grid gap-1 rounded-lg border border-hair bg-signal-tint px-3 py-2 text-[14px]">
          <b>
            {open.length ? (
              <>
                Pick a dock for trailer <Code>{picking.trailerNumber}</Code>
              </>
            ) : (
              <>
                Every dock is busy. Trailer <Code>{picking.trailerNumber}</Code> is number {plan.rows.findIndex((r) => r.e.id === picking.id) + 1} in line.
              </>
            )}
          </b>
          <button type="button" onClick={onCancelPick} className={ui.btnGhost + ' -ml-3 w-fit'}>
            <Icon name="close" size={16} />
            Cancel
          </button>
        </div>
      )}
      <ol className="mt-3 grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2.5">
        {DOCKS.map((d) => {
          const e = busy.get(dockKey(d))
          const next = !e && picking ? picking : plan.next.get(dockKey(d))
          const freeIn = plan.freeIn.get(dockKey(d))
          const p = e && bayProgress(e, now)
          // A failed inspection holds the dock until the re-check passes, so its free time can't be guessed.
          const failed = !!(e && currentStage(e)?.recheck)
          const head = (on) => (
            <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <b className="text-[15px] whitespace-nowrap">Dock {d}</b>
              <span className={'rounded-md border px-1.5 text-[12px] leading-[20px] ' + (on ? 'border-ok/40 bg-panel text-ok' : 'border-line bg-panel text-muted')}>{on ? 'Free' : 'Busy'}</span>
            </span>
          )
          return (
            <li key={d} className="grid min-w-0">
              {e ? (
                <button
                  type="button"
                  onClick={() => onView(e.id)}
                  title={`Trailer ${e.trailerNumber}, ${entryCarrier(e)}\n${palletLine(e)}${productLine(e) ? `\n${productLine(e)}` : ''}${p ? `\n${p.name}, ${p.time} in this step` : ''}`}
                  aria-label={`Dock ${d}: busy with trailer ${e.trailerNumber}, ${entryCarrier(e)}, ${loadSummary(e)}${failed ? ', failed inspection, re-check' : p ? `, ${p.name}, ${p.time}` : ''}${!failed && freeIn ? `, free in about ${estimate(freeIn)}` : ''}${next ? `, next ${next.trailerNumber}` : ''}. Open the entry.`}
                  className="grid min-h-[104px] cursor-pointer content-start gap-1 rounded-lg border border-hair bg-panel px-3 py-2.5 text-left transition-colors duration-150 hover:border-signal-bright hover:bg-signal-tint"
                >
                  {head(false)}
                  {p && (
                    <span className={'flex items-center gap-1 text-[13px] leading-snug font-semibold ' + (failed ? 'text-danger' : 'text-ink')}>
                      {failed && <Icon name="warning" size={14} />}
                      {failed ? 'Failed, re-check' : p.name} · {p.time}
                    </span>
                  )}
                  <span className="text-[13px] leading-snug text-muted">
                    {failed ? 'Free once the re-check passes' : freeIn ? `Free in about ${estimate(freeIn)}` : 'Free time not known yet'}
                    {next && (
                      <>
                        {' '}
                        · next <Code>{next.trailerNumber}</Code>
                      </>
                    )}
                  </span>
                </button>
              ) : (
                <div className="grid min-h-[104px] content-start gap-1 rounded-lg border border-ok/40 bg-ok-soft px-3 py-2.5">
                  {head(true)}
                  <span className="text-[13px] leading-snug text-muted">{next ? <>First in line: <span className="whitespace-nowrap"><Code>{next.trailerNumber}</Code></span></> : 'No truck ready yet'}</span>
                  {next && (
                    <button type="button" onClick={() => onAssignDock(next.id, d)} className={ui.btnSmallPrimary + ' mt-1 w-full px-2 text-[14px] whitespace-nowrap'} aria-label={`Assign trailer ${next.trailerNumber} to Dock ${d}`}>
                      Assign
                    </button>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

// ---------------------------------------------------------------- Action required
// Everything waiting on Shipping, most urgent first. `calls`: { [bookingId]: ms } (when the carrier was
// called). Each row: { key, kind, tone, rank, sort, ... }. `info` rows are shown but not counted.
// `plan` (lineup.jsx planDocks): the dock the line-up gives each waiting truck, so the first dock offered
// here is the same one the Docks card and "Waiting for a dock" show for it.
export function needsYou({ entries, schedule, now, calls = {}, plan }) {
  const rows = []
  const free = freeDocks(entries)
  // Free docks already promised to a truck in line (open now).
  const promised = new Map((plan?.rows ?? []).filter((x) => x.inMin === 0).map((x) => [dockKey(x.dock), x.e.id]))
  // A truck's free docks: its own planned dock first, then docks nobody is promised, then the rest.
  const docksFor = (e) => {
    const rank = (d) => (promised.get(dockKey(d)) === e.id ? 0 : promised.has(dockKey(d)) ? 2 : 1)
    return [...free].sort((a, b) => rank(a) - rank(b))
  }
  // a. Booked trucks 15+ min late, or no-shows.
  for (const a of schedule) {
    if (a.entryId) continue
    const s = bookingState(a, now)
    if (s.key !== 'late') continue
    const past = now - a.ms
    rows.push({ key: 'late-' + a.id, kind: 'late', tone: 'bad', rank: calls[a.id] ? 1 : 0, sort: -past, a, past, noShow: past > NO_SHOW_MIN * MIN, calledAt: calls[a.id] })
  }
  const onSite = entries.filter((e) => !e.timeOut)
  for (const e of onSite) {
    // b. Here, order not ready.
    if (!e.dockDoor && !inYard(e) && !e.orderReadyAt) {
      const wait = now - checkedInAt(e)
      // Inside the target this is normal waiting: listed quietly under the table, not counted.
      const quiet = wait <= ORDER_MAX * MIN
      rows.push({ key: 'order-' + e.id, kind: 'order', tone: quiet ? 'warn' : 'bad', rank: isDrop(e) ? 6 : 3, sort: -wait, e, wait, ...(quiet && { quiet: true, info: true }) })
    }
    // c. Order ready, no dock, and a dock is free (while every dock is busy the truck waits in the line-up).
    if (!e.dockDoor && !inYard(e) && e.orderReadyAt && free.length) rows.push({ key: 'dock-' + e.id, kind: 'dock', tone: 'warn', rank: free.length ? 2 : 4, sort: e.orderReadyAt, e, free: docksFor(e) })
    // d. Long stay with no reason.
    if (!isDrop(e) && !e.delayReason && now - arrivalMs(e) > ASK_AFTER_MIN * MIN)
      rows.push({ key: 'why-' + e.id, kind: 'why', tone: 'warn', rank: 5, sort: arrivalMs(e), e, suggestion: suggestReason(e, now) })
    // f. Passed, not released past the target (the inspector's job; for information).
    if (awaitingRelease(e) && now - inspectionSavedAt(e) > RELEASE_MAX * MIN)
      rows.push({ key: 'release-' + e.id, kind: 'release', tone: 'info', info: true, rank: 7, sort: inspectionSavedAt(e), e, wait: now - inspectionSavedAt(e) })
  }
  // Orders to stage are in Coming up (and Appointments → Today's list), so they aren't repeated here.
  return rows.sort((x, y) => x.rank - y.rank || x.sort - y.sort)
}

// Desk cards on the Live board: white, hairline, small corners (the Shipping mockup).
const BOX = 'rounded-xl border border-hair bg-panel shadow-card'

// Each kind of row: its Type pill and its filter pill.
const KIND = {
  late: { type: 'Call', filter: 'Calls', pill: 'border-danger/30 bg-danger-soft text-danger' },
  order: { type: 'Order not ready', filter: 'Orders not ready', pill: 'border-warn-edge/40 bg-warn text-warn-ink' },
  dock: { type: 'Ready for a dock', filter: 'Ready for a dock', pill: 'border-signal/20 bg-signal-tint text-signal' },
  stage: { type: 'Stage', filter: 'To stage', pill: 'border-line bg-field text-ink' },
  why: { type: 'Needs a reason', filter: 'Needs a reason', pill: 'border-warn-edge/40 bg-warn text-warn-ink' },
  release: { type: 'Not released', filter: 'Not released', pill: 'border-line bg-field text-muted' },
}
const ORDER = ['late', 'order', 'dock', 'why', 'release']

// One row's cells: the truck (order no. or trailer #, carrier under it), the details, the time (red when
// it costs money or is late) and its actions. `first`: the page's "Do this next" row (primary button).
// `pre`: prefix for the ids of its selects, since the phone cards and the table are both on the page.
function needCells(r, { first, now, onCall, onOrderReady, onAssignDock, onDelayReason, onView, pre = '' }) {
  const main = ui.btnSmallPrimary
  if (r.kind === 'late') {
    const c = contactFor(r.a)
    return {
      truck: r.a.orderNo,
      carrier: carrierOf(r.a),
      details: `${r.noShow ? 'No-show' : 'Late'} · booked ${clock12(r.a.time)} · ${r.a.customer} · ${r.a.pallets} pallets · ${c.phone}`,
      time: r.noShow ? `${duration(r.past)} past` : `${duration(r.past)} late`,
      bad: true,
      actions: (
        <>
          {r.calledAt && <span className="text-[13px] font-semibold whitespace-nowrap text-ok">Called {clockTime(r.calledAt)}</span>}
          <a href={`tel:${c.phone.replace(/\D/g, '')}`} onClick={() => onCall(r.a.id)} className={first && !r.calledAt ? main : ui.btnSmall}>
            {r.calledAt ? 'Call again' : r.a.carrier === 'Pickup' ? 'Call customer' : 'Call carrier'}
          </a>
        </>
      ),
    }
  }
  if (r.kind === 'order')
    return {
      truck: r.e.trailerNumber,
      carrier: entryCarrier(r.e),
      details: (
        <>
          {r.e.pickupNumber ? <Code>{r.e.pickupNumber}</Code> : 'No order no.'} · order not ready{isDrop(r.e) ? ' · drop trailer' : ''}
        </>
      ),
      time: `waiting ${duration(r.wait)}`,
      bad: r.tone === 'bad',
      actions: (
        <button type="button" onClick={() => onOrderReady(r.e.id)} className={main}>
          Order ready
        </button>
      ),
    }
  if (r.kind === 'dock')
    return {
      truck: r.e.trailerNumber,
      carrier: entryCarrier(r.e),
      details: (
        <>
          {r.e.pickupNumber ? <Code>{r.e.pickupNumber}</Code> : 'No order no.'} · order ready
        </>
      ),
      time: `${duration(now - r.e.orderReadyAt)} ago`,
      // The first free dock as one button; any other free dock from a small list, so the row stays one line.
      actions: (
        <>
          <button type="button" onClick={() => onAssignDock(r.e.id, r.free[0])} className={main + ' whitespace-nowrap'} aria-label={`Assign trailer ${r.e.trailerNumber} to Dock ${r.free[0]}`}>
            Dock {r.free[0]}
          </button>
          {r.free.length > 1 && (
            <>
              <label className="sr-only" htmlFor={`${pre}dock-${r.e.id}`}>
                Another dock for trailer {r.e.trailerNumber}
              </label>
              <select
                id={`${pre}dock-${r.e.id}`}
                value=""
                onChange={(ev) => ev.target.value !== '' && onAssignDock(r.e.id, r.free[Number(ev.target.value)])}
                className="min-h-11 cursor-pointer rounded-[10px] border-[1.5px] border-line bg-panel px-2.5 text-[14px] font-semibold text-ink hover:border-signal-bright"
              >
                <option value="" disabled>
                  Other dock…
                </option>
                {r.free.slice(1).map((d, i) => (
                  <option key={d} value={i + 1}>
                    Dock {d}
                  </option>
                ))}
              </select>
            </>
          )}
        </>
      ),
    }
  if (r.kind === 'why') {
    const sug = r.suggestion?.reason
    return {
      truck: r.e.trailerNumber,
      carrier: entryCarrier(r.e),
      details: sug ? `${sug.label.replace(/ \(carrier's side\)/, '')} looks like the cause` : 'No cause suggested yet',
      time: `${duration(now - arrivalMs(r.e))} on site`,
      actions: (
        <>
          {sug && (
            <button type="button" onClick={() => onDelayReason(r.e.id, sug.id)} className={first ? main : ui.btnSmall}>
              {sug.label}
            </button>
          )}
          <label className="sr-only" htmlFor={`${pre}why-${r.e.id}`}>
            Other reason for trailer {r.e.trailerNumber}
          </label>
          <select
            id={`${pre}why-${r.e.id}`}
            value=""
            onChange={(ev) => ev.target.value && onDelayReason(r.e.id, ev.target.value)}
            className="min-h-11 max-w-[170px] cursor-pointer rounded-[10px] border-[1.5px] border-line bg-panel px-2.5 text-[14px] font-semibold text-ink hover:border-signal-bright"
          >
            <option value="" disabled>
              Other reason…
            </option>
            {REASONS.map((x) => (
              <option key={x.id} value={x.id}>
                {x.label}
              </option>
            ))}
          </select>
        </>
      ),
    }
  }
  return {
    truck: r.e.trailerNumber,
    carrier: entryCarrier(r.e),
    details: 'Passed inspection, not released. Only the inspector can release it.',
    time: `${duration(r.wait)} ago`,
    actions: (
      <button type="button" onClick={() => onView(r.e.id)} className={ui.btnGhost}>
        View entry
      </button>
    ),
  }
}

// On a desktop there is room for 11 before "Show more".
const SHOW = 11

// Needs action: one table of everything waiting on Shipping, most urgent first, with filter pills by kind.
// The first row is the page's one "Do this next" (orange).
export function NeedsYou({ rows: every, ...handlers }) {
  const [all, setAll] = useState(false)
  const [kind, setKind] = useState('all')
  // Trucks still inside the order target go in a quiet list under the table.
  const quiet = every.filter((r) => r.quiet)
  const allRows = every.filter((r) => !r.quiet)
  const present = ORDER.map((k) => [k, KIND[k].filter, allRows.filter((r) => r.kind === k).length]).filter(([, , n]) => n)
  const pick = present.some(([k]) => k === kind) ? kind : 'all'
  const rows = pick === 'all' ? allRows : allRows.filter((r) => r.kind === pick)
  const shown = all ? rows : rows.slice(0, SHOW)
  const th = 'px-4 py-2 text-left text-[13px] font-semibold text-muted whitespace-nowrap'
  return (
    <section aria-labelledby="action-title" className={BOX + ' min-w-0 overflow-hidden'}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
        <h3 id="action-title" className="text-[17px] font-bold">
          Needs action
        </h3>
        {present.length > 0 && (
          <div role="group" aria-label="Show only" className="no-print flex flex-wrap gap-1.5">
            {[['all', 'All', allRows.length], ...present].map(([k, label, n]) => (
              <button
                key={k}
                type="button"
                aria-pressed={pick === k}
                onClick={() => setKind(k)}
                className={
                  'relative inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-md border px-2 text-[13px] whitespace-nowrap transition-colors duration-150 after:absolute after:-inset-y-2 after:inset-x-0 ' +
                  (pick === k ? 'border-signal/30 bg-signal-tint font-semibold text-signal' : 'border-line bg-panel text-ink hover:bg-field')
                }
              >
                {label} <span className="code text-[12px]">{n}</span>
              </button>
            ))}
          </div>
        )}
        <span className="ml-auto text-[13px] text-muted">Most urgent first</span>
      </div>
      {rows.length ? (
        <>
          {/* Phones: one card per row (type and time, the truck, details, then its buttons), so the action
              is never off screen. Wider screens get the table. */}
          <ul className="divide-y divide-hair border-t border-hair sm:hidden">
            {shown.map((r, i) => {
              const next = i === 0 && pick === 'all' && !r.info
              const c = needCells(r, { first: next, ...handlers, pre: 'card-' })
              return (
                <li key={r.key} className={'grid gap-1.5 px-4 py-3 ' + (next ? 'bg-next-soft shadow-[inset_3px_0_0_var(--color-next)]' : '')}>
                  <div className="flex flex-wrap items-center gap-2">
                    {next && <span className="text-[12px] font-bold text-next-ink">Do this next</span>}
                    <span className={'inline-block rounded-md border px-1.5 text-[12.5px] leading-[20px] whitespace-nowrap ' + KIND[r.kind].pill}>{KIND[r.kind].type}</span>
                    <span className={'ml-auto text-[14px] whitespace-nowrap ' + (c.bad ? 'font-semibold text-danger' : 'text-muted')}>{c.time}</span>
                  </div>
                  <p>
                    <b className="code text-[15px] font-medium">{c.truck || '—'}</b> <span className="text-[13px] text-muted">{c.carrier}</span>
                  </p>
                  <p className="text-[14px] leading-snug">{c.details}</p>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">{c.actions}</div>
                </li>
              )
            })}
          </ul>
          <div className="relative overflow-x-auto max-sm:hidden">
            <table className="w-full min-w-[720px] border-collapse text-[14px]">
              <thead>
                <tr className="border-y border-hair bg-field/70">
                  <th className={th}>Type</th>
                  <th className={th}>Truck</th>
                  <th className={th}>Details</th>
                  <th className={th}>Time</th>
                  <th className={th + ' text-right'}>Action</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r, i) => {
                  const next = i === 0 && pick === 'all' && !r.info
                  const c = needCells(r, { first: next, ...handlers })
                  return (
                    <tr key={r.key} className={'border-b border-hair align-middle ' + (next ? 'bg-next-soft shadow-[inset_3px_0_0_var(--color-next)]' : 'transition-colors duration-150 hover:bg-signal-tint/60')}>
                      <td className="px-4 py-2.5">
                        {next && <span className="mb-1 block text-[12px] font-bold whitespace-nowrap text-next-ink">Do this next</span>}
                        <span className={'inline-block rounded-md border px-1.5 text-[12.5px] leading-[20px] whitespace-nowrap ' + KIND[r.kind].pill}>{KIND[r.kind].type}</span>
                      </td>
                      <td className="px-4 py-2.5">
                        <b className="code block text-[15px] font-medium whitespace-nowrap">{c.truck || '—'}</b>
                        <span className="block max-w-[130px] text-[12.5px] leading-snug text-muted">{c.carrier}</span>
                      </td>
                      <td className="min-w-[180px] px-4 py-2.5 leading-snug">{c.details}</td>
                      <td className={'px-4 py-2.5 whitespace-nowrap ' + (c.bad ? 'font-semibold text-danger' : '')}>{c.time}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap items-center justify-end gap-2 xl:max-[1439px]:flex-nowrap">{c.actions}</div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {rows.length > SHOW && (
            <button type="button" onClick={() => setAll((v) => !v)} className={ui.btnGhost + ' mx-1 my-1.5'}>
              {all ? 'Show fewer' : `Show ${rows.length - SHOW} more`}
            </button>
          )}
        </>
      ) : (
        <p className="flex items-center gap-2 border-t border-hair px-4 py-4 text-[15px] text-muted">
          <Icon name="done" size={18} className="text-ok" />
          No action required right now.
        </p>
      )}
      {quiet.length > 0 && (
        <div className="border-t border-hair px-4 pt-2.5 pb-2">
          <p className="text-[13px] text-muted">
            Waiting for their order, still inside the {ORDER_MAX}-minute target. Tap Order ready when it's at the dock.
          </p>
          <ul className="divide-y divide-hair">
            {quiet.map((r) => (
              <li key={r.key} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5 text-[14px]">
                <b className="code font-medium">{r.e.trailerNumber}</b>
                <span className="text-muted">{entryCarrier(r.e)}</span>
                {r.e.pickupNumber && (
                  <span className="text-muted">
                    <Code>{r.e.pickupNumber}</Code>
                  </span>
                )}
                <span className="ml-auto whitespace-nowrap text-muted">waiting {duration(r.wait)}</span>
                <button type="button" onClick={() => handlers.onOrderReady(r.e.id)} className={ui.btnSmall + ' whitespace-nowrap'}>
                  Order ready
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

// ---------------------------------------------------------------- Coming up
// The next bookings: late ones first, then the next six. Each shows its time and how far off it is, the
// carrier, order no. and customer, and Staged or Mark staged.
export function ComingUp({ schedule, now, onStage, onOpenSchedule }) {
  const waiting = schedule.filter((a) => !a.entryId)
  const late = waiting.filter((a) => bookingState(a, now).key === 'late' && now - a.ms <= NO_SHOW_MIN * MIN)
  const next = waiting.filter((a) => bookingState(a, now).key !== 'late').slice(0, 6)
  const list = [...late, ...next]
  return (
    <section aria-labelledby="coming-up-title" className={BOX + ' min-w-0 overflow-hidden'}>
      <div className="flex items-center justify-between gap-2 border-b border-hair px-4 py-2">
        <h3 id="coming-up-title" className="text-[17px] font-bold">
          Coming up
        </h3>
        <button type="button" onClick={onOpenSchedule} className={ui.btnGhost + ' -mr-2 text-[14px]'}>
          All bookings
        </button>
      </div>
      {list.length ? (
        <ol className="divide-y divide-hair">
          {list.map((a) => {
            const s = bookingState(a, now)
            return (
              <li key={a.id} className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-2">
                <span className="leading-tight">
                  <b className="code block text-[14px] font-medium whitespace-nowrap">{clock12(a.time)}</b>
                  <span className={'text-[12px] ' + (s.key === 'late' ? 'text-danger' : 'text-muted')}>{s.label}</span>
                </span>
                <span className="min-w-0 leading-tight">
                  <span className="block text-[14px] font-semibold">{carrierOf(a)}</span>
                  <span className="block text-[12.5px] text-muted">
                    <Code>{a.orderNo}</Code> · {a.customer}
                  </span>
                  {needsStaging(a, null, now) && <span className="block text-[12.5px] font-semibold text-warn-ink">Stage now</span>}
                </span>
                {a.staged ? (
                  <span className="rounded-md border border-ok/40 bg-ok-soft px-1.5 text-[12.5px] leading-[20px] text-ok">Staged</span>
                ) : (
                  <button type="button" onClick={() => onStage(a)} aria-label={`Mark ${a.orderNo} staged`} className={ui.btnSmall + ' px-2.5 text-[13px] whitespace-nowrap'}>
                    Mark staged
                  </button>
                )}
              </li>
            )
          })}
        </ol>
      ) : (
        <p className="px-4 py-3 text-[14px] text-muted">No bookings for today yet.</p>
      )}
    </section>
  )
}

// ---------------------------------------------------------------- Everyone on site
const GROUPS = [
  { key: 'wait', label: 'Waiting for order or dock', color: 'var(--color-yard-wait)', test: (e) => !e.dockDoor && !inYard(e) },
  { key: 'dock', label: 'At the docks', color: 'var(--color-yard-load)', test: atDockNow },
  { key: 'yard', label: 'Loaded in the yard', color: 'var(--color-yard-ready)', test: inYard },
]
const SCALE = 4 * HOUR

function StayRow({ e, now, onView }) {
  const stay = now - arrivalMs(e)
  const drop = isDrop(e)
  const over = !drop && detentionState(e, now)?.level === 'over'
  const freeEnd = detentionClockStart(e) + FREE_MS - arrivalMs(e)
  const pct = (ms) => `${Math.max(0, Math.min(1, ms / SCALE)) * 100}%`
  return (
    <li>
      <button
        type="button"
        onClick={() => onView(e.id)}
        className="grid min-h-11 w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 rounded-lg px-2 py-1.5 text-left transition-colors duration-150 hover:bg-signal-tint"
      >
        <span className="truncate text-[14px]">
          <b className="code font-medium">{e.trailerNumber}</b> <span className="text-muted">{entryCarrier(e)}</span>
        </span>
        <span className={'text-[13px] font-semibold tabular-nums ' + (over ? 'text-danger' : 'text-muted')}>{duration(stay)}</span>
        <span className="relative col-span-2 h-2 rounded-full bg-field" aria-hidden="true">
          <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: pct(stay), background: drop ? 'var(--color-line)' : 'var(--color-chart-live)' }} />
          {over && <span className="absolute inset-y-0 rounded-r-full bg-danger" style={{ left: pct(freeEnd), width: `calc(${pct(stay)} - ${pct(freeEnd)})` }} />}
          <span className="absolute -inset-y-1 left-1/2 border-l-2 border-dashed border-muted" />
        </span>
      </button>
    </li>
  )
}

export function EveryoneOnSite({ entries, now, onView }) {
  const [open, setOpen] = useState(false)
  const onSite = entries.filter((e) => !e.timeOut)
  const groups = GROUPS.map((g) => ({ ...g, list: onSite.filter(g.test).sort((a, b) => arrivalMs(a) - arrivalMs(b)) }))
  const over = onSite.filter((e) => detentionState(e, now)?.level === 'over').length
  return (
    <section className={ui.card + ' min-w-0 overflow-hidden'}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="everyone-on-site"
        onClick={() => setOpen((v) => !v)}
        className="grid w-full cursor-pointer gap-2.5 px-5 py-4 text-left transition-colors duration-150 hover:bg-signal-tint"
      >
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Icon name="chevron" size={18} className={'text-signal transition-transform duration-150 ' + (open ? 'rotate-90' : '')} />
          <b className="font-display text-[18px]">Everyone on site: {onSite.length} truck{onSite.length === 1 ? '' : 's'}</b>
          {over > 0 && <span className="text-[14px] font-bold text-danger">{over} over 2 hours</span>}
        </span>
        <span className="flex h-3 overflow-hidden rounded-full bg-field" aria-hidden="true">
          {groups.map((g) => (
            <span key={g.key} style={{ flexGrow: g.list.length, background: g.color }} />
          ))}
        </span>
        <span className="flex flex-wrap gap-x-5 gap-y-1 text-[14px]">
          {groups.map((g) => (
            <span key={g.key} className="inline-flex items-center gap-1.5">
              <i className="inline-block size-2.5 rounded-[3px]" style={{ background: g.color }} aria-hidden="true" />
              {g.label} <b className="tabular-nums">{g.list.length}</b>
            </span>
          ))}
        </span>
      </button>
      {open && (
        <div id="everyone-on-site" className="grid gap-4 border-t border-hair px-5 pt-4 pb-5">
          <div className="grid gap-5 md:grid-cols-3">
            {groups.map((g) => (
              <div key={g.key} className="min-w-0">
                <h4 className="mb-1 flex items-center gap-2 text-[14px] font-bold">
                  <i className="inline-block size-2.5 rounded-[3px]" style={{ background: g.color }} aria-hidden="true" />
                  {g.label}, {g.list.length}
                </h4>
                {g.list.length ? (
                  <ul className="grid gap-0.5">
                    {g.list.map((e) => (
                      <StayRow key={e.id} e={e} now={now} onView={onView} />
                    ))}
                  </ul>
                ) : (
                  <p className="px-2 text-[14px] text-muted">None.</p>
                )}
              </div>
            ))}
          </div>
          <p className="text-[13px] text-muted">
            Each bar is how long a truck has been on site. The dashed line is the 2 free hours, and red is time past it that carriers can charge for. Drop trailers stay grey because no driver is waiting. The longest stays
            are at the top.
          </p>
        </div>
      )}
    </section>
  )
}

// One line on everyone on site, for the foot of Waiting for a dock: "13 trucks (7 waiting, 4 at the
// docks, 2 loaded in the yard), 3 over 2 hours."
export function siteLine(entries, now) {
  const onSite = entries.filter((e) => !e.timeOut)
  const n = (test) => onSite.filter(test).length
  const over = onSite.filter((e) => detentionState(e, now)?.level === 'over').length
  const parts = GROUPS.map((g) => `${n(g.test)} ${g.label.toLowerCase()}`).join(', ')
  return `Everyone on site: ${onSite.length} truck${onSite.length === 1 ? '' : 's'} (${parts})${over ? `, ${over} over 2 hours` : ''}.`
}

// ---------------------------------------------------------------- The section
// The Live board, as in the Shipping mockup: Needs action (a table) on the left; Docks and Coming up on
// the right; Waiting for a dock (a table) across the bottom; Everyone on site folded under it.
export function NowSection({ entries, schedule, now, calls, onCall, onStage, onView, onAssignDock, onOrderReady, onDelayReason, onOpenSchedule, rows, plan, picking, onCancelPick, onMoveUp, sampleLoaded, onFillDocks }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      {/* Docks and Coming up sit beside Needs action only on wide screens (1440px+); on a laptop they go
          side by side underneath, so the action buttons are never cut off. */}
      <div className="grid items-start gap-5 min-[1440px]:grid-cols-[minmax(0,1fr)_320px]">
        <NeedsYou rows={rows} now={now} onCall={onCall} onOrderReady={onOrderReady} onAssignDock={onAssignDock} onDelayReason={onDelayReason} onStage={onStage} onView={onView} calls={calls} />
        <div className="grid min-w-0 gap-5 md:max-[1439px]:grid-cols-2">
          <DockWall entries={entries} now={now} plan={plan} picking={picking} onCancelPick={onCancelPick} onView={onView} onAssignDock={onAssignDock} />
          <ComingUp schedule={schedule} now={now} onStage={onStage} onOpenSchedule={onOpenSchedule} />
        </div>
      </div>
      <LineUp entries={entries} plan={plan} now={now} onMoveUp={onMoveUp} sampleLoaded={sampleLoaded} onFillDocks={onFillDocks} foot={siteLine(entries, now)} />
      <EveryoneOnSite entries={entries} now={now} onView={onView} />
    </div>
  )
}
