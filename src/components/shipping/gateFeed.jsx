import { useEffect, useRef, useState } from 'react'
import * as ui from '../../ui'
import { arrivalMs, dayKey, departureMs } from '../../time'
import { isDrop } from '../../metrics'
import { FoldButton, usePanel } from './collapse'

// Shipping → Live board: "Gate activity", what the guard shack's tablet recorded today, newest first. View
// only: one line per event (IN when a truck checked in, OUT when it checked out), as the Gate saved it.
// It reads the same entries the Gate writes, so a new check-in or check-out shows at the top at once,
// and from a Gate open in another browser tab too (App listens for its saves).

const carrierOf = (e) => (e.truckName === 'Pickup' && e.customerPickupFor ? `${e.customerPickupFor} (own truck)` : e.truckName || '—')

// What happened, in the guard shack's words.
function what(e, dir) {
  const drop = isDrop(e)
  if (dir === 'in') {
    if (drop) return `drop empty TRL ${e.trailerNumber}${e.dockDoor ? ` → Dock ${e.dockDoor}` : ''}`
    return ['pickup' + (e.pickupNumber ? ` ${e.pickupNumber}` : ''), e.truckerNameIn && `driver ${e.truckerNameIn}`].filter(Boolean).join(' · ')
  }
  if (drop) return `picked up loaded drop TRL ${e.trailerNumber}`
  const seal = e.outgoingSeals || e.release?.seal
  return ['pickup' + (e.pickupNumber ? ` ${e.pickupNumber}` : ''), seal && `seal ${seal}`].filter(Boolean).join(' · ')
}

// Today's gate events, newest first: { key, ms, time 'HH:MM', dir 'in' | 'out', e }.
export function gateEvents(entries, now = Date.now()) {
  const today = dayKey(new Date(now))
  const out = []
  for (const e of entries) {
    if (e.dateIn === today && e.timeIn) out.push({ key: e.id + '-in', ms: arrivalMs(e), time: e.timeIn, dir: 'in', e })
    if (e.timeOut && (e.dateOut || e.dateIn) === today) out.push({ key: e.id + '-out', ms: departureMs(e), time: e.timeOut, dir: 'out', e })
  }
  // Same minute: the later save first.
  return out.sort((a, b) => b.ms - a.ms || (b.e.createdAt ?? 0) - (a.e.createdAt ?? 0))
}

const LATEST = 10

export function GateActivity({ entries, now }) {
  const [all, setAll] = useState(false)
  const [open, toggle] = usePanel('gate')
  const events = gateEvents(entries, now)
  const shown = all ? events : events.slice(0, LATEST)
  // Events that weren't there on the last render get the short "just added" highlight.
  const seen = useRef(null)
  const fresh = seen.current ? new Set(events.filter((x) => !seen.current.has(x.key)).map((x) => x.key)) : new Set()
  useEffect(() => {
    seen.current = new Set(events.map((x) => x.key))
  })

  return (
    <section aria-labelledby="gate-activity-title" className="min-w-0 overflow-hidden rounded-xl border border-hair bg-panel shadow-card">
      <div className="flex flex-wrap items-center gap-2 px-4 py-3">
        <h3 id="gate-activity-title" className="text-[17px] font-bold">
          Gate activity
        </h3>
        {!open && <span className="text-[13px] text-muted">{events.length} today</span>}
        <span className="ml-auto rounded-md bg-field px-2 py-0.5 text-[12.5px] text-muted">From guard shack · view only</span>
        <FoldButton open={open} onToggle={toggle} name="Gate activity" controls="gate-activity-body" />
      </div>
      <div id="gate-activity-body" hidden={!open}>
      {events.length ? (
        <>
          {/* aria-live: a screen reader hears a new gate event when it arrives. */}
          <ol aria-live="polite" className="divide-y divide-hair border-t border-hair">
            {shown.map((x) => (
              <li key={x.key} className={'grid grid-cols-[48px_40px_minmax(0,1fr)] items-baseline gap-x-2 px-4 py-2.5 text-[14px] ' + (fresh.has(x.key) ? 'animate-fresh' : '')}>
                <span className="code font-bold tabular-nums">{x.time}</span>
                <span className={'font-bold ' + (x.dir === 'in' ? 'text-ok' : 'text-chart-live')}>{x.dir === 'in' ? 'IN' : 'OUT'}</span>
                <span className="leading-snug">
                  {/* Numbers never break across lines: "SO-52219", "TRL 2290", "seal 0778412", "Dock 3". */}
                  {carrierOf(x.e)} · {what(x.e, x.dir).replace(/-/g, '‑').replace(/(TRL|seal|Dock|driver) /g, '$1 ')}
                </span>
              </li>
            ))}
          </ol>
          {events.length > LATEST && (
            <button type="button" aria-expanded={all} onClick={() => setAll((v) => !v)} className={ui.btnGhost + ' mx-1 my-1.5'}>
              {all ? 'Show latest 10' : `View all today (${events.length})`}
            </button>
          )}
        </>
      ) : (
        <p className="border-t border-hair px-4 py-4 text-[14px] text-muted">No trucks through the gate yet today. Check-ins and check-outs show here as the guard saves them.</p>
      )}
      </div>
    </section>
  )
}
