// "Today in brief": a slim bar on the Overview, Shipping and Loading & Inspection that says in a few
// plain sentences how today is going and what to do next, written for the person reading that page.
// The words come from simple rules over today's numbers (todayBrief below); nothing is sent anywhere.
import { useEffect, useId, useMemo, useState } from 'react'
import { LATE_GRACE_MIN, arrivalMs, clock12, clockTime, dayKey, duration, minutesLate } from '../time'
import { isDrop } from '../metrics'
import { atDockNow, awaitingRelease, inYard } from '../handoff'
import { STAGES, checkedInAt } from '../stages'
import { ORDER_WAIT_MAX, average, detentionFee, leftAt, loadMs, orderStatus } from '../shippingData'
import { NO_SHOW_MIN, apptStatus, makeSampleSchedule } from '../schedule'
import { reasonById } from '../delayReasons'
import { DETENTION } from '../turnaround/targets'
import { IN_LOADING, phaseOf } from './Dashboard'
import { daySummary } from './shipping/daySummary'
import { Icon } from '../icons'
import * as ui from '../ui'

const MIN = 60000
const HOUR = 60 * MIN
const LOAD_MAX = STAGES.load.max
// A dock is slow when its average load runs past the target, or this much above the all-docks average.
const SLOW_OVER_AVERAGE = 1.15

// Who each brief is worded for, for the demo line under the paragraphs.
const AUDIENCE = { manager: 'a plant manager', shipping: 'the shipping clerk', dock: 'the dock crew and inspector' }

// What a saved delay reason means for a dock's loads, in plain words. Only reasons about the dock work.
const DOCK_REASON_WORDS = {
  crew: 'the crew was short-handed',
  temp: 'the product was not at temperature yet',
  qa: 'loads were waiting for QA',
  inspection: 'loads failed their inspection',
  precool: "trailers were not pre-cooled (the carrier's side)",
  trailer: "trailers failed their check (the carrier's side)",
  equipment: 'dock equipment was down',
  driverwait: "drivers were not at their trucks (the carrier's side)",
}

// ---- Small wording helpers -------------------------------------------------------------------------

const usd = (n) => `$${Math.round(n).toLocaleString()}`
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
// "the truck" for one, "the 3 trucks" for more.
const the = (n, one, many = `${one}s`) => (n === 1 ? `the ${one}` : `the ${n} ${many}`)
// A wait in words: "under a minute", "38m", "1h 5m".
const waited = (ms) => (ms < MIN ? 'under a minute' : duration(ms))
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)
const docksWord = (docks) => `${docks.length === 1 ? 'Dock' : 'Docks'} ${list(docks)}`
// A booking's carrier, or the customer's own truck when the carrier is "Pickup".
const ownTruck = (carrier, customer) => (String(carrier).trim().toLowerCase() === 'pickup' ? `${customer || 'The customer'}'s own truck` : carrier)
const isOwnTruck = (carrier) => String(carrier ?? '').trim().toLowerCase() === 'pickup'

// Waiting charges for a visit as they stood at time `t`: detentionFee on the visit as it was then.
function feeAt(e, t) {
  if (!(arrivalMs(e) <= t)) return 0
  const left = leftAt(e)
  return detentionFee(left != null && left <= t ? e : { ...e, timeOut: '', checkedOutAt: undefined }, t)
}

// ---- Today's numbers -------------------------------------------------------------------------------

function facts(entries, now, schedule) {
  const todayKey = dayKey(new Date(now))
  const midnight = new Date(`${todayKey}T00:00`).getTime()
  // Today = visits that arrived since midnight.
  const today = entries.filter((e) => e.dateIn === todayKey && arrivalMs(e) <= now)
  const booked = today.filter((e) => e.appointmentTime)
  const late = booked.filter((e) => (minutesLate(e) ?? 0) > LATE_GRACE_MIN)
  const open = schedule.filter((a) => !a.entryId)
  const notHere = open.filter((a) => apptStatus(a, null, now).key === 'overdue').sort((a, b) => a.ms - b.ms)
  const dueSoon = open.filter((a) => a.ms > now - LATE_GRACE_MIN * MIN && a.ms <= now + HOUR)
  // Bookings still to come, counted as Shipping → Now counts them: not here yet and not a no-show (under
  // NO_SHOW_MIN past the booked time). Those already past their time are part of it.
  const toCome = open.filter((a) => now - a.ms <= NO_SHOW_MIN * MIN)
  const pastTime = toCome.filter((a) => apptStatus(a, null, now).key === 'overdue')
  const noShows = notHere.filter((a) => apptStatus(a, null, now).noShow)

  // Waiting charges: today's total, the last hour, and what each clock hour added.
  const fees = (t) => today.reduce((s, e) => s + feeAt(e, t), 0)
  const charges = fees(now)
  const lastHour = charges - fees(now - HOUR)
  const firstHour = today.length ? new Date(Math.min(...today.map(arrivalMs))).getHours() : new Date(now).getHours()
  const hours = []
  for (let h = firstHour; midnight + h * HOUR <= now; h++) {
    const from = midnight + h * HOUR
    hours.push({ h, label: clockTime(from).replace(':00', ''), value: Math.max(0, fees(Math.min(from + HOUR, now)) - fees(from)) })
  }

  // On site as Shipping → Now counts it: every truck not checked out yet, whatever day it came in. Loaded
  // drop trailers parked in the yard for a driver are on site too, but there's no work left on them.
  const onSiteAll = entries.filter((e) => !e.timeOut)
  const inYardNow = onSiteAll.filter(inYard)
  const onSite = onSiteAll.filter((e) => !inYard(e))
  const pastFree = onSite.filter((e) => detentionFee(e, now) > 0)
  const waitingOrder = onSite.filter((e) => orderStatus(e) === 'Waiting for order').sort((a, b) => checkedInAt(a) - checkedInAt(b))
  const readyDock = onSite.filter((e) => orderStatus(e) === 'Ready for a dock')

  // Carriers late twice or more today (never the customers' own trucks).
  const lateBy = new Map()
  for (const e of late) if (!isOwnTruck(e.truckName) && e.truckName) lateBy.set(e.truckName, (lateBy.get(e.truckName) ?? 0) + 1)
  const lateCarriers = [...lateBy].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1])

  // Loads finished today, by dock, and the slowest dock if it counts as slow.
  const loads = today.filter((e) => e.dockDoor && loadMs(e) != null)
  const avgLoad = average(loads.map(loadMs))
  const docks = [...new Set(loads.map((e) => String(e.dockDoor)))].map((dock) => {
    const at = loads.filter((e) => String(e.dockDoor) === dock)
    return { dock, avg: average(at.map(loadMs)), n: at.length }
  })
  const slowest = docks.sort((a, b) => b.avg - a.avg)[0] ?? null
  const slow = slowest && (slowest.avg > LOAD_MAX * MIN || slowest.avg > avgLoad * SLOW_OVER_AVERAGE) ? slowest : null
  let slowReason = null
  if (slow) {
    const ids = today.filter((e) => String(e.dockDoor) === slow.dock && DOCK_REASON_WORDS[e.delayReason?.id]).map((e) => e.delayReason.id)
    const top = ids.sort((a, b) => ids.filter((x) => x === b).length - ids.filter((x) => x === a).length)[0]
    slowReason = top ? { id: top, words: DOCK_REASON_WORDS[top], label: reasonById(top)?.label } : null
  }

  // At the docks right now (any day's trucks still there).
  const atDock = entries.filter(atDockNow)
  const loadingNow = atDock.filter((e) => IN_LOADING.includes(phaseOf(e)))
  const finished = atDock.filter((e) => phaseOf(e) === 'inspect').sort((a, b) => a.loadFinishedAt - b.loadFinishedAt)
  const failed = atDock.filter((e) => phaseOf(e) === 'failed')
  const toInspect = [...finished, ...failed]
  const overTarget = atDock.filter((e) => phaseOf(e) === 'loading' && now - e.loadStartedAt > LOAD_MAX * MIN)
  const emptyToCheck = atDock.filter((e) => ['trailer', 'trailerFail'].includes(phaseOf(e)))
  const toRelease = atDock.filter(awaitingRelease)

  return {
    today, pickups: today.filter((e) => !isDrop(e)).length, drops: today.filter(isDrop).length,
    bookedSoFar: booked.length + notHere.length, late, notHere, dueSoon, toCome, pastTime, noShows, onSiteAll, inYardNow,
    charges, lastHour, hours, onSite, pastFree, waitingOrder, readyDock, lateCarriers,
    avgLoad, slow, slowReason, loadingNow, finished, failed, toInspect, overTarget, emptyToCheck, toRelease,
  }
}

// ---- The words -------------------------------------------------------------------------------------

// Today's brief for one role: 'manager' (Overview), 'shipping' or 'dock' (Loading & Inspection).
// Returns { short: [2 sentences], paras: [[sentences]], actions: [up to 3], nums: [4 × { label, value,
// tone, note }], hours, empty }. Numbers wrapped in ** are shown in bold.
//
// LLM hook: later, send the same numbers to an LLM and show its sentences here instead.
export function todayBrief(entries, now, role, schedule = makeSampleSchedule(entries, now)) {
  const f = facts(entries, now, schedule)
  if (!f.today.length) return { empty: true, short: [], paras: [], actions: [], nums: [], hours: [] }
  const b = (v) => `**${v}**`
  const lateLine = (prefix) =>
    f.lateCarriers.length
      ? `${prefix}${list(f.lateCarriers.map(([name, n], i) => (i === 0 ? `${name} came in late ${n} times today` : `${name} ${n} times`)))}.`
      : null
  const slowLine = f.slow && `Dock ${f.slow.dock} is the slowest at ${b(duration(f.slow.avg))} a load, against ${duration(f.avgLoad)} across all docks.`
  const slowWhy = f.slowReason && `Shipping noted that ${f.slowReason.words}.`
  const slowAction = f.slow && (f.slowReason?.id === 'crew' ? `Add a loader to Dock ${f.slow.dock}, where the crew is short-handed.` : `Check with Dock ${f.slow.dock}'s crew about slow loads.`)
  const pastFreeLine = f.pastFree.length
    ? f.pastFree.length === 1
      ? `${b('1 truck')} is past its ${DETENTION.freeMin / 60} free hours and still here, adding $${DETENTION.ratePerHour} an hour.`
      : `${b(count(f.pastFree.length, 'truck'))} are past their ${DETENTION.freeMin / 60} free hours and still here, each adding $${DETENTION.ratePerHour} an hour.`
    : null
  const notHereNames = f.notHere.slice(0, 3).map((a) => `${ownTruck(a.carrier, a.customer)} (${clock12(a.time)})`)
  const tidy = (items) => items.filter(Boolean)

  if (role === 'manager') {
    const arrived = `${b(f.today.length)} ${f.today.length === 1 ? 'truck' : 'trucks'} in so far`
    const lateBit = f.bookedSoFar ? `${f.late.length ? b(f.late.length) : 'none'} of ${f.bookedSoFar} booked trucks came in late` : ''
    const awayBit = f.notHere.length ? `${b(f.notHere.length)} ${f.notHere.length === 1 ? "isn't" : "aren't"} here yet` : ''
    const s1 = `${arrived}${lateBit ? `: ${lateBit}` : ''}${awayBit ? `${lateBit ? ' and ' : ': '}${awayBit}` : ''}.`
    const money = f.charges >= 1 ? `Waiting charges are ${b(usd(f.charges))} today${f.lastHour >= 1 ? `, up ${b(usd(f.lastHour))} in the last hour` : ''}` : 'No waiting charges so far today'
    const s2 = `${money}${f.slow ? `; Dock ${f.slow.dock} is the slowest at ${b(duration(f.slow.avg))} a load.` : '.'}`
    return {
      short: [s1, s2],
      paras: [
        tidy([
          `${count(f.today.length, 'truck')} came in since midnight: ${f.drops ? `${count(f.pickups, 'pickup')} and ${count(f.drops, 'drop trailer')}` : 'all pickups'}.`,
          f.bookedSoFar && `${f.late.length || 'None'} of ${f.bookedSoFar} booked trucks came in more than ${LATE_GRACE_MIN} minutes late.`,
          f.notHere.length && `${f.notHere.length === 1 ? 'One booked truck is' : `${f.notHere.length} booked trucks are`} not here yet: ${list(notHereNames)}.`,
          f.dueSoon.length && `${count(f.dueSoon.length, 'more truck', 'more trucks')} ${f.dueSoon.length === 1 ? 'is' : 'are'} due in the next hour.`,
        ]),
        tidy([
          f.charges >= 1 ? `Waiting charges are ${usd(f.charges)} today${f.lastHour >= 1 ? `, ${usd(f.lastHour)} of it in the last hour` : ''}.` : 'No waiting charges so far today.',
          pastFreeLine,
        ]),
        tidy([lateLine(''), slowLine, slowWhy]),
      ].filter((p) => p.length),
      actions: tidy([
        f.notHere.length && `Call the ${f.notHere.length === 1 ? "carrier of the booked truck that isn't" : `carriers of the ${f.notHere.length} booked trucks that aren't`} here yet.`,
        f.pastFree.length && `Get ${the(f.pastFree.length, 'truck')} past ${DETENTION.freeMin / 60} hours loaded and out first.`,
        slowAction,
      ]).slice(0, 3),
      nums: [
        { label: 'Trucks in', value: String(f.today.length) },
        { label: 'Late', value: f.bookedSoFar ? `${f.late.length} /${f.bookedSoFar}` : '—', tone: f.late.length ? 'bad' : undefined, note: f.late.length ? 'came in late' : undefined },
        { label: 'Not here yet', value: f.notHere.length ? String(f.notHere.length) : 'None', tone: f.notHere.length ? 'bad' : undefined, note: f.notHere.length ? 'booked, past their time' : undefined },
        { label: 'Waiting charges', value: usd(f.charges), tone: f.charges >= 1 ? 'bad' : undefined, spark: f.hours.slice(-5) },
      ],
      hours: f.hours,
    }
  }

  if (role === 'shipping') {
    const w = f.waitingOrder.length
    const r = f.readyDock.length
    // The same counts as the Now page's day summary ("8 on site", "17 to come"), split up.
    const all = f.onSiteAll.length
    const day = daySummary(entries, schedule, now)
    const y = f.inYardNow.length
    const parts = tidy([w && `${b(w)} waiting for their order`, r && `${b(r)} ready for a dock`, y && `${b(y)} loaded ${y === 1 ? 'trailer' : 'trailers'} in the yard`])
    const s1 = all ? `${b(all)} ${all === 1 ? 'truck' : 'trucks'} on site${parts.length ? `: ${list(parts)}` : ''}.` : 'No trucks on site right now.'
    const comeParts = tidy([f.pastTime.length && `${b(f.pastTime.length)} past ${f.pastTime.length === 1 ? 'its' : 'their'} booked time`, f.dueSoon.length && `${b(f.dueSoon.length)} due in the next hour`])
    const s2 = f.toCome.length
      ? `${b(f.toCome.length)} booked ${f.toCome.length === 1 ? 'truck' : 'trucks'} still to come today${comeParts.length ? `: ${list(comeParts)}` : ''}.`
      : 'No more booked trucks to come today.'
    const longest = f.waitingOrder[0]
    const longestMs = longest && now - checkedInAt(longest)
    return {
      short: [s1, s2],
      paras: [
        tidy([
          longest &&
            `${w === 1 ? 'The only truck waiting for its order' : 'The longest wait for an order'} is trailer ${longest.trailerNumber || '—'}${longest.customerPickupFor ? ` for ${longest.customerPickupFor}` : ''}, at ${b(waited(longestMs))}.`,
          longest && longestMs > ORDER_WAIT_MAX * MIN && `That is past the ${ORDER_WAIT_MAX}-minute target.`,
        ]),
        tidy([pastFreeLine, f.charges >= 1 ? `Waiting charges are ${usd(f.charges)} today.` : 'No waiting charges so far today.']),
        tidy([
          lateLine(''),
          f.notHere.length && `Past their booked time and not here yet: ${list(notHereNames)}.`,
          f.noShows.length &&
            `${f.noShows.length === 1 ? 'One of them is a no-show' : `${f.noShows.length} of them are no-shows`}, over ${NO_SHOW_MIN / 60} hours past the booked time, so ${f.noShows.length === 1 ? "it isn't" : "they aren't"} counted as still to come.`,
        ]),
      ].filter((p) => p.length),
      actions: tidy([
        w && (w === 1 ? `Chase the order a truck is waiting for; it has waited ${waited(longestMs)}.` : `Chase the ${w} orders trucks are waiting for; the longest has waited ${waited(longestMs)}.`),
        f.notHere.length && `Call about the booked trucks not here: ${list(notHereNames)}.`,
        f.pastFree.length && `Ask the dock to load ${the(f.pastFree.length, 'truck')} past ${DETENTION.freeMin / 60} hours first.`,
      ]).slice(0, 3),
      nums: [
        // Today's total from daySummary(): trucks today = left + on site + still to come, all three in the note.
        { label: 'Trucks today', value: String(day.trucks), note: `${day.left} left · ${day.onSite} on site · ${day.toCome} to come` },
        { label: 'On site', value: String(all), note: y ? `${y} in the yard` : undefined },
        { label: 'Waiting for order', value: w ? String(w) : 'None', tone: w ? 'warn' : undefined, note: w ? 'order not ready' : undefined },
        { label: 'Past booked time', value: f.notHere.length ? String(f.notHere.length) : 'None', tone: f.notHere.length ? 'bad' : undefined, note: f.notHere.length ? (f.noShows.length ? `not here, ${f.noShows.length} no-show` : 'not here yet') : undefined },
        { label: 'Past 2 hours', value: f.pastFree.length ? String(f.pastFree.length) : 'None', tone: f.pastFree.length ? 'bad' : undefined, note: f.pastFree.length ? 'adding charges' : undefined },
        // Today's load (it replaced the day summary card on Shipping → Now), from the same daySummary():
        // every truck that left, is on site or is still to come.
        { label: 'Orders', value: day.orders.toLocaleString(), note: 'booked and checked in' },
        { label: 'Fresh · Frozen', value: `${day.fresh} · ${day.frozen}`, note: day.unknown ? `orders, ${day.unknown} not known yet` : 'orders' },
        { label: 'Pallets', value: day.pallets.toLocaleString(), note: 'booked or loaded' },
        { label: 'Cases', value: day.cases ? day.cases.toLocaleString() : 'None yet', note: 'so far, from load sheets' },
      ],
      hours: f.hours,
    }
  }

  // role === 'dock'
  const L = f.loadingNow.length
  const I = f.toInspect.length
  const s1 = `${L ? `${b(L)} ${L === 1 ? 'truck' : 'trucks'} loading` : 'No trucks loading'} and ${I ? `${b(I)} waiting for inspection` : 'none waiting for inspection'} right now.`
  const avgOver = f.avgLoad != null && f.avgLoad > LOAD_MAX * MIN
  const s2 =
    f.avgLoad != null
      ? `Loads are taking ${b(duration(f.avgLoad))} today against a ${LOAD_MAX}-minute target${f.slow ? `; Dock ${f.slow.dock} is the slowest at ${b(duration(f.slow.avg))}.` : '.'}`
      : 'No loads finished yet today.'
  const overDocks = f.overTarget.map((e) => String(e.dockDoor))
  const oldest = f.finished[0]
  return {
    short: [s1, s2],
    paras: [
      tidy([slowLine, slowWhy]),
      tidy([
        overDocks.length === 1 && `Dock ${overDocks[0]} has been loading for ${duration(now - f.overTarget[0].loadStartedAt)}, past the ${LOAD_MAX}-minute target.`,
        overDocks.length > 1 && `${docksWord(overDocks)} are loading past the ${LOAD_MAX}-minute target.`,
        f.emptyToCheck.length && `${f.emptyToCheck.length === 1 ? 'One empty trailer needs its' : `${f.emptyToCheck.length} empty trailers need their`} trailer check, at ${docksWord(f.emptyToCheck.map((e) => String(e.dockDoor)))}.`,
        f.toRelease.length && `${f.toRelease.length === 1 ? 'One passed load is' : `${f.toRelease.length} passed loads are`} waiting to be released.`,
      ]),
    ].filter((p) => p.length),
    actions: tidy([
      oldest && `Inspect ${the(f.finished.length, 'finished load')}; ${f.finished.length === 1 ? 'it' : 'the oldest'} has waited ${waited(now - oldest.loadFinishedAt)}.`,
      overDocks.length ? `Help ${docksWord(overDocks)}, loading past target.` : slowAction,
      f.toRelease.length && `Release ${the(f.toRelease.length, 'passed load')} to the gate.`,
      f.failed.length && `Re-check ${the(f.failed.length, 'failed load')}.`,
    ]).slice(0, 3),
    nums: [
      { label: 'Loading now', value: L ? String(L) : 'None' },
      { label: 'To inspect', value: I ? String(I) : 'None', tone: I ? 'warn' : undefined, note: I ? 'waiting for inspection' : undefined },
      { label: 'Avg load today', value: f.avgLoad != null ? duration(f.avgLoad) : '—', tone: avgOver ? 'bad' : undefined, note: avgOver ? `over the ${LOAD_MAX}m target` : f.avgLoad != null ? `target ${LOAD_MAX}m` : undefined },
      { label: 'Slowest dock', value: f.slow ? `Dock ${f.slow.dock}` : 'None', tone: f.slow ? 'bad' : undefined, note: f.slow ? `slow, ${duration(f.slow.avg)} a load` : undefined },
    ],
    hours: f.hours,
  }
}

// ---- The bar ---------------------------------------------------------------------------------------

// "**3** trucks" → 3 in bold.
function Rich({ text }) {
  return text.split('**').map((part, i) => (i % 2 ? <b key={i} className="font-bold text-ink">{part}</b> : part))
}

const TONE = { bad: 'text-danger', warn: 'text-warn-edge' }

function Spark({ hours }) {
  const max = Math.max(1, ...hours.map((h) => h.value))
  return (
    <span aria-hidden="true" className="ml-1.5 inline-flex h-4 items-end gap-[2px] align-baseline">
      {hours.map((h) => (
        <span key={h.h} className="w-[4px] rounded-t-[2px] bg-chart-live" style={{ height: `${Math.max(2, (h.value / max) * 16)}px` }} />
      ))}
    </span>
  )
}

// Waiting charges added in each hour today, as bars (Overview only).
function HourBars({ hours }) {
  const [tip, setTip] = useState(null)
  const [table, setTable] = useState(false)
  const max = Math.max(1, ...hours.map((h) => h.value))
  const top = hours.reduce((a, h) => (h.value > (a?.value ?? 0) ? h : a), null)
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <h3 className="font-display text-[15px] font-semibold">Waiting charges by hour</h3>
      <p className="text-[13px] text-muted">Each bar is one hour today. It shows the waiting charges added in that hour.</p>
      <span className="text-[12px] font-semibold text-muted">↑ Waiting charges added ($)</span>
      <div className="relative flex h-24 items-end gap-[2px] border-b border-line" role="img" aria-label={`Waiting charges by hour today. Highest: ${top ? `${usd(top.value)} at ${top.label}` : 'none'}.`}>
        {hours.map((h) => (
          <span
            key={h.h}
            tabIndex={0}
            onMouseEnter={() => setTip(h)}
            onMouseLeave={() => setTip(null)}
            onFocus={() => setTip(h)}
            onBlur={() => setTip(null)}
            aria-label={`${h.label}: ${usd(h.value)}`}
            className="relative flex h-full min-w-0 flex-1 cursor-default items-end outline-offset-1"
          >
            <span className="w-full rounded-t-[4px] bg-chart-live" style={{ height: `${h.value > 0 ? Math.max(3, (h.value / max) * 100) : 0}%` }} />
            {h === top && h.value > 0 && <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-[11px] font-semibold whitespace-nowrap text-ink">{usd(h.value)}</span>}
          </span>
        ))}
        {tip && (
          <span className="pointer-events-none absolute top-0 left-0 rounded-lg border border-hair bg-panel px-2 py-1 text-[12px] font-semibold shadow-overlay">
            {tip.label}: {usd(tip.value)}
          </span>
        )}
      </div>
      <div className="flex justify-between text-[11px] text-muted" aria-hidden="true">
        <span>{hours[0]?.label}</span>
        <span>{hours.at(-1)?.label}</span>
      </div>
      <span className="text-center text-[12px] font-semibold text-muted">Hour of the day →</span>
      <button type="button" onClick={() => setTable((v) => !v)} className={ui.btnGhost + ' justify-self-start text-[13px]'} aria-expanded={table}>
        {table ? 'Hide table' : 'Show as table'}
      </button>
      {table && (
        <table className={ui.table}>
          <thead>
            <tr>
              <th className={ui.th}>Hour</th>
              <th className={ui.th + ui.num}>Charges added</th>
            </tr>
          </thead>
          <tbody>
            {hours.map((h) => (
              <tr key={h.h} className={ui.tr}>
                <td className="px-3 py-1.5">{h.label}</td>
                <td className={'px-3 py-1.5' + ui.num}>{usd(h.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

// The bar. `schedule` is today's booking list (App's); without it the sample schedule is built here.
// `needs`: Shipping's own count of things that need action (Now → Action required), so the button and
// the Now page say the same number; the brief then lists the first steps.
// `compact`: start folded to one line (Shipping's Live board).
export default function TodayBrief({ role, entries, schedule, needs, compact = false }) {
  const [now, setNow] = useState(Date.now)
  const [open, setOpen] = useState(false)
  const panelId = useId()
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(t)
  }, [])
  const brief = useMemo(() => todayBrief(entries, now, role, schedule ?? makeSampleSchedule(entries, now)), [entries, now, role, schedule])
  if (brief.empty) return null
  const chart = role === 'manager'
  const n = brief.actions.length
  // A long row of numbers (Shipping's, with today's load) stays under the sentences on wide screens too,
  // so the sentences keep their width; a short row sits beside them.
  const long = brief.nums.length > 5

  // Folded (Shipping's Live board): one line with the four numbers a clerk acts on; "Show all" opens the
  // full brief.
  if (compact && !open) {
    const keep = ['On site', 'Waiting for order', 'Past booked time', 'Past 2 hours']
    return (
      <section aria-label="Today in brief" className="no-print flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-hair border-l-4 border-l-yard-load bg-panel px-4 py-2.5 shadow-card">
        <p className="font-display text-[15px] font-bold whitespace-nowrap">
          Today in brief <span className="font-body text-[12px] font-normal text-muted">as of {clockTime(now)}</span>
        </p>
        <dl className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
          {brief.nums
            .filter((x) => keep.includes(x.label))
            .map((x) => (
              <div key={x.label} className="flex items-baseline gap-1.5">
                <dt className="text-[13px] font-semibold text-muted">{x.label}</dt>
                <dd className={'text-[17px] font-bold tabular-nums ' + (TONE[x.tone] ?? 'text-ink')}>{x.value}</dd>
              </div>
            ))}
        </dl>
        <button type="button" aria-expanded={false} onClick={() => setOpen(true)} className={ui.btnGhost + ' ml-auto text-[14px]'}>
          Show all
          <Icon name="chevron" size={16} className="rotate-90" />
        </button>
      </section>
    )
  }

  return (
    <section aria-label="Today in brief" className="no-print overflow-hidden rounded-2xl border border-hair border-l-4 border-l-yard-load bg-panel shadow-card">
      <div className={'grid items-center gap-x-5 gap-y-3 px-4 py-3 md:grid-cols-[auto_minmax(0,1fr)_auto] ' + (long ? '' : 'xl:grid-cols-[auto_minmax(0,1fr)_auto_auto]')}>
        <div className="min-w-0">
          <p className="font-display text-[15px] font-bold whitespace-nowrap">Today in brief</p>
          <p className="text-[12px] whitespace-nowrap text-muted">As of {clockTime(now)}</p>
        </div>
        <div className="min-w-0 text-[15px] leading-snug text-muted">
          {brief.short.map((s, i) => (
            <p key={i}>
              <Rich text={s} />
            </p>
          ))}
        </div>
        <dl
          className={
            'grid grid-cols-2 gap-x-4 gap-y-2 md:col-span-3 md:row-start-2 ' +
            (long
              ? // One row from 1440px; below that a grid with room for each one-line note (4, then 5 across).
                'border-t border-hair pt-3 sm:grid-cols-3 md:grid-cols-4 md:gap-y-3 xl:grid-cols-5 min-[1440px]:flex min-[1440px]:flex-nowrap min-[1440px]:gap-0 min-[1440px]:divide-x min-[1440px]:divide-hair'
              : 'md:flex md:flex-wrap md:gap-0 md:divide-x md:divide-hair xl:col-span-1 xl:col-start-3 xl:row-start-1')
          }
        >
          {brief.nums.map((x) => (
            <div key={x.label} className={'min-w-0 ' + (long ? 'min-[1440px]:px-3.5 min-[1440px]:first:pl-0' :'md:px-4 md:first:pl-0 xl:first:pl-4')}>
              <dt className="text-[12px] font-semibold whitespace-nowrap text-muted">{x.label}</dt>
              <dd className={'font-body text-[22px] leading-tight font-bold whitespace-nowrap tabular-nums ' + (TONE[x.tone] ?? 'text-ink')}>
                {x.value}
                {x.spark && <Spark hours={x.spark} />}
              </dd>
              {/* One line: a note never breaks mid-phrase ("no- / show"); the row makes room instead. */}
              {x.note && <dd className={'text-[12px] leading-tight whitespace-nowrap ' + (TONE[x.tone] ?? 'text-muted')}>{x.note}</dd>}
            </div>
          ))}
        </dl>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((v) => !v)}
          className={ui.btnSmall + ' justify-self-start md:col-start-3 md:row-start-1 md:justify-self-end ' + (long ? '' : 'xl:col-start-4')}
        >
          {open
            ? 'Close'
            : needs != null
              ? needs
                ? `Read the brief, ${count(needs, 'thing')} ${needs === 1 ? 'needs' : 'need'} action`
                : 'Read the brief'
              : n
                ? `Read the brief, ${count(n, 'thing')} to do`
                : 'Read the brief'}
          <Icon name="chevron" size={16} className={'transition-transform duration-150 ' + (open ? '-rotate-90' : 'rotate-90')} />
        </button>
      </div>
      {open && (
        <div id={panelId} className={'grid animate-fade gap-6 border-t border-hair px-4 py-4 ' + (chart ? 'md:grid-cols-2 xl:grid-cols-3' : 'md:grid-cols-2')}>
          <div className="grid min-w-0 content-start gap-2.5 text-[14px]">
            {brief.paras.map((p, i) => (
              <p key={i}>
                {p.map((s, j) => (
                  <span key={j}>
                    <Rich text={s} />{' '}
                  </span>
                ))}
              </p>
            ))}
            <p className="text-[12px] text-muted">Demo: simple rules write this from today's numbers. In the real app an LLM would write it, worded for {AUDIENCE[role]}.</p>
          </div>
          <div className="grid min-w-0 content-start gap-2">
            <h3 className="font-display text-[15px] font-semibold">{needs ? 'What to do first' : 'What to do'}</h3>
            {needs > 0 && (
              <p className="text-[13px] text-muted">
                All {count(needs, 'thing')} {needs === 1 ? 'is' : 'are'} listed under Action required on the Live board. Start with these.
              </p>
            )}
            {n ? (
              <ol className="grid list-decimal gap-1.5 pl-5 text-[14px]">
                {brief.actions.map((a, i) => (
                  <li key={i}>
                    <Rich text={a} />
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-[14px] text-muted">Nothing needs you right now.</p>
            )}
          </div>
          {chart && <HourBars hours={brief.hours} />}
        </div>
      )}
    </section>
  )
}
