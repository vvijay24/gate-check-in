import * as ui from '../../ui'
import { Icon } from '../../icons'
import { clock12, duration } from '../../time'
import { DOCKS } from '../../yard'
import { inYard } from '../../handoff'
import { STAGES, currentStage } from '../../stages'
import { DETENTION_ICON, DETENTION_TAG, detentionState } from '../../detention'
import { palletLine, productLine } from '../../loadSheet'
import { dockKey, occupiedDocks } from '../AssignDock'

// Shipping → Now: the line-up for the docks. When every dock is busy, trucks whose order is ready wait in
// a numbered line: booked trucks by booked time, then trucks without a booking by when their order was
// ready. The clerk can move a truck up. Each truck is matched to the dock expected to free up first, from
// the stage timers, so the clerk can tell the driver which dock and roughly when.

const MIN = 60000
const mid = (k) => (STAGES[k].min + STAGES[k].max) / 2
// Typical minutes for each step a truck still has at its dock. The last one is waiting for the
// inspector's release and the Gate's check-out.
const STEP_MIN = { preload: mid('preload'), load: mid('load'), inspect: mid('inspect'), checkout: STAGES.checkout.max + mid('checkout') }
const STEPS = Object.keys(STEP_MIN)
// A whole truck at a dock, from dock assigned to leaving.
const TURN_MIN = STEPS.reduce((n, k) => n + STEP_MIN[k], 0)

const entryCarrier = (e) => (e.truckName === 'Pickup' && e.customerPickupFor ? `${e.customerPickupFor} (own truck)` : e.truckName || '—')
const bookedMs = (e) => (e.appointmentTime ? new Date(`${e.dateIn}T${e.appointmentTime}`).getTime() : NaN)
// An estimate in minutes as "35m", "1h 10m" or "1h" (no "0m").
export const estimate = (min) => (min >= 60 ? `${Math.floor(min / 60)}h${min % 60 ? ` ${min % 60}m` : ''}` : `${min}m`)

// Roughly how many minutes until the truck at a dock leaves it: what's left of its step (at least a few
// minutes when the step is running long) plus the typical time of the steps after it. Rounded up to 5.
export function freeInMin(e, now) {
  const st = currentStage(e)
  const at = st ? STEPS.indexOf(st.key) : 0
  const since = st?.since ?? e.dockAssignedAt ?? now
  const left = Math.max(STEP_MIN[STEPS[Math.max(at, 0)]] - (now - since) / MIN, 3)
  const rest = STEPS.slice(Math.max(at, 0) + 1).reduce((n, k) => n + STEP_MIN[k], 0)
  return Math.max(5, Math.ceil((left + rest) / 5) * 5)
}

// The trucks waiting for a dock (order ready, no dock), in line order. `order` is the clerk's saved order
// (entry ids); trucks it doesn't list join the end in the usual order.
export function lineUp(entries, order = []) {
  const waiting = entries.filter((e) => !e.timeOut && !e.dockDoor && !inYard(e) && e.orderReadyAt)
  const usual = (a, b) => {
    const x = bookedMs(a)
    const y = bookedMs(b)
    if (Number.isFinite(x) !== Number.isFinite(y)) return Number.isFinite(x) ? -1 : 1
    return (Number.isFinite(x) ? x - y : 0) || a.orderReadyAt - b.orderReadyAt
  }
  const pos = (e) => {
    const i = order.indexOf(e.id)
    return i < 0 ? Infinity : i
  }
  return waiting.sort((a, b) => (pos(a) === pos(b) ? usual(a, b) : pos(a) - pos(b)))
}

// Each truck in the line with the dock it should get and in how many minutes (0: open now), and each
// dock's next truck: { rows: [{ e, n, dock, inMin }], next: Map(dockKey → entry), freeIn: Map(dockKey → min) }.
export function planDocks(entries, line, now) {
  const busy = occupiedDocks(entries)
  const docks = DOCKS.map((d) => {
    const e = busy.get(dockKey(d))
    return { d, at: e ? freeInMin(e, now) : 0 }
  })
  const freeIn = new Map(docks.filter((x) => x.at).map((x) => [dockKey(x.d), x.at]))
  const next = new Map()
  const rows = line.map((e, i) => {
    const slot = docks.reduce((best, x) => (x.at < best.at ? x : best))
    const row = { e, n: i + 1, dock: slot.d, inMin: slot.at }
    if (!next.has(dockKey(slot.d))) next.set(dockKey(slot.d), e)
    slot.at += TURN_MIN
    return row
  })
  return { rows, next, freeIn }
}

const WORDS = ['', 'first', 'first two', 'first three', 'first four', 'first five', 'first six']

// One truck in line, as a table row: number, trailer (with its waiting-charge pill), carrier, load,
// booked time, when its order was ready, and its dock: "open now", or which dock and when. View only: the
// dock is assigned from Needs action or the dock tile, so the same action isn't offered in three places.
function LineRow({ r, now, onMoveUp }) {
  const e = r.e
  const booked = bookedMs(e)
  const charge = detentionState(e, now)
  const td = 'px-4 py-2.5'
  return (
    <tr className="border-b border-hair align-middle transition-colors duration-150 hover:bg-signal-tint/60">
      <td className={td + ' code text-muted'}>{r.n}</td>
      <td className={td}>
        <b className="code block font-medium whitespace-nowrap">{e.trailerNumber}</b>
        {charge && (
          <span className={ui.tag + ' mt-0.5 ' + DETENTION_TAG[charge.level]}>
            <Icon name={DETENTION_ICON[charge.level]} size={14} />
            {charge.text}
          </span>
        )}
      </td>
      <td className={td + ' max-w-[170px]'}>{entryCarrier(e)}</td>
      <td className={td + ' max-w-[360px] leading-snug'}>
        {palletLine(e)}
        {productLine(e) && ` · ${productLine(e)}`}
      </td>
      <td className={td + ' code whitespace-nowrap'}>{Number.isFinite(booked) ? clock12(e.appointmentTime) : 'No booking'}</td>
      <td className={td + ' whitespace-nowrap'}>{duration(now - e.orderReadyAt)} ago</td>
      <td className={td}>
        <div className="flex items-center justify-end gap-2 whitespace-nowrap">
          {r.inMin === 0 ? (
            <span>
              <b>Dock {r.dock}</b> <span className="font-semibold text-ok">open now</span>
            </span>
          ) : (
            <span>
              <b>Dock {r.dock}</b> <span className="text-muted">in about {estimate(r.inMin)}</span>
            </span>
          )}
          {/* Only when the page passes onMoveUp (switched off for now in ShippingPage). */}
          {r.n > 1 && onMoveUp && (
            <button type="button" onClick={() => onMoveUp(e.id)} className={ui.btnSmall} aria-label={`Move trailer ${e.trailerNumber} up to number ${r.n - 1}`}>
              <Icon name="moveUp" size={18} />
              Move up
            </button>
          )}
        </div>
      </td>
    </tr>
  )
}

// Waiting for a dock, as in the Shipping mockup: a table of the line, and a foot line on the order and on
// everyone on site (`foot`).
export function LineUp({ entries, plan, now, onMoveUp, sampleLoaded, onFillDocks, foot }) {
  const { rows } = plan
  const busy = occupiedDocks(entries).size
  const allBusy = busy >= DOCKS.length
  const soonest = rows.find((r) => r.inMin > 0)
  const openFor = rows.filter((r) => r.inMin === 0).length
  const th = 'px-4 py-2 text-left text-[13px] font-semibold text-muted whitespace-nowrap'
  return (
    <section aria-labelledby="lineup-title" className="min-w-0 overflow-hidden rounded-xl border border-hair bg-panel shadow-card">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
        <h3 id="lineup-title" className="text-[17px] font-bold">
          Waiting for a dock
        </h3>
        {rows.length > 0 && <span className="code rounded-md border border-line px-1.5 text-[12px] leading-[18px] text-muted">{rows.length}</span>}
        {rows.length > 0 && (
          <p className="text-[14px] text-muted">
            {allBusy
              ? `All ${DOCKS.length} docks are busy.${soonest ? ` The first should be free in about ${estimate(soonest.inMin)}.` : ''}`
              : `A dock is open for the ${WORDS[Math.min(openFor, 6)] || 'first'} in line. Assign it from Needs action or the dock tile.`}
          </p>
        )}
      </div>
      {rows.length ? (
        <>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-[14px]">
              <thead>
                <tr className="border-y border-hair bg-field/70">
                  <th className={th}>#</th>
                  <th className={th}>Trailer</th>
                  <th className={th}>Carrier</th>
                  <th className={th}>Load</th>
                  <th className={th}>Booked</th>
                  <th className={th}>Order ready</th>
                  <th className={th + ' text-right'}>Dock</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <LineRow key={r.e.id} r={r} now={now} onMoveUp={onMoveUp} />
                ))}
              </tbody>
            </table>
          </div>
          <p className="px-4 py-2.5 text-[13px] text-muted">
            Booked trucks go first, by booked time, then trucks without a booking, by when their order was ready. Times are estimates from each dock&apos;s step timers.
            {foot && ` ${foot}`}
          </p>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hair px-4 py-3">
          <p className="flex items-center gap-2 text-[15px] text-muted">
            <Icon name="done" size={18} className="text-ok" />
            No trucks waiting for a dock. A truck joins the line when its order is ready and every dock is busy.
          </p>
          {sampleLoaded && (
            <button type="button" onClick={onFillDocks} className={ui.btnGhost}>
              Fill the docks (sample)
            </button>
          )}
        </div>
      )}
    </section>
  )
}
