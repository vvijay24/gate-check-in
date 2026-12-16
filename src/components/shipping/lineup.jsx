import { DOCKS } from '../../yard'
import { inYard } from '../../handoff'
import { STAGES, currentStage } from '../../stages'
import { dockKey, occupiedDocks } from '../AssignDock'

// Shipping → Live board: the line for the docks (no panel of its own now). When every dock is busy,
// trucks whose order is ready wait in line: booked trucks by booked time, then trucks without a booking by
// when their order was ready. Each is matched to the dock expected to free up first, from the stage timers;
// the dock cards show each empty dock's next load from this.

const MIN = 60000
const mid = (k) => (STAGES[k].min + STAGES[k].max) / 2
// Typical minutes for each step a truck still has at its dock. The last one is waiting for the
// inspector's release and the Gate's check-out.
const STEP_MIN = { preload: mid('preload'), load: mid('load'), inspect: mid('inspect'), checkout: STAGES.checkout.max + mid('checkout') }
const STEPS = Object.keys(STEP_MIN)
// A whole truck at a dock, from dock assigned to leaving.
const TURN_MIN = STEPS.reduce((n, k) => n + STEP_MIN[k], 0)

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
