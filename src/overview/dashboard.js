// The Overview dashboard's numbers: six sections (Real-time Visibility and Tracking, Overall Yard
// Efficiency, Dock Capacity and Utilization, Cost Management, Customer Satisfaction, Carrier Compliance),
// each with its headline figures, its charts (every chart answers one business question, with an insight
// line and the problems flagged) and the actions for "What to do next". Everything comes from the app's
// own records through truckRows() and turnaround/management.js, so the rules match the rest of the app.
// Each section uses its own part of the data, so no two sections count the same thing.
import { truckRows } from '../turnaround/discovery'
import {
  ON_TIME_TARGET,
  OUT_IN_2H_TARGET,
  PASS_TARGET,
  STAGED_TARGET,
  STEPS,
  TURN_TARGET,
  WAIT_TARGET,
  byName,
  chargeOf,
  compareRange,
  dayList,
  daysIn,
  filterRows,
  isCarrierSide,
  readyVsSlot,
  series,
  summarize,
} from '../turnaround/management'
import { DETENTION, DOCK_TARGET } from '../turnaround/targets'
import { YARD_STAGES, yardStageAt } from '../liveYard'
import { inYard } from '../handoff'
import { leftAt } from '../shippingData'
import { DOCKS } from '../yard'
import { reasonById } from '../delayReasons'
import { dayKey, duration } from '../time'

const MIN = 60000
const HOUR = 60 * MIN
// Docks work 5 AM to 9 PM.
export const DOCK_OPEN = 5
export const DOCK_CLOSE = 21
// A check-in saved within this many minutes of the truck arriving counts as recorded on time.
export const CHECKIN_ON_TIME_MIN = 10
// Targets for the new measures (to confirm with the plant).
export const CHECKIN_TARGET = 0.9
export const COMPLETE_TARGET = 0.9
export const DOCK_BUSY_LIMIT = 0.85
// With this many docks busy on average in an hour, there is no room left.
export const DOCKS_FULL = DOCKS.length - 0.5

// ---------------------------------------------------------------- Words
export const pct = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`)
export const usd = (v) => (v == null ? '—' : `$${Math.round(v).toLocaleString()}`)
export const dur = (m) => (m == null ? '—' : duration(m * MIN))
const plural = (n, one, many = one + 's') => `${n.toLocaleString()} ${n === 1 ? one : many}`
const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const dayLabel = (key) => `${WEEKDAY[new Date(`${key}T00:00`).getDay()]} ${Number(key.slice(8))}`
export const hourLabel = (h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`
// Percentages are judged as shown (rounded), so "95%" never sits beside a missed 95% target.
export const below = (v, target) => v != null && Math.round(v * 100) < Math.round(target * 100)
// A truck as the drill-down panel lists it.
const brief = (r, value, flag = false) => ({ id: r.id, trailer: r.e.trailerNumber || r.e.pickupNumber || '—', carrier: r.carrier, customer: r.customer, value, flag })
// The change from the period before: { text, good } (or null). `lowerIsBetter` says which way is good.
export function deltaOf(cur, prev, fmt, lowerIsBetter = true) {
  if (cur == null || prev == null) return null
  const d = cur - prev
  const shown = fmt(Math.abs(d))
  if (!d || shown === fmt(0)) return { text: 'Same as before', good: true, flat: true }
  return { text: `${d > 0 ? '▲' : '▼'} ${shown}`, good: lowerIsBetter ? d < 0 : d > 0 }
}
const avg = (list) => {
  const v = list.filter((x) => x != null && Number.isFinite(x))
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null
}

// ---------------------------------------------------------------- Dock time
// When each truck held its dock: from the dock assigned until it was released (pickups drive off; a drop
// trailer goes to the yard), or left, or now while it is still there.
function dockSpans(rows, now) {
  return rows
    .filter((r) => r.e.dockDoor && Number.isFinite(r.e.dockAssignedAt))
    .map((r) => {
      const start = r.e.dockAssignedAt
      const end = r.e.release?.releasedAt ?? leftAt(r.e) ?? now
      return { r, dock: String(r.e.dockDoor), start, end: Math.max(start, Math.min(end, now)), done: (r.e.release?.releasedAt ?? leftAt(r.e)) != null }
    })
}
// Minutes of [a, b] inside [lo, hi].
const overlap = (a, b, lo, hi) => Math.max(0, Math.min(b, hi) - Math.max(a, lo)) / MIN
const dayStart = (key) => new Date(`${key}T00:00`).getTime()

// ---------------------------------------------------------------- The model
// `range`: { from, to }; `filters`: { carrier, customer, kind }.
export function buildDashboard(entries, range, filters, now = Date.now()) {
  const all = truckRows(entries, now)
  const sameWho = filterRows(all, filters)
  const rows = filterRows(sameWho, range)
  const days = daysIn(range)
  const s = summarize(rows, days)
  const today = dayKey(new Date(now))
  const dayKeys = dayList(range).filter((d) => d <= today)
  const daily = series(rows, range).filter((d) => d.day <= today)

  // ---------- 1. Real-time Visibility and Tracking: what is happening now, and how well it is recorded.
  const here = sameWho.filter((r) => !r.done && r.arrived <= now)
  const stageOf = (r) => yardStageAt(r.e, now) ?? (inYard(r.e) ? 'yard' : 'dropped')
  // The steps are in order, so one blue from light (first step) to deep (last), validated as an ordinal
  // ramp in light and dark (--ov-step-1…6, index.css). Red stays for trucks past 2 hours. Drop trailers
  // not started yet aren't a step of the visit, so they are grey.
  const STAGE_ROWS = [
    ...YARD_STAGES.map((x, i) => ({ key: x.key, label: x.label, color: `var(--ov-step-${i + 1})` })),
    { key: 'yard', label: 'Loaded, in the yard', color: 'var(--ov-step-6)' },
    { key: 'dropped', label: 'Dropped, not started', color: 'var(--color-line)' },
  ]
  const liveStages = STAGE_ROWS.map((st) => {
    const list = here.filter((r) => stageOf(r) === st.key)
    const over = list.filter((r) => !r.drop && r.turn > DETENTION.freeMin).length
    return { ...st, n: list.length, over }
  }).filter((x) => x.n > 0)
  const ages = here
    .filter((r) => !r.drop)
    .map((r) => ({ label: r.e.trailerNumber || r.e.pickupNumber || '—', sub: r.carrier, value: r.turn, flag: r.turn > DETENTION.freeMin }))
    .sort((a, b) => b.value - a.value)
  const oldest = ages[0] ?? null
  // Every truck on site, for the live pipeline: its step, minutes here, and whether it is past 2 hours.
  const liveTrucks = here.map((r) => ({ ...brief(r, r.turn, !r.drop && r.turn > DETENTION.freeMin), stage: stageOf(r), drop: r.drop, minutes: r.turn ?? 0 }))
  liveStages.forEach((st) => (st.trucks = liveTrucks.filter((t) => t.stage === st.key).sort((a, b) => b.minutes - a.minutes)))
  const overNow = ages.filter((a) => a.flag).length

  const delays = rows.filter((r) => Number.isFinite(r.e.createdAt)).map((r) => ({ day: r.day, late: (r.e.createdAt - r.arrived) / MIN > CHECKIN_ON_TIME_MIN }))
  const checkinDays = dayKeys.map((d) => {
    const list = delays.filter((x) => x.day === d)
    const ok = list.filter((x) => !x.late).length
    const v = list.length ? ok / list.length : null
    return { key: d, label: dayLabel(d), value: v, text: pct(v), flag: below(v, CHECKIN_TARGET), detail: `${ok} of ${list.length} saved within ${CHECKIN_ON_TIME_MIN} min` }
  })
  const checkinShare = delays.length ? delays.filter((x) => !x.late).length / delays.length : null
  const lateSaved = delays.filter((x) => x.late).length

  const FIELDS = [
    ['Dock assigned', (r) => r.e.dockAssignedAt],
    ['Loading started', (r) => r.e.loadStartedAt],
    ['Loading finished', (r) => r.e.loadFinishedAt],
    ['Inspection', (r) => r.e.loadingInspection?.savedAt ?? r.e.loadingInspection?.inspectedAt],
  ]
  const finished = rows.filter((r) => r.done)
  const missingBy = FIELDS.map(([label, get]) => ({ label, n: finished.filter((r) => !Number.isFinite(get(r))).length })).sort((a, b) => b.n - a.n)
  const complete = finished.filter((r) => FIELDS.every(([, get]) => Number.isFinite(get(r)))).length
  const completeShare = finished.length ? complete / finished.length : null
  const completeDays = dayKeys.map((d) => {
    const list = finished.filter((r) => r.day === d)
    const ok = list.filter((r) => FIELDS.every(([, get]) => Number.isFinite(get(r)))).length
    const v = list.length ? ok / list.length : null
    return { key: d, label: dayLabel(d), value: v, text: pct(v), flag: below(v, COMPLETE_TARGET), detail: `${ok} of ${list.length} complete` }
  })

  // ---------- 2. Overall Yard Efficiency: the visit from gate in to gate out.
  const turnDays = daily.map((d) => ({ key: d.day, label: dayLabel(d.day), value: d.avgTurn, text: dur(d.avgTurn), flag: d.avgTurn != null && d.avgTurn > TURN_TARGET }))
  const steps = STEPS.map((st) => ({ key: st.key, label: st.label, value: s.steps[st.key], target: st.target, text: dur(s.steps[st.key]), flag: s.steps[st.key] != null && s.steps[st.key] > st.target, color: st.color }))
  const flow = daily.map((d) => ({ key: d.day, label: dayLabel(d.day), parts: [d.pickups, d.drops], total: d.trucks, flag: d.avgTurn != null && d.avgTurn > TURN_TARGET }))
  const perDay = dayKeys.length ? rows.length / dayKeys.length : null
  const STEP_TIME = {
    order: (r) => r.orderWait,
    dock: (r) => r.dockWait,
    work: (r) => (r.preload != null && r.load != null && r.inspect != null ? r.preload + r.load + r.inspect : null),
    leave: (r) => r.paperwork,
  }
  steps.forEach((st) => {
    st.trucks = rows
      .filter((r) => !r.drop && STEP_TIME[st.key](r) != null)
      .map((r) => brief(r, STEP_TIME[st.key](r), STEP_TIME[st.key](r) > st.target))
      .sort((a, b) => b.value - a.value)
      .slice(0, 25)
  })
  // Arrivals by hour of the day, over all the dates.
  const hourOf = (ms) => new Date(ms).getHours()
  const byHour = Array.from({ length: 24 }, (_, h) => {
    const list = rows.filter((r) => hourOf(r.arrived) === h)
    const pickups = list.filter((r) => !r.drop).length
    return { key: h, label: hourLabel(h), short: h % 12 === 0 ? (h ? '12p' : '12a') : `${h % 12}${h < 12 ? 'a' : 'p'}`, pickups, drops: list.length - pickups, total: list.length, trucks: list.map((r) => brief(r, r.turn)) }
  })

  // ---------- 3. Dock Capacity and Utilization: the time trucks held a dock.
  const spans = dockSpans(rows, now)
  const openMin = dayKeys.reduce((sum, d) => {
    const lo = dayStart(d) + DOCK_OPEN * HOUR
    const hi = Math.min(dayStart(d) + DOCK_CLOSE * HOUR, now)
    return sum + Math.max(0, hi - lo) / MIN
  }, 0)
  const docks = DOCKS.map((d) => {
    const mine = spans.filter((x) => x.dock === String(d))
    const busy = dayKeys.reduce((sum, k) => sum + mine.reduce((m, x) => m + overlap(x.start, x.end, dayStart(k) + DOCK_OPEN * HOUR, dayStart(k) + DOCK_CLOSE * HOUR), 0), 0)
    const done = mine.filter((x) => x.done)
    const at = avg(done.map((x) => (x.end - x.start) / MIN))
    return { dock: d, util: openMin ? busy / openMin : null, at, loads: mine.length }
  })
  const utilAll = avg(docks.map((x) => x.util))
  // Each dock's loads, day by day, for the dock schedule (5 AM to 9 PM).
  const schedule = dayKeys.map((k) => {
    const lo = dayStart(k) + DOCK_OPEN * HOUR
    const hi = dayStart(k) + DOCK_CLOSE * HOUR
    const open = Math.max(0, Math.min(hi, now) - lo) / MIN
    return {
      key: k,
      label: dayLabel(k),
      lo,
      hi,
      docks: DOCKS.map((d) => {
        const blocks = spans
          .filter((x) => x.dock === String(d) && x.end > lo && x.start < hi)
          .map((x) => {
            const mins = (x.end - x.start) / MIN
            return { ...brief(x.r, mins, mins > DOCK_TARGET.max), start: Math.max(x.start, lo), end: Math.min(x.end, hi), from: x.start, to: x.end, running: !x.done }
          })
          .sort((a, b) => a.start - b.start)
        const busy = blocks.reduce((m, b) => m + (b.end - b.start) / MIN, 0)
        return { dock: d, blocks, util: open ? busy / open : null }
      }),
    }
  })
  const atDockAll = avg(spans.filter((x) => x.done).map((x) => (x.end - x.start) / MIN))
  const loadsPerDockDay = dayKeys.length ? spans.length / DOCKS.length / dayKeys.length : null
  // Docks busy in each hour: by day for a short range, by weekday for a long one.
  const byWeekday = dayKeys.length > 10
  const cols = byWeekday ? [1, 2, 3, 4, 5, 6, 0].map((w) => ({ key: `w${w}`, label: WEEKDAY[w], days: dayKeys.filter((k) => new Date(`${k}T00:00`).getDay() === w) })) : dayKeys.map((k) => ({ key: k, label: dayLabel(k), days: [k] }))
  const hours = Array.from({ length: DOCK_CLOSE - DOCK_OPEN }, (_, i) => DOCK_OPEN + i)
  const heat = hours.map((h) => ({
    h,
    label: hourLabel(h),
    cells: cols.map((c) => {
      const vals = c.days
        .filter((k) => dayStart(k) + h * HOUR < now)
        .map((k) => spans.reduce((m, x) => m + overlap(x.start, x.end, dayStart(k) + h * HOUR, dayStart(k) + (h + 1) * HOUR), 0) / 60)
      const v = vals.length ? avg(vals) : null
      return { key: c.key, value: v, flag: v != null && v >= DOCKS_FULL }
    }),
  }))
  const fullHours = heat.flatMap((r) => r.cells.filter((c) => c.flag).map((c) => ({ h: r.h, col: c.key })))
  const fullByHour = hours.map((h) => ({ h, n: fullHours.filter((x) => x.h === h).length })).sort((a, b) => b.n - a.n)

  // ---------- 4. Cost Management: waiting charges past the free time.
  let run = 0
  const cumulative = daily.map((d) => {
    run += d.charges
    return { key: d.day, label: dayLabel(d.day), value: run, day: d.charges, text: usd(run) }
  })
  const dailyAvg = daily.length ? s.charges / daily.length : 0
  cumulative.forEach((c) => (c.flag = c.day > 0 && c.day >= dailyAvg * 1.5))
  const charged = rows.filter((r) => chargeOf(r) > 0)
  const reasonMap = new Map()
  for (const r of charged) {
    const id = r.reason ?? 'none'
    const x = reasonMap.get(id) ?? { id, label: id === 'none' ? 'No reason given' : reasonById(id)?.label ?? id, carrier: id !== 'none' && isCarrierSide(id), none: id === 'none', n: 0, value: 0 }
    x.n++
    x.value += chargeOf(r)
    ;(x.trucks ??= []).push(brief(r, chargeOf(r), !x.carrier && !x.none))
    reasonMap.set(id, x)
  }
  const chargeReasons = [...reasonMap.values()].sort((a, b) => b.value - a.value)
  let cum = 0
  chargeReasons.forEach((x) => {
    x.share = s.charges ? x.value / s.charges : 0
    cum += x.share
    x.cum = cum
    x.trucks.sort((a, b) => b.value - a.value)
  })
  // Charges by carrier; past the seventh, folded into "Other carriers".
  const carrierCharges = byName(charged, 'carrier')
    .map((c) => ({ name: c.name, value: c.charges, n: c.trucks }))
    .sort((a, b) => b.value - a.value)
  const byCarrier = carrierCharges.length > 8 ? [...carrierCharges.slice(0, 7), carrierCharges.slice(7).reduce((o, c) => ({ ...o, value: o.value + c.value, n: o.n + c.n }), { name: 'Other carriers', other: true, value: 0, n: 0 })] : carrierCharges
  const pastFree = s.over2h
  const disputeByCarrier = byName(charged.filter((r) => isCarrierSide(r.reason)), 'carrier').map((c) => ({ name: c.name, value: c.charges, n: c.trucks })).sort((a, b) => b.value - a.value)

  // ---------- 5. Customer Satisfaction: orders ready on time and loads right the first time.
  const customers = byName(rows, 'customer')
    .filter((c) => c.stagedOf >= 3 && c.name !== 'Not given')
    .map((c) => ({ label: c.name, value: c.staged, text: pct(c.staged), flag: below(c.staged, STAGED_TARGET), detail: `${c.stagedOf} booked orders`, n: c.stagedOf }))
    .sort((a, b) => a.value - b.value)
  const inspected = rows.filter((r) => r.firstPass != null)
  const fixMap = new Map()
  for (const r of inspected.filter((x) => !x.firstPass)) {
    const li = r.e.loadingInspection
    const what = (li?.issues?.[0] ?? li?.correctiveAction ?? 'Re-checked').replace(/: No$/, '').replace(/, re-checked$/i, '')
    fixMap.set(what, (fixMap.get(what) ?? 0) + 1)
  }
  const fixes = [...fixMap].map(([label, n]) => ({ label, n })).sort((a, b) => b.n - a.n)

  // ---------- 6. Carrier Compliance: arriving at the booked time.
  const carriers = byName(rows, 'carrier')
    .filter((c) => c.booked >= 3)
    .map((c) => ({ label: c.name, value: c.onTime, text: pct(c.onTime), flag: below(c.onTime, ON_TIME_TARGET), detail: `${c.lateCount} late of ${c.booked} booked`, late: c.lateCount, booked: c.booked }))
    .sort((a, b) => a.value - b.value)
  const BINS = [
    { label: '1h+ early', lo: -Infinity, hi: -60 },
    { label: '30-60m early', lo: -60, hi: -30 },
    { label: '15-30m early', lo: -30, hi: -15 },
    { label: 'On time', lo: -15, hi: 15.0001 },
    { label: '15-30m late', lo: 15.0001, hi: 30 },
    { label: '30-60m late', lo: 30, hi: 60 },
    { label: '1h+ late', lo: 60, hi: Infinity },
  ]
  const booked = rows.filter((r) => r.lateMin != null)
  const arrivalBins = BINS.map((b, i) => {
    const list = booked.filter((r) => r.lateMin >= b.lo && r.lateMin < b.hi)
    const n = list.length
    return { key: `b${i}`, label: b.label, value: n, text: String(n), flag: i > 3 && n > 0, side: i < 3 ? 'early' : i === 3 ? 'on' : 'late', trucks: list.map((r) => brief(r, r.lateMin, r.lateMin > 15)).sort((a, b) => b.value - a.value) }
  })
  const lateBooked = booked.filter((r) => r.lateMin > 15)
  const avgLate = avg(lateBooked.map((r) => r.lateMin))

  // The same number of days just before, for "Compare with the days before".
  const prevRange = compareRange(range, 'prev')
  const prevRows = filterRows(sameWho, prevRange)
  const ps = summarize(prevRows, days)
  const prevDays = dayList(prevRange)
  const prev = prevRows.length
    ? {
        s: ps,
        perDay: prevRows.length / prevDays.length,
        turnDays: series(prevRows, prevRange).map((d) => d.avgTurn),
      }
    : null

  return {
    now,
    range,
    prevRange,
    prev,
    days: dayKeys.length,
    trucks: rows.length,
    s,
    live: { here: here.length, overNow, oldest, stages: liveStages, ages: ages.slice(0, 10), agesAll: ages.length, trucks: liveTrucks },
    checkin: { days: checkinDays, share: checkinShare, late: lateSaved, total: delays.length },
    complete: { share: completeShare, n: complete, of: finished.length, missingBy, days: completeDays },
    yard: { turnDays, steps, flow, perDay, byHour },
    dock: { docks, utilAll, atDockAll, loadsPerDockDay, heat, cols, fullHours, fullByHour, byWeekday, schedule },
    cost: { cumulative, reasons: chargeReasons, pastFree, disputeByCarrier, byCarrier, chargedCount: charged.length },
    customer: { customers, fixes, inspected: inspected.length },
    carrier: { carriers, bins: arrivalBins, booked: booked.length, late: lateBooked.length, avgLate },
  }
}

// The carriers and customers to choose from in the filters (named as the charts name them).
export function filterOptions(entries) {
  const rows = truckRows(entries)
  const names = (key) => [...new Set(rows.map((r) => r[key]).filter((n) => n && n !== 'Not given'))].sort()
  return { carrier: names('carrier'), customer: names('customer') }
}

// ---------------------------------------------------------------- What to do next
// Actions worked out from the same model, each with the numbers behind it and the chart that shows it.
// `impact` (dollars, or a severity score) orders them, most important first.
export function nextActions(m) {
  const out = []
  const add = (a) => out.push(a)
  const rate = DETENTION.ratePerHour

  if (m.live.overNow > 0) {
    const o = m.live.oldest
    add({
      id: 'now-over',
      tone: 'bad',
      area: 'Real-time Visibility and Tracking',
      title: `Load trailer ${o.label} first`,
      why: `${plural(m.live.overNow, 'truck is', 'trucks are')} on site past the ${DETENTION.freeMin / 60} free hours right now. Trailer ${o.label} (${o.sub}) has been here ${dur(o.value)}, and each truck over adds $${rate} an hour.`,
      chart: 'rt-live',
      impact: 10000 + m.live.overNow * rate,
    })
  }
  const disp = m.s.disputable
  if (disp > 0) {
    const top = m.cost.disputeByCarrier[0]
    add({
      id: 'dispute',
      tone: 'good',
      area: 'Cost Management',
      title: `Dispute ${usd(disp)} of waiting charges`,
      why: `These charges are on the carrier's side (trailer not pre-cooled, failed trailer check, or a driver issue).${top ? ` Start with ${top.name}: ${usd(top.value)} on ${plural(top.n, 'truck')}.` : ''}`,
      chart: 'cost-reasons',
      impact: disp,
    })
  }
  const ourTop = m.cost.reasons.find((r) => !r.carrier && !r.none)
  if (ourTop) {
    add({
      id: 'our-reason',
      tone: 'bad',
      area: 'Cost Management',
      title: `Fix "${ourTop.label.toLowerCase()}", our biggest cost`,
      why: `It is behind ${usd(ourTop.value)} of waiting charges on ${plural(ourTop.n, 'truck')} in these dates.`,
      chart: 'cost-reasons',
      impact: ourTop.value,
    })
  }
  const noReason = m.cost.reasons.find((r) => r.none)
  if (noReason && noReason.n >= 2) {
    add({
      id: 'no-reason',
      tone: 'warn',
      area: 'Cost Management',
      title: `Give a reason for ${plural(noReason.n, 'charged truck')}`,
      why: `${usd(noReason.value)} of charges have no delay reason, so we can't tell if they can be disputed. Shipping picks reasons on the Live board.`,
      chart: 'cost-reasons',
      impact: noReason.value * 0.5,
    })
  }
  const worstCarrier = m.carrier.carriers.find((c) => c.flag)
  if (worstCarrier) {
    add({
      id: 'carrier-late',
      tone: 'bad',
      area: 'Carrier Compliance',
      title: `Call ${worstCarrier.label} about late arrivals`,
      why: `Only ${worstCarrier.text} of their booked trucks arrived on time (${worstCarrier.detail}). The target is ${pct(ON_TIME_TARGET)}.`,
      chart: 'cc-carriers',
      impact: 400 + worstCarrier.late * 60,
    })
  }
  const busyDock = [...m.dock.docks].filter((d) => d.at != null).sort((a, b) => b.at - a.at)[0]
  if (busyDock && busyDock.at > DOCK_TARGET.max) {
    add({
      id: 'slow-dock',
      tone: 'bad',
      area: 'Dock Capacity and Utilization',
      title: `Check the crew on Dock ${busyDock.dock}`,
      why: `Trucks spent ${dur(busyDock.at)} at Dock ${busyDock.dock} on average, past the ${DOCK_TARGET.max}-minute target. The docks average ${dur(m.dock.atDockAll)}.`,
      chart: 'dock-schedule',
      impact: 500 + (busyDock.at - DOCK_TARGET.max) * 10,
    })
  }
  const peak = m.dock.fullByHour[0]
  if (peak && peak.n > 0) {
    add({
      id: 'peak',
      tone: 'warn',
      area: 'Dock Capacity and Utilization',
      title: `Plan more crew around ${hourLabel(peak.h)}`,
      why: `Every dock was busy at ${hourLabel(peak.h)} on ${plural(peak.n, m.dock.byWeekday ? 'weekday' : 'day')}, so arriving trucks had to wait. Spread bookings away from that hour, or add a crew.`,
      chart: 'dock-heat',
      impact: 300 + peak.n * 50,
    })
  }
  const orderStep = m.yard.steps.find((st) => st.key === 'order')
  if (orderStep?.flag) {
    add({
      id: 'order-wait',
      tone: 'bad',
      area: 'Overall Yard Efficiency',
      title: 'Get orders ready before trucks arrive',
      why: `Trucks waited ${orderStep.text} for their order on average. The target is ${orderStep.target} minutes.`,
      chart: 'yard-steps',
      impact: 450,
    })
  }
  const worstCustomer = m.customer.customers.find((c) => c.flag)
  if (worstCustomer) {
    add({
      id: 'staged',
      tone: 'warn',
      area: 'Customer Satisfaction',
      title: `Stage ${worstCustomer.label} orders earlier`,
      why: `Only ${worstCustomer.text} of their orders were ready before the truck's booked time (${worstCustomer.detail}). The target is ${pct(STAGED_TARGET)}.`,
      chart: 'cs-staged',
      impact: 350,
    })
  }
  if (below(m.s.firstPass, PASS_TARGET)) {
    const fix = m.customer.fixes[0]
    add({
      id: 'first-pass',
      tone: 'warn',
      area: 'Customer Satisfaction',
      title: 'Cut load re-checks',
      why: `${pct(m.s.firstPass)} of loads passed the first time; the target is ${pct(PASS_TARGET)}.${fix ? ` The most common fix was "${fix.label.toLowerCase()}" (${plural(fix.n, 'load')}).` : ''}`,
      chart: 'cs-pass',
      impact: 300,
    })
  }
  if (below(m.checkin.share, CHECKIN_TARGET)) {
    add({
      id: 'checkin',
      tone: 'warn',
      area: 'Real-time Visibility and Tracking',
      title: 'Save check-ins when the truck arrives',
      why: `${plural(m.checkin.late, 'check-in was', 'check-ins were')} saved more than ${CHECKIN_ON_TIME_MIN} minutes after the truck arrived (${pct(1 - m.checkin.share)}). Late records hide trucks from the Live board.`,
      chart: 'rt-health',
      impact: 200,
    })
  }
  if (m.s.over2h != null && m.s.over2h > 1 - OUT_IN_2H_TARGET) {
    add({
      id: 'over2h',
      tone: 'bad',
      area: 'Overall Yard Efficiency',
      title: 'Bring trucks over 2 hours down',
      why: `${pct(m.s.over2h)} of pickups stayed past the ${DETENTION.freeMin / 60} free hours; the limit is ${pct(1 - OUT_IN_2H_TARGET)}. That is ${usd(m.s.charges)} in waiting charges.`,
      chart: 'yard-turn',
      impact: m.s.charges,
    })
  }
  if (m.s.waitDock != null && m.s.waitDock > WAIT_TARGET && !orderStep?.flag) {
    add({
      id: 'dock-wait',
      tone: 'warn',
      area: 'Overall Yard Efficiency',
      title: 'Assign docks faster',
      why: `Trucks waited ${dur(m.s.waitDock)} for a dock on average. The target is ${WAIT_TARGET} minutes.`,
      chart: 'yard-steps',
      impact: 250,
    })
  }
  return out.sort((a, b) => b.impact - a.impact)
}

// A reading for the dashboard's opening line.
export function headline(m) {
  if (!m.trucks) return 'No trucks in these dates.'
  return `${plural(m.trucks, 'truck')} in ${plural(m.days, 'day')}: ${pct(m.s.over2h)} of pickups stayed over 2 hours, costing ${usd(m.s.charges)} in waiting charges.`
}
