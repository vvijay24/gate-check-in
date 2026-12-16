import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../icons'
import { arrivalMs, clock12, clockTime, dayKey, duration } from '../../time'
import { isDrop } from '../../metrics'
import { inYard } from '../../handoff'
import { NO_SHOW_MIN } from '../../schedule'
import { bookingState } from '../gate/GateHome'
import { dropPickupMs } from './alerts'
import { freeTime, loadStatus } from './dockGrid'
import { FoldButton, usePanel } from './collapse'

// Shipping → Live board, under the dock cards: every load for today in one table. A row is a booking for
// today (arrived or not), a truck that came without a booking, or a truck still here from an earlier day.
// Sorted by booked time (walk-ins by gate-in time). Chips filter it; tapping a row opens it in the Selected load panel: the
// load if the truck is here or has left, the booking if it hasn't arrived.

const MIN = 60000
// A customer picking up with its own truck books under the carrier "Pickup".
const carrierOf = (a) => (a.carrier === 'Pickup' ? `${a.customer} (own truck)` : a.carrier)
const entryCarrier =(e) => (e.truckName === 'Pickup' && e.customerPickupFor ? `${e.customerPickupFor} (own truck)` : e.truckName || '—')

// Today's rows: { key, booking, entry, ms, drop }.
export function todayRows(entries, schedule, now) {
  const today = dayKey(new Date(now))
  const byId = new Map(entries.map((e) => [e.id, e]))
  const used = new Set()
  const rows = schedule.map((a) => {
    const e = (a.entryId && byId.get(a.entryId)) || entries.find((x) => x.pickupNumber && x.pickupNumber === a.orderNo && (x.dateIn === today || !x.timeOut)) || null
    if (e) used.add(e.id)
    return { key: a.id, booking: a, entry: e, ms: a.ms, drop: e ? isDrop(e) : a.type === 'Drop Trailer' }
  })
  for (const e of entries) {
    if (used.has(e.id) || !(e.dateIn === today || !e.timeOut)) continue
    const booked = e.appointmentTime ? new Date(`${e.dateIn}T${e.appointmentTime}`).getTime() : null
    rows.push({ key: e.id, booking: null, entry: e, ms: booked ?? arrivalMs(e), drop: isDrop(e) })
  }
  return rows.sort((a, b) => a.ms - b.ms)
}

const stateOf = (r) => (!r.entry ? 'notArrived' : r.entry.timeOut ? 'shipped' : 'onSite')
// The pipeline stage (Today's numbers): shipped once the guard gates it out; at a dock, loading, loaded or
// released but still on site; waiting for a dock (checked in, no dock yet); or not arrived.
export const stageOf = (r) => {
  const e = r.entry
  if (!e) return 'notArrived'
  if (e.timeOut) return 'shipped'
  return e.dockDoor || e.loadFinishedAt || e.release ? 'atDock' : 'waiting'
}

const FILTERS = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'pickup', label: 'Pickup', test: (r) => !r.drop },
  { id: 'drop', label: 'Drop', test: (r) => r.drop },
  { id: 'onSite', label: 'On site', test: (r) => stateOf(r) === 'onSite' },
  { id: 'notArrived', label: 'Not arrived', test: (r) => stateOf(r) === 'notArrived' },
  { id: 'shipped', label: 'Shipped', test: (r) => stateOf(r) === 'shipped' },
  // Only from a tap on the Today's numbers bar, which counts booked loads: the same loads, shown as an extra
  // chip while it's on.
  ...[
    ['shipped', 'Shipped'],
    ['atDock', 'At dock / loading'],
    ['waiting', 'Waiting for dock'],
    ['notArrived', 'Not arrived'],
  ].map(([stage, label]) => ({ id: `booked-${stage}`, label: `Booked · ${label}`, test: (r) => !!r.booking && stageOf(r) === stage, extra: true })),
]

const TONE = {
  red: 'bg-danger-soft text-danger',
  amber: 'bg-warn text-warn-ink',
  ok: 'bg-ok-soft text-ok',
  blue: 'bg-signal-tint text-signal',
  grey: 'bg-field text-muted',
}

// The status pill, where the load is, the time column and whether it is in waiting charges now.
export function rowFacts(r, now, schedule) {
  const e = r.entry
  if (!e) {
    const b = bookingState(r.booking, now)
    const noShow = now - r.booking.ms > NO_SHOW_MIN * MIN
    return {
      status: noShow ? ['No-show', 'red'] : b.key === 'late' ? ['Late', 'amber'] : ['Not arrived', 'grey'],
      where: '—',
      left: [b.key === 'later' ? `Due ${b.label}` : b.label, b.key === 'late' ? 'text-danger' : 'text-muted'],
      detention: false,
    }
  }
  const ft = freeTime(e, now)
  if (e.timeOut) {
    // A shipped pickup that ran past its free time says by how much, in red text. The light-red row stays
    // for trucks over right now.
    const was = ft?.counts && ft.left < 0 ? [`Was ${duration(-ft.left)} over`, 'font-semibold text-danger'] : ['—', 'text-muted']
    return { status: ['Shipped', 'grey'], where: `Left ${clock12(e.timeOut)}`, left: was, detention: false }
  }
  const st = loadStatus(e, now, schedule)
  // A truck over 15 minutes late has no free time; after 2 hours on site it is still worth a look (amber).
  const stay = now - arrivalMs(e)
  const left = r.drop
    ? (() => {
        const by = dropPickupMs(e, schedule)
        return [by ? `Pickup ${clockTime(by)}` : 'No pickup booked', 'text-muted']
      })()
    : !ft?.counts
      ? stay >= 120 * MIN
        ? [`Late arrival · on site ${duration(stay)}`, 'font-semibold text-warn-ink']
        : ['No free time (late)', 'text-muted']
      : ft.left > 0
        ? [`${Math.ceil(ft.left / MIN)} min left`, st.atRisk ? 'font-semibold text-warn-ink' : 'text-ink']
        : [`${duration(-ft.left)} over`, 'font-semibold text-danger']
  let status
  if (e.release?.releasedAt) status = ['Released', 'ok']
  else if (!e.dockDoor && !inYard(e)) status = ['Waiting for a dock', 'amber']
  else if (st.stage === 'done') status = ['Sealed', 'ok']
  else if (st.stage === 'noseal') status = ['No seal yet', 'red']
  else if (st.stage === 'hold') status = ['QA hold', 'red']
  else if (st.stage === 'check') status = ['QA check', 'amber']
  else status = [e.loadStartedAt ? 'Loading' : 'Getting ready', 'blue']
  const where = e.dockDoor && !inYard(e) ? `Dock ${e.dockDoor}` : e.release?.releasedAt || inYard(e) ? 'Off the dock' : 'Waiting for a dock'
  return { status, where, left, detention: !!st.detention }
}

const TH = 'px-2.5 py-2 text-left text-[12.5px] font-semibold whitespace-nowrap text-muted'
const TD = 'px-2.5 py-1.5 align-middle whitespace-nowrap'
// Names and places may wrap onto two lines, so the table fits a laptop without scrolling.
const WRAP = 'px-2.5 py-1.5 align-middle leading-snug min-w-[96px] max-w-[150px]'

// `filter` / `onFilter` come from the Live board, so a tap on Today's numbers can pick the filter; `jump`
// changes on each such tap, and the table opens (if folded) and scrolls into view.
export function TodayLoads({ entries, schedule, now, onOpen, selectedId, filter, onFilter, jump }) {
  const [open, toggle] = usePanel('today-loads')
  const setFilter = onFilter
  const box = useRef(null)
  useEffect(() => {
    if (!jump) return
    if (!open) toggle()
    requestAnimationFrame(() => box.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jump])
  const rows = todayRows(entries, schedule, now)
  const shown = rows.filter(FILTERS.find((f) => f.id === filter).test)
  const idOf = (r) => (r.entry ? r.entry.id : `bk:${r.booking.id}`)
  return (
    <section ref={box} aria-labelledby="today-loads-title" className="scroll-mt-[calc(var(--header-h,116px)+12px)] min-w-0 overflow-hidden rounded-xl border border-hair bg-panel shadow-card">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
        <h3 id="today-loads-title" className="text-[17px] font-bold">
          Today’s loads
        </h3>
        <span className="text-[14px] text-muted">{rows.length} in all</span>
        <span className="ml-auto text-[13px] text-muted max-sm:hidden">Light red: past free time now</span>
        <FoldButton open={open} onToggle={toggle} name="Today’s loads" controls="today-loads-body" className="max-sm:ml-auto" />
      </div>
      <div id="today-loads-body" hidden={!open} className="border-t border-hair">
        <div role="group" aria-label="Show" className="flex flex-wrap gap-2 px-4 py-3">
          {FILTERS.filter((f) => !f.extra || f.id === filter).map((f) => {
            const n = rows.filter(f.test).length
            const on = filter === f.id
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={on}
                onClick={() => setFilter(f.id)}
                className={
                  'inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[14px] font-semibold transition-colors duration-150 ' +
                  (on ? 'border-signal bg-signal text-signal-ink shadow-card' : 'border-hair bg-panel text-ink hover:bg-signal-tint')
                }
              >
                {f.extra && <span className="sr-only">From Today’s numbers. </span>}
                {f.label}
                <span className={'rounded-full px-1.5 text-[12px] leading-5 tabular-nums ' + (on ? 'bg-panel/20' : 'bg-field text-muted')}>{n}</span>
              </button>
            )
          })}
        </div>
        {/* Wide table: it scrolls sideways inside the card on a small screen, never the page. */}
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[880px] border-collapse text-[13.5px]">
            <thead className="bg-field">
              <tr>
                <th scope="col" className={TH}>Appt time</th>
                <th scope="col" className={TH}>Order No</th>
                <th scope="col" className={TH}>Type</th>
                <th scope="col" className={TH}>Carrier</th>
                <th scope="col" className={TH}>Customer</th>
                <th scope="col" className={TH}>Trailer #</th>
                <th scope="col" className={TH}>Gate in</th>
                <th scope="col" className={TH}>Location</th>
                <th scope="col" className={TH}>Time left</th>
                <th scope="col" className={TH}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hair">
              {shown.map((r) => {
                const e = r.entry
                const a = r.booking
                const f = rowFacts(r, now, schedule)
                const id = idOf(r)
                const order = a?.orderNo ?? e?.pickupNumber ?? '—'
                const appt = a ? clock12(a.time) : e?.appointmentTime ? clock12(e.appointmentTime) : null
                return (
                  <tr
                    key={r.key}
                    onClick={() => onOpen(id)}
                    className={
                      'cursor-pointer transition-colors duration-150 ' +
                      (id === selectedId ? 'bg-signal-tint shadow-[inset_3px_0_0_var(--color-signal)]' : f.detention ? 'bg-danger-soft/70 hover:bg-danger-soft' : 'hover:bg-signal-tint')
                    }
                  >
                    <td className={TD + ' code'}>{appt ?? <span className="font-body text-muted">No booking</span>}</td>
                    <td className={TD}>
                      {/* The order no. is the row's button, for the keyboard and screen readers. */}
                      <button type="button" onClick={(ev) => (ev.stopPropagation(), onOpen(id))} aria-label={`Open ${order}`} className="code cursor-pointer font-semibold text-ink underline-offset-2 hover:underline">
                        {order}
                      </button>
                    </td>
                    <td className={TD}>
                      <span className={'rounded-full px-2 text-[11px] leading-5 font-bold tracking-wide ' + (r.drop ? 'bg-drop/10 text-drop' : 'bg-pickup-soft text-pickup')}>{r.drop ? 'DROP' : 'PICKUP'}</span>
                    </td>
                    <td className={WRAP}>{e ? entryCarrier(e) : carrierOf(a)}</td>
                    <td className={WRAP + ' text-muted'}>{e?.customerPickupFor || a?.customer || '—'}</td>
                    <td className={TD + ' code'}>{e?.trailerNumber || <span className="text-muted">—</span>}</td>
                    <td className={TD}>
                      {e?.timeIn ? (
                        <span className="leading-tight">
                          <span className="code block">{clock12(e.timeIn)}</span>
                          {e.guardOnDuty && <span className="block text-[12px] text-muted">{e.guardOnDuty}</span>}
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className={WRAP + (f.where.startsWith('Dock') ? ' font-semibold' : ' text-muted')}>{f.where}</td>
                    <td className={WRAP + ' ' + f.left[1]}>{f.left[0]}</td>
                    <td className={TD}>
                      <span className={'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12.5px] font-bold ' + TONE[f.status[1]]}>
                        {f.status[1] === 'red' && <Icon name="warning" size={13} />}
                        {f.status[0]}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!shown.length && <p className="px-4 py-4 text-[14px] text-muted">No loads in this group today. Pick another chip to see the rest.</p>}
        </div>
      </div>
    </section>
  )
}
