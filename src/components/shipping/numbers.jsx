import { useState } from 'react'
import * as ui from '../../ui'
import { Icon } from '../../icons'
import { clock12, dayKey, duration } from '../../time'
import { isDrop } from '../../metrics'
import { DETENTION } from '../../turnaround/targets'
import { freeTime } from './dockGrid'
import { stageOf, todayRows } from './todayLoads'
import { FoldButton, usePanel } from './collapse'

// Shipping → Live board, at the top: "Today's numbers". Row 1 is today's appointments by stage (one bar,
// each part as wide as its count). Row 2: the on-time departure gauge, today's detention cost with the
// trucks over now, and what's due in the next 2 hours. Everything is worked out from the gate log and the
// bookings, so it moves with every gate event and load status.

const MIN = 60000
// A booking this far past its time with no truck yet counts as late in the pipeline.
const LATE_MIN = 30
const TARGET_KEY = 'ontime-target'
const DEFAULT_TARGET = 95
const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`
const cost = (overMs) => (overMs / MIN) * (DETENTION.ratePerHour / 60)
const entryCarrier = (e) => (e.truckName === 'Pickup' && e.customerPickupFor ? `${e.customerPickupFor} (own truck)` : e.truckName || '—')

const STAGES = [
  { id: 'shipped', label: 'Shipped', note: 'The guard gated it out', fill: 'bg-ok', ink: 'text-white' },
  { id: 'atDock', label: 'At dock / loading', note: 'At a dock, loading, or loaded and still on site', fill: 'bg-chart-live', ink: 'text-white' },
  { id: 'waiting', label: 'Waiting for dock', note: 'Checked in by the guard, no dock yet', fill: 'bg-stage-wait', ink: 'text-white' },
  { id: 'notArrived', label: 'Not arrived', note: 'No guard check-in yet', fill: 'bg-muted', ink: 'text-white' },
]

const split = (list) => {
  const drop = list.filter((r) => r.drop).length
  return `${list.length - drop} pickup · ${drop} drop`
}

// ---------------------------------------------------------------- Row 1: the pipeline
function Pipeline({ rows, now, onStage }) {
  const drops = rows.filter((r) => r.drop).length
  const groups = STAGES.map((s) => ({ ...s, list: rows.filter((r) => stageOf(r) === s.id) }))
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3 px-4 py-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h4 className="text-[16px] font-bold">Today’s {rows.length} appointments by stage</h4>
        <span className="ml-auto text-[13px] text-muted">
          {rows.length - drops} Pickup · {drops} Drop · updates on every gate event
        </span>
      </div>
      {rows.length ? (
        <ol className="grid grid-cols-2 gap-1.5 sm:flex sm:gap-1" aria-label="Today's appointments by stage. Tap a stage to show those loads in Today's loads.">
          {groups.map((g) => {
            const late = g.id === 'notArrived' ? g.list.filter((r) => now - r.ms >= LATE_MIN * MIN).length : 0
            return (
              <li key={g.id} className="grid min-w-0 content-start gap-1 sm:min-w-[110px] sm:[flex:var(--grow)_1_0px]" style={{ '--grow': g.list.length }}>
                <button
                  type="button"
                  onClick={() => onStage('booked-' + g.id)}
                  title={g.note}
                  aria-label={`${g.label}: ${g.list.length}. ${split(g.list)}${late ? `, ${late} late` : ''}. Show them in Today's loads.`}
                  className={'grid h-[68px] cursor-pointer content-center rounded-lg px-2.5 text-left transition-[filter,transform] duration-150 ease-out first:rounded-l-xl hover:-translate-y-0.5 hover:brightness-110 ' + g.fill + ' ' + g.ink}
                >
                  <b className="text-[26px] leading-none font-bold tabular-nums">{g.list.length}</b>
                  <span className="truncate text-[12.5px] font-semibold">{g.label}</span>
                </button>
                <span className="px-0.5 text-[12.5px] leading-snug text-muted">
                  {split(g.list)}
                  {g.id === 'notArrived' && <b className={'block font-semibold ' + (late ? 'text-danger' : 'text-muted')}>{late} late (30+ min)</b>}
                </span>
              </li>
            )
          })}
        </ol>
      ) : (
        <p className="text-[14px] text-muted">No appointments booked for today yet.</p>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- Row 2, box 1: on-time departures
function useTarget() {
  const [target, setTarget] = useState(() => {
    const n = Number(localStorage.getItem(TARGET_KEY))
    return n > 0 && n <= 100 ? n : DEFAULT_TARGET
  })
  const save = (n) => {
    const v = Math.max(1, Math.min(100, Math.round(n) || DEFAULT_TARGET))
    localStorage.setItem(TARGET_KEY, String(v))
    setTarget(v)
  }
  return [target, save]
}

// A half circle from the left (0%) over the top to the right (100%).
const R = 70
const point = (pct) => {
  const a = Math.PI * (1 - pct / 100)
  return [90 + R * Math.cos(a), 86 - R * Math.sin(a)]
}
const ARC = `M ${90 - R} 86 A ${R} ${R} 0 0 1 ${90 + R} 86`
const LEN = Math.PI * R

function OnTime({ rows, now }) {
  const [target, setTarget] = useTarget()
  const [editing, setEditing] = useState(false)
  // Pickups shipped today that had free time (a truck over 15 minutes late has none, so it is left out).
  const shipped = rows.filter((r) => !r.drop && r.entry?.timeOut).map((r) => freeTime(r.entry, now)).filter((ft) => ft?.counts)
  const onTime = shipped.filter((ft) => ft.left >= 0).length
  const pct = shipped.length ? Math.round((onTime / shipped.length) * 100) : null
  const tone = pct == null ? 'muted' : pct >= target ? 'ok' : pct >= target - 10 ? 'warn-edge' : 'danger'
  const [tx1, ty1] = point(target)
  const inner = (R - 13) / R
  const [tx2, ty2] = [90 + (tx1 - 90) * inner, 86 + (ty1 - 86) * inner]
  return (
    <section aria-labelledby="ontime-title" className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-2 rounded-xl border border-hair bg-panel p-4">
      <h4 id="ontime-title" className="text-[15px] font-bold">
        On-time departures
      </h4>
      <div className="relative mx-auto w-full max-w-[220px]">
        <svg viewBox="0 0 180 100" className="w-full" role="img" aria-label={pct == null ? 'No pickups shipped yet today' : `${pct}% on time, target ${target}%`}>
          <path d={ARC} fill="none" stroke="var(--color-field)" strokeWidth="14" strokeLinecap="round" />
          {pct != null && pct > 0 && <path d={ARC} fill="none" stroke={`var(--color-${tone})`} strokeWidth="14" strokeLinecap="round" strokeDasharray={`${(LEN * pct) / 100} ${LEN}`} />}
          {/* The target tick. */}
          <line x1={tx2 + (tx2 - 90) * -0.02} y1={ty2} x2={tx1 + (tx1 - 90) * 0.12} y2={ty1 + (ty1 - 86) * 0.12} stroke="var(--color-ink)" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <div className="absolute inset-x-0 bottom-0 grid justify-items-center leading-tight">
          <b className={'text-[30px] font-bold tabular-nums ' + (tone === 'danger' ? 'text-danger' : tone === 'warn-edge' ? 'text-warn-ink' : tone === 'ok' ? 'text-ok' : 'text-muted')}>{pct == null ? '—' : `${pct}%`}</b>
        </div>
      </div>
      <div className="flex items-center justify-center gap-2 text-[13px] text-muted">
        {editing ? (
          <label className="inline-flex items-center gap-1.5">
            Target
            <input
              type="number"
              min="1"
              max="100"
              defaultValue={target}
              autoFocus
              onBlur={(ev) => (setTarget(Number(ev.target.value)), setEditing(false))}
              onKeyDown={(ev) => ev.key === 'Enter' && ev.currentTarget.blur()}
              className="h-9 w-16 rounded-lg border-[1.5px] border-signal bg-panel px-2 text-[14px] text-ink tabular-nums"
            />
            %
          </label>
        ) : (
          <>
            <span>target {target}%</span>
            <button type="button" onClick={() => setEditing(true)} className={ui.btnGhost + ' min-h-9 px-1.5 text-[13px]'}>
              Change
            </button>
          </>
        )}
      </div>
      <p className="text-center text-[13.5px] leading-snug">
        {shipped.length ? (
          <>
            <b>{onTime}</b> of <b>{shipped.length}</b> shipped loads left inside free time
          </>
        ) : (
          <span className="text-muted">No pickups have left yet today.</span>
        )}
      </p>
      <p className="text-center text-[12px] text-muted">Booked pickups only. Green at or above target, amber within 10 points, red below that.</p>
    </section>
  )
}

// ---------------------------------------------------------------- Row 2, box 2: detention cost
function Detention({ entries, now, onOpen }) {
  const today = dayKey(new Date(now))
  // Pickups here today (or still here) with free time that went past it. Drops never count.
  const all = entries
    .filter((e) => !isDrop(e) && (e.dateIn === today || !e.timeOut))
    .map((e) => ({ e, ft: freeTime(e, now) }))
    .filter(({ ft }) => ft?.counts)
  const over = all.filter(({ ft }) => ft.left < 0)
  const live = over.filter(({ e }) => !e.timeOut).sort((a, b) => a.ft.left - b.ft.left)
  const total = over.reduce((n, { ft }) => n + cost(-ft.left), 0)
  const next = all.filter(({ e, ft }) => !e.timeOut && ft.left >= 0).sort((a, b) => a.ft.left - b.ft.left)[0]
  return (
    <section aria-labelledby="det-title" className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-2.5 rounded-xl border border-danger/25 bg-danger-soft/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <div className="grid">
          <h4 id="det-title" className="text-[15px] font-bold">
            Detention cost today
          </h4>
          <span className="flex items-baseline gap-2">
            <b className="text-[30px] leading-tight font-bold text-danger tabular-nums">{money(total)}</b>
            {live.length > 0 && <span className="text-[13px] font-semibold text-danger">still running</span>}
          </span>
        </div>
        <span className="text-right text-[12px] leading-snug text-muted">
          Carrier contract rate
          <b className="block text-[13px] text-ink">${DETENTION.ratePerHour}/hour · all carriers</b>
          to confirm
        </span>
      </div>
      {live.length ? (
        <ul className="grid gap-1.5">
          {live.map(({ e, ft }) => {
            const m = Math.round(-ft.left / MIN)
            return (
              <li key={e.id}>
                <button type="button" onClick={() => onOpen(e.id)} className="grid w-full cursor-pointer gap-1 rounded-lg bg-panel px-3 py-2 text-left shadow-card transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-0.5 hover:shadow-raised">
                  <span className="flex flex-wrap items-baseline gap-x-2 text-[13.5px]">
                    <b className="code">{e.pickupNumber || e.trailerNumber}</b>
                    <span className="text-muted">{e.dockDoor ? `Dock ${e.dockDoor}` : 'No dock'} · {entryCarrier(e)}</span>
                    <span className="ml-auto font-semibold whitespace-nowrap text-danger">
                      {duration(-ft.left)} over · {money(cost(-ft.left))}
                    </span>
                  </span>
                  {/* Grows with time: full at 2 hours over. */}
                  <span className="h-1.5 overflow-hidden rounded-full bg-danger/15" aria-hidden="true">
                    <span className="block h-full rounded-full bg-danger" style={{ width: `${Math.min(100, (m / 120) * 100)}%` }} />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="text-[13.5px] text-muted">No truck is over its 2 free hours right now.</p>
      )}
      <p className="text-[13px] leading-snug">
        {next ? (
          <button type="button" onClick={() => onOpen(next.e.id)} className="cursor-pointer text-left underline-offset-2 hover:underline">
            <Icon name="waiting" size={14} className="mr-1 inline align-[-2px] text-warn-ink" />
            Next at risk: <b className="code">{next.e.pickupNumber || next.e.trailerNumber}</b> ({entryCarrier(next.e)}) ·{' '}
            <b className="text-warn-ink">{Math.ceil(next.ft.left / MIN)} min</b> of free time left
          </button>
        ) : (
          <span className="text-muted">No other pickup on site is using its free time.</span>
        )}
      </p>
      <p className="text-[12px] leading-snug text-muted">
        ${DETENTION.ratePerHour} an hour, charged by the minute past the 2 free hours. The clock starts at the booked time, or at gate-in if the truck came after it or had no booking, and stops at the guard’s gate-out. Trucks over 15 minutes late and drop trailers don’t count.
      </p>
    </section>
  )
}

// ---------------------------------------------------------------- Row 2, box 3: next 2 hours
function NextTwoHours({ rows, now }) {
  const due = rows.filter((r) => !r.entry && r.ms >= now && r.ms <= now + 120 * MIN)
  const drops = due.filter((r) => r.drop).length
  return (
    <section aria-labelledby="next2-title" className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-2 rounded-xl border border-hair bg-panel p-4">
      <h4 id="next2-title" className="text-[15px] font-bold">
        Next 2 hours
      </h4>
      <span className="flex items-baseline gap-2">
        <b className="text-[30px] leading-tight font-bold tabular-nums">{due.length}</b>
        <span className="text-[14px] text-muted">appointment{due.length === 1 ? '' : 's'} due</span>
      </span>
      <span className="text-[13.5px]">
        <b>{due.length - drops}</b> pickup · <b>{drops}</b> drop
      </span>
      {due.length > 0 && (
        <ul className="grid gap-1 border-t border-hair pt-2 text-[13px]">
          {due.slice(0, 4).map((r) => (
            <li key={r.key} className="flex gap-2">
              <span className="code w-[64px] shrink-0">{clock12(r.booking.time)}</span>
              <span className="min-w-0 truncate text-muted">
                {r.booking.carrier === 'Pickup' ? `${r.booking.customer} (own truck)` : r.booking.carrier} · {r.booking.orderNo}
              </span>
            </li>
          ))}
          {due.length > 4 && <li className="text-muted">and {due.length - 4} more</li>}
        </ul>
      )}
    </section>
  )
}

export function TodaysNumbers({ entries, schedule, now, onStage, onOpen }) {
  const [open, toggle] = usePanel('numbers')
  const rows = todayRows(entries, schedule, now).filter((r) => r.booking)
  return (
    <section aria-labelledby="numbers-title" className="min-w-0 overflow-hidden rounded-xl border border-hair bg-panel shadow-card">
      <div className="flex items-center gap-3 px-4 py-3">
        <h3 id="numbers-title" className="text-[17px] font-bold">
          Today’s numbers
        </h3>
        <FoldButton open={open} onToggle={toggle} name="Today’s numbers" controls="numbers-body" className="ml-auto" />
      </div>
      <div id="numbers-body" hidden={!open} className="border-t border-hair">
        <Pipeline rows={rows} now={now} onStage={onStage} />
        <div className="@container border-t border-hair p-4">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 @[760px]:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)]">
            <OnTime rows={rows} now={now} />
            <Detention entries={entries} now={now} onOpen={onOpen} />
            <NextTwoHours rows={rows} now={now} />
          </div>
        </div>
      </div>
    </section>
  )
}
