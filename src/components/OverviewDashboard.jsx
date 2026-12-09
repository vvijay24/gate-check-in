import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import * as ui from '../ui'
import { Icon } from '../icons'
import { clockTime, dayKey, shiftDate } from '../time'
import { DEFAULT_PRESET, ON_TIME_TARGET, OUT_IN_2H_TARGET, PASS_TARGET, PRESETS, STAGED_TARGET, TURN_TARGET, fmtRange } from '../turnaround/management'
import { DETENTION, DOCK_TARGET } from '../turnaround/targets'
import { DOCKS } from '../yard'
import { CHECKIN_ON_TIME_MIN, CHECKIN_TARGET, COMPLETE_TARGET, DOCK_BUSY_LIMIT, below, buildDashboard, deltaOf, dur, filterOptions, hourLabel, nextActions, pct, usd } from '../overview/dashboard'
import { ChartCard, Columns, DockSchedule, DotPlot, HATCH, HBars, Health, Heat, HeroLine, Line, Pareto, Pill, Pipeline, Segmented, Treemap, VisitSteps } from './overview/charts'

// The Overview tab: a dashboard for the poultry plant's managers. A navy band leads with the one hero
// figure (waiting charges, with their running total); six sections follow (Real-time Visibility and
// Tracking, Overall Yard Efficiency, Dock Capacity and Utilization, Cost Management, Customer Satisfaction,
// Carrier Compliance). Every number appears in one place only: each chart card carries its own headline
// figure, so there are no separate rows of number tiles. Each chart answers one business question with an
// insight line and flags problems in red.
// Interactive: tap a carrier, customer or day to focus the whole page on it (shown as chips you can clear);
// tap a truck, dock, step, hour, reason or arrival window to open the drill-down panel listing the trucks
// behind it; Compare shows the change from the same number of days before. Filters sit in a left sidebar
// that slides out and closes itself; Day/Night (a wipe across the page) and Black-and-White change this page
// only and are remembered on the device; Play tour walks through every chart; What to do next lists actions
// worked out from the same numbers. Every figure comes from overview/dashboard.js.

const MODE_KEY = 'overview-mode'
const TOUR_MS = 6500
const SECTIONS = [
  { id: 'realtime', title: 'Real-time Visibility and Tracking', short: 'Live yard', icon: 'realtime', line: 'Right now, and whether the records behind it can be trusted.' },
  { id: 'yard', title: 'Overall Yard Efficiency', short: 'Yard efficiency', icon: 'speed', line: 'How quickly a truck gets from the gate, through the dock and out again.' },
  { id: 'dock', title: 'Dock Capacity and Utilization', short: 'Docks', icon: 'dock', line: 'How busy each dock is, and when we run out of docks.' },
  { id: 'cost', title: 'Cost Management', short: 'Cost', icon: 'money', line: 'Why we pay waiting charges, and who we pay them to.' },
  { id: 'customer', title: 'Customer Satisfaction', short: 'Customers', icon: 'satisfaction', line: 'Orders ready on time, and loads right the first time.' },
  { id: 'carrier', title: 'Carrier Compliance', short: 'Carriers', icon: 'truck', line: 'Whether carriers arrive at their booked time.' },
]
const TONE = {
  bad: { icon: 'warning', cls: 'ov-bad-text', label: 'Fix now' },
  warn: { icon: 'alert', cls: 'text-warn-ink', label: 'Improve' },
  good: { icon: 'coins', cls: 'text-ok', label: 'Money back' },
}

function loadMode() {
  try {
    return { night: false, bw: false, compare: true, ...JSON.parse(localStorage.getItem(MODE_KEY)) }
  } catch {
    return { night: false, bw: false, compare: true }
  }
}
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const plural = (n, one, many = one + 's') => `${n.toLocaleString()} ${n === 1 ? one : many}`

// A change from the days before as a pill (nothing when Compare is off or there is nothing to compare).
function DeltaPill({ d, before }) {
  if (!d) return null
  return (
    <Pill tone={d.flat ? 'grey' : d.neutral ? 'grey' : d.good ? 'good' : 'bad'} title={`Compared with ${before}`}>
      {d.flat ? d.text : `${d.text} vs before`}
    </Pill>
  )
}

// ---------------------------------------------------------------- The charts, section by section
// Each: { id, section, span, question, figure, insight, bad, body, legend, note, table, tools }.
// `h`: { drill, focus, focusDay, schedIdx, setSchedIdx, compare }.
function chartsFor(m, h) {
  const s = m.s
  const live = m.live
  const before = fmtRange(m.prevRange)
  const dp = (cur, prev, fmt, lowerIsBetter, neutral) => {
    if (!h.compare || !m.prev) return null
    const d = deltaOf(cur, prev, fmt, lowerIsBetter)
    return d && neutral ? { ...d, neutral: true } : d
  }
  const ps = m.prev?.s
  const target = (t) => <Pill>{t}</Pill>

  // ---------- Real-time
  const oldest = live.oldest
  const worstStep = [...m.yard.steps].filter((x) => x.flag).sort((a, b) => b.value / b.target - a.value / a.target)[0]
  const bigStep = worstStep ?? [...m.yard.steps].filter((x) => x.value != null).sort((a, b) => b.value - a.value)[0]
  const overDays = m.yard.turnDays.filter((d) => d.flag).length
  const hoursByPick = [...m.yard.byHour].sort((a, b) => b.pickups - a.pickups)
  const peakHours = hoursByPick.filter((x) => x.pickups > 0).slice(0, 2).sort((a, b) => a.key - b.key)
  const night = m.yard.byHour.filter((x) => x.key < 5 || x.key >= 21).reduce((a, x) => a + x.drops, 0)
  const drops = m.yard.byHour.reduce((a, x) => a + x.drops, 0)

  const sched = m.dock.schedule
  const idx = Math.min(h.schedIdx ?? sched.length - 1, sched.length - 1)
  const day = sched[idx]
  const daySlow = day ? day.docks.flatMap((d) => d.blocks.filter((b) => b.flag)) : []
  const dayBusy = day ? [...day.docks].sort((a, b) => (b.util ?? 0) - (a.util ?? 0))[0] : null
  const peak = m.dock.fullByHour[0]

  const ourTop = m.cost.reasons.find((r) => !r.carrier && !r.none)
  const topTwo = m.cost.byCarrier.slice(0, 2)
  const topTwoShare = s.charges ? topTwo.reduce((a, c) => a + c.value, 0) / s.charges : 0

  const customers = [...m.customer.customers].sort((a, b) => b.value - a.value)
  const lowCustomers = m.customer.customers.filter((c) => c.flag)
  const carriers = [...m.carrier.carriers].sort((a, b) => b.value - a.value)
  const lowCarriers = m.carrier.carriers.filter((c) => c.flag)
  const passed = m.customer.inspected - (s.rechecked ?? 0)
  const onBin = m.carrier.bins.find((b) => b.side === 'on')

  return [
    {
      id: 'rt-live',
      section: 'realtime',
      span: 'xl:col-span-8',
      question: 'Where is every truck right now?',
      figure: {
        value: live.here,
        label: 'on site now',
        pills: live.overNow ? <Pill tone="bad">{live.overNow} past 2 hours</Pill> : live.here ? <Pill tone="good">None past 2 hours</Pill> : null,
      },
      insight: !live.here
        ? 'No trucks on site right now.'
        : live.overNow
          ? `${plural(live.overNow, 'pickup has', 'pickups have')} been here over 2 hours, each adding $${DETENTION.ratePerHour} an hour. Trailer ${oldest.label} (${oldest.sub}) is at ${dur(oldest.value)}.`
          : oldest
            ? `Every pickup is within its 2 free hours. The longest here is trailer ${oldest.label} at ${dur(oldest.value)}.`
            : 'Only drop trailers are on site.',
      bad: live.overNow > 0,
      body: (
        <Pipeline
          lanes={live.stages}
          limit={DETENTION.freeMin}
          fmt={dur}
          onPick={(lane, id) =>
            h.drill({ title: lane.label, sub: `${plural(lane.n, 'truck')} on site now, longest first.`, valueLabel: 'On site', rows: lane.trucks.map((t) => ({ ...t, text: dur(t.minutes) })), mark: id })
          }
        />
      ),
      legend: [
        ['Under 2 hours', 'rounded-full', { background: 'var(--ov-mark)' }],
        ['Past the 2 free hours', 'ov-bad rounded-full'],
        ['Drop trailer', 'rounded-full', { border: '2px solid var(--ov-mark)', background: 'var(--color-panel)' }],
      ],
      note: `Live, as of ${clockTime(m.now)}. Each dot is one truck, placed by how long it has been on site. Tap a dot or a step to see the trucks.`,
      table: { head: ['Trailer', 'Carrier', 'Step', { label: 'On site', right: true }], rows: live.stages.flatMap((st) => st.trucks.map((t) => [t.trailer, t.carrier, st.label, dur(t.minutes)])) },
    },
    {
      id: 'rt-health',
      section: 'realtime',
      span: 'xl:col-span-4',
      question: 'Can we trust these numbers?',
      insight:
        m.checkin.share == null && m.complete.share == null
          ? 'No records in these dates.'
          : below(m.checkin.share, CHECKIN_TARGET)
            ? `${plural(m.checkin.late, 'check-in was', 'check-ins were')} saved more than ${CHECKIN_ON_TIME_MIN} minutes late, so the live view missed those trucks for a while.`
            : below(m.complete.share, COMPLETE_TARGET)
              ? `Some finished visits are missing a step. "${m.complete.missingBy[0]?.label}" is missing most often.`
              : 'Check-ins are saved on time and records are complete.',
      bad: below(m.checkin.share, CHECKIN_TARGET) || below(m.complete.share, COMPLETE_TARGET),
      body: (
        <Health
          rows={[
            { label: 'Check-ins saved on time', value: m.checkin.share, target: CHECKIN_TARGET, days: m.checkin.days },
            { label: 'Records complete', value: m.complete.share, target: COMPLETE_TARGET, days: m.complete.days },
          ]}
        />
      ),
      note: `A check-in is on time when it is saved within ${CHECKIN_ON_TIME_MIN} minutes of the truck arriving. A complete record has the dock, loading start and finish, and the inspection. The small boxes are the last days, in %.`,
      table: {
        head: ['Day', { label: 'Check-ins on time', right: true }, { label: 'Records complete', right: true }],
        rows: m.checkin.days.map((d, i) => [d.label, d.text, m.complete.days[i]?.text ?? '—']),
      },
    },

    // ---------- Yard efficiency
    {
      id: 'yard-turn',
      section: 'yard',
      span: 'xl:col-span-7',
      question: 'Are trucks getting in and out faster?',
      figure: {
        value: dur(s.avgTurn),
        label: 'average time on site',
        bad: s.avgTurn != null && s.avgTurn > TURN_TARGET,
        pills: (
          <>
            <DeltaPill d={dp(s.avgTurn, ps?.avgTurn, dur, true)} before={before} />
            {target('Target 2h')}
          </>
        ),
      },
      insight:
        s.avgTurn == null
          ? 'No pickups left in these dates.'
          : overDays
            ? `${plural(overDays, 'day was', 'days were')} over the 2-hour target. ${m.yard.turnDays.length > 1 ? 'Tap a day to focus the page on it.' : ''}`
            : `Every day was within the 2-hour target.${m.yard.turnDays.length > 1 ? ' Tap a day to focus the page on it.' : ''}`,
      bad: overDays > 0,
      body: (
        <Line
          points={m.yard.turnDays}
          target={TURN_TARGET}
          targetLabel="2-hour target"
          fmt={dur}
          tick={(v) => (!v ? '0' : v % 60 === 0 ? `${v / 60}h` : dur(v))}
          steps={[15, 30, 60, 120]}
          ghost={h.compare ? m.prev?.turnDays : null}
          goodBelow
          onPick={m.yard.turnDays.length > 1 ? (p) => h.focusDay(p.key) : null}
        />
      ),
      legend: [
        ['These dates', 'rounded-full', { background: 'var(--ov-mark)' }],
        ...(h.compare && m.prev ? [[`The days before (${before})`, 'rounded-full', { background: 'var(--ov-ghost)' }]] : []),
        ['Within target', '', { background: 'var(--color-ok-soft)' }],
        ['Day over target', 'ov-bad rounded-full'],
      ],
      note: 'Each point is one day: the average time from arriving at the gate to leaving, for pickups that left.',
      table: { head: ['Day', { label: 'Average on site', right: true }, ...(m.prev ? [{ label: 'Days before', right: true }] : [])], rows: m.yard.turnDays.map((d, i) => [d.label, d.text, ...(m.prev ? [dur(m.prev.turnDays[i])] : [])]) },
    },
    {
      id: 'yard-steps',
      section: 'yard',
      span: 'xl:col-span-5',
      question: "Where does a visit's time go?",
      figure: bigStep && {
        value: bigStep.text,
        label: bigStep.label.toLowerCase(),
        bad: bigStep.flag,
        pills: target(`Target ${bigStep.target} min`),
      },
      insight: worstStep
        ? `"${worstStep.label}" is furthest over its target. ${m.yard.steps.filter((x) => x.flag).length > 1 ? `${m.yard.steps.filter((x) => x.flag).length} steps are over target.` : 'The other steps are within target.'}`
        : 'Every step of the visit is within its target.',
      bad: !!worstStep,
      body: (
        <VisitSteps
          steps={m.yard.steps}
          fmt={dur}
          onPick={(st) => h.drill({ title: st.label, sub: `The slowest pickups in this step. Target ${st.target} minutes.`, valueLabel: 'Time', rows: st.trucks.map((t) => ({ ...t, text: dur(t.value) })) })}
        />
      ),
      note: 'Average minutes a pickup spends in each step, in order from the gate in to the gate out. Red steps are over target. Tap a step to see the slowest trucks.',
      table: { head: ['Step', { label: 'Average', right: true }, { label: 'Target', right: true }], rows: m.yard.steps.map((st) => [st.label, st.text, `${st.target} min`]) },
    },
    {
      id: 'yard-hours',
      section: 'yard',
      span: 'xl:col-span-12',
      question: 'When do trucks arrive?',
      figure: {
        value: m.yard.perDay ? Math.round(m.yard.perDay) : '—',
        label: 'trucks a day',
        pills: <DeltaPill d={dp(m.yard.perDay != null ? Math.round(m.yard.perDay) : null, m.prev ? Math.round(m.prev.perDay) : null, (v) => String(Math.round(v)), false, true)} before={before} />,
      },
      insight: peakHours.length
        ? `Pickups peak at ${peakHours.map((x) => hourLabel(x.key)).join(' and ')}.${drops ? ` ${Math.round((night / drops) * 100)}% of drop trailers arrive outside dock hours.` : ''}`
        : 'No trucks in these dates.',
      bad: false,
      body: (
        <Columns
          rows={m.yard.byHour.map((x) => ({
            key: x.key,
            label: x.label,
            short: x.short,
            parts: [
              { value: x.pickups, color: 'var(--dive-gold)' },
              { value: x.drops, color: 'var(--dive-teal)' },
            ],
            text: String(x.total),
            tip: `${x.label}: ${x.pickups} pickups, ${x.drops} drop trailers`,
            trucks: x.trucks,
          }))}
          every={2}
          peaks={2}
          band={{ from: 5, to: 21, label: 'Dock hours, 5 AM to 9 PM' }}
          onPick={(r) => h.drill({ title: `Arrived ${r.label} to ${hourLabel((r.key + 1) % 24)}`, sub: `${plural(r.trucks.length, 'truck')} over these dates.`, valueLabel: 'On site', rows: r.trucks.map((t) => ({ ...t, text: dur(t.value) })) })}
        />
      ),
      legend: [
        ['Pickups', '', { background: 'var(--dive-gold)' }],
        ['Drop trailers', '', { background: 'var(--dive-teal)' }],
      ],
      note: 'Each column is one hour of the day, adding up every day in these dates. Tap a column to see the trucks.',
      table: { head: ['Hour', { label: 'Pickups', right: true }, { label: 'Drop trailers', right: true }], rows: m.yard.byHour.map((x) => [x.label, x.pickups, x.drops]) },
    },

    // ---------- Docks
    {
      id: 'dock-schedule',
      section: 'dock',
      span: 'xl:col-span-8',
      question: `What did each dock do${day ? ` on ${day.label}` : ''}?`,
      figure: {
        value: pct(m.dock.utilAll),
        label: 'dock utilization, all dates',
        bad: m.dock.utilAll > DOCK_BUSY_LIMIT,
        pills: target(`Limit ${pct(DOCK_BUSY_LIMIT)}`),
      },
      insight: !day
        ? 'No dock time in these dates.'
        : daySlow.length
          ? `${plural(daySlow.length, 'load')} on ${day.label} ran past ${DOCK_TARGET.max} minutes. Loads averaged ${dur(m.dock.atDockAll)} at the dock over all the dates.`
          : `Every load on ${day.label} finished within ${DOCK_TARGET.max} minutes.${dayBusy?.util != null ? ` Dock ${dayBusy.dock} was the busiest (${pct(dayBusy.util)}).` : ''}`,
      bad: daySlow.length > 0 || m.dock.utilAll > DOCK_BUSY_LIMIT,
      tools:
        sched.length > 1 ? (
          <div className="no-print flex shrink-0 items-center gap-1">
            <button type="button" aria-label="Day before" disabled={idx <= 0} onClick={() => h.setSchedIdx(idx - 1)} className={ui.btnSmall + ' size-10 px-0'}>
              <Icon name="chevronLeft" size={17} />
            </button>
            <button type="button" aria-label="Next day" disabled={idx >= sched.length - 1} onClick={() => h.setSchedIdx(idx + 1)} className={ui.btnSmall + ' size-10 px-0'}>
              <Icon name="chevron" size={17} />
            </button>
          </div>
        ) : null,
      body: day ? (
        <DockSchedule
          day={day}
          now={m.now}
          fmt={dur}
          pctFmt={pct}
          busyLimit={DOCK_BUSY_LIMIT}
          onPick={(d, id) => h.drill({ title: `Dock ${d.dock} · ${day.label}`, sub: `${plural(d.blocks.length, 'load')}, busy ${pct(d.util)} of the day.`, valueLabel: 'At the dock', rows: d.blocks.map((b) => ({ ...b, text: `${dur(b.value)}${b.running ? ' so far' : ''}` })), mark: id })}
        />
      ) : (
        <p className="m-0 py-6 text-center text-[14px] text-muted">No dock time in these dates.</p>
      ),
      legend: [
        [`Load within ${DOCK_TARGET.max} min`, '', { background: 'var(--ov-mark)' }],
        [`Load over ${DOCK_TARGET.max} min`, 'ov-bad'],
        ['Still at the dock', '', { background: 'var(--ov-mark)', opacity: 0.55 }],
      ],
      note: 'Each block is one load, from the dock assigned to the truck released. The figure on the right is how busy the dock was that day. Use the arrows to change the day; tap a dock or a load for the list.',
      table: {
        head: ['Dock', { label: 'Busy, all dates', right: true }, { label: 'Loads', right: true }, { label: 'Average at the dock', right: true }],
        rows: m.dock.docks.map((d) => [`Dock ${d.dock}`, pct(d.util), d.loads, dur(d.at)]),
      },
    },
    {
      id: 'dock-heat',
      section: 'dock',
      span: 'xl:col-span-4',
      question: 'When do we run out of docks?',
      figure: { value: m.dock.fullHours.length, label: m.dock.fullHours.length === 1 ? 'hour with every dock full' : 'hours with every dock full', bad: m.dock.fullHours.length > 0 },
      insight: m.dock.fullHours.length ? `Most often around ${hourLabel(peak.h)}. Trucks arriving then had to wait.` : 'There was always at least one dock free.',
      bad: m.dock.fullHours.length > 0,
      body: <Heat rows={m.dock.heat} cols={m.dock.cols} max={DOCKS.length} />,
      note: `Average number of docks with a truck in each hour${m.dock.byWeekday ? ', by weekday' : ''}. Hover a square for the number.`,
      table: {
        head: ['Hour', ...m.dock.cols.map((c) => ({ label: c.label, right: true }))],
        rows: m.dock.heat.map((r) => [r.label, ...r.cells.map((c) => (c.value == null ? '—' : c.value.toFixed(1)))]),
      },
    },

    // ---------- Cost
    {
      id: 'cost-reasons',
      section: 'cost',
      span: 'xl:col-span-7',
      question: 'What is causing our waiting charges?',
      figure: {
        value: usd(s.disputable),
        label: 'we can dispute',
        pills: s.disputeCount ? <Pill>{plural(s.disputeCount, 'truck')}, carrier's side</Pill> : null,
      },
      insight: ourTop
        ? `"${ourTop.label}" is our biggest cost: ${usd(ourTop.value)}, ${Math.round(ourTop.share * 100)}% of all charges. Tap a bar to see the trucks.`
        : m.cost.reasons.length
          ? "Every charge is on the carrier's side or has no reason yet."
          : 'No waiting charges in these dates.',
      bad: !!ourTop,
      body: (
        <Pareto
          rows={m.cost.reasons.map((r) => ({
            key: r.id,
            label: r.label.replace(" (carrier's side)", ''),
            value: r.value,
            text: usd(r.value),
            n: r.n,
            share: r.share,
            cum: r.cum,
            hatch: r.carrier,
            grey: r.none,
            flag: r === ourTop,
          }))}
          onPick={(r) => {
            const src = m.cost.reasons.find((x) => x.id === r.key)
            h.drill({ title: r.label, sub: `${usd(r.value)} on ${plural(r.n, 'truck')}${src.carrier ? ", carrier's side: these can be disputed." : '.'}`, valueLabel: 'Charge', rows: src.trucks.map((t) => ({ ...t, text: usd(t.value) })) })
          }}
        />
      ),
      legend: [
        ['Our biggest reason: fix it', 'ov-bad'],
        ['Our side', '', { background: 'var(--ov-mark)' }],
        ["Carrier's side: dispute it", '', { background: HATCH }],
        ['No reason given', '', { background: 'var(--color-line)' }],
      ],
      note: "Bars: each reason's share of all waiting charges, with the dollars on top. Line: the running share, biggest reason first.",
      table: { head: ['Reason', 'Side', { label: 'Trucks', right: true }, { label: 'Charges', right: true }, { label: 'Share', right: true }], rows: m.cost.reasons.map((r) => [r.label, r.carrier ? "Carrier's" : r.none ? '—' : 'Ours', r.n, usd(r.value), pct(r.share)]) },
    },
    {
      id: 'cost-carriers',
      section: 'cost',
      span: 'xl:col-span-5',
      question: 'Which carriers do we pay the most?',
      figure: {
        value: usd(s.chargePerTruck),
        label: 'charges per pickup',
        pills: <DeltaPill d={dp(s.chargePerTruck, ps?.chargePerTruck, usd, true)} before={before} />,
      },
      insight: topTwo.length > 1 ? `${topTwo[0].name} and ${topTwo[1].name} account for ${Math.round(topTwoShare * 100)}% of all charges. Tap a carrier to focus the page on it.` : topTwo.length ? `All charges are with ${topTwo[0].name}.` : 'No waiting charges in these dates.',
      bad: false,
      body: <Treemap items={m.cost.byCarrier} fmt={usd} total={s.charges} onPick={(t) => h.focus('carrier', t.name)} />,
      note: 'Each box is one carrier; its size is the waiting charges on its trucks.',
      table: { head: ['Carrier', { label: 'Charges', right: true }, { label: 'Trucks charged', right: true }], rows: m.cost.byCarrier.map((c) => [c.name, usd(c.value), c.n]) },
    },

    // ---------- Customers
    {
      id: 'cs-staged',
      section: 'customer',
      span: 'xl:col-span-7',
      question: "Which customers' orders are ready before the truck?",
      figure: {
        value: pct(s.staged),
        label: 'orders staged before the slot',
        bad: below(s.staged, STAGED_TARGET),
        pills: (
          <>
            <DeltaPill d={dp(s.staged, ps?.staged, pct, false)} before={before} />
            {target(`Target ${pct(STAGED_TARGET)}`)}
          </>
        ),
      },
      insight: lowCustomers.length ? `${lowCustomers.map((c) => c.label).slice(0, 3).join(', ')} ${lowCustomers.length === 1 ? 'is' : 'are'} under target. Tap a customer to focus the page on it.` : customers.length ? 'Every customer is at or above target.' : 'Not enough booked orders in these dates.',
      bad: lowCustomers.length > 0,
      body: <DotPlot rows={customers} target={STAGED_TARGET} targetLabel={`Target ${pct(STAGED_TARGET)}`} stem onPick={(r) => h.focus('customer', r.label)} pickLabel="Focus on this customer" empty="Not enough booked orders in these dates." />,
      note: "Each dot is one customer's share of orders at the dock before the truck's booked time. A bigger dot means more orders.",
      table: { head: ['Customer', { label: 'Staged in time', right: true }, 'Orders'], rows: customers.map((c) => [c.label, c.text, c.detail]) },
    },
    {
      id: 'cs-pass',
      section: 'customer',
      span: 'xl:col-span-5',
      question: 'Do loads pass inspection the first time?',
      figure: {
        value: pct(s.firstPass),
        label: 'passed first time',
        bad: below(s.firstPass, PASS_TARGET),
        pills: (
          <>
            <DeltaPill d={dp(s.firstPass, ps?.firstPass, pct, false)} before={before} />
            {target(`Target ${pct(PASS_TARGET)}`)}
          </>
        ),
      },
      insight: s.firstPass == null ? 'No loads inspected in these dates.' : s.rechecked ? `${plural(s.rechecked, 'load')} needed a re-check.${m.customer.fixes[0] ? ` The most common fix: ${m.customer.fixes[0].label.toLowerCase()}.` : ''}` : 'Every load passed the first time.',
      bad: below(s.firstPass, PASS_TARGET),
      body: m.customer.inspected ? (
        <div className="grid gap-5">
          <Segmented
            unit="loads"
            parts={[
              { label: 'Passed', value: Math.max(0, passed), color: 'var(--ov-mark)' },
              { label: 'Re-checked', value: s.rechecked ?? 0, flag: (s.rechecked ?? 0) > 0 },
            ]}
          />
          {m.customer.fixes.length > 0 && (
            <div className="grid gap-2">
              <span className="text-[12.5px] font-semibold text-muted">What the re-checked loads needed</span>
              <HBars rows={m.customer.fixes.slice(0, 5).map((f) => ({ key: f.label, label: f.label, value: f.n, text: String(f.n) }))} labelWidth={150} />
            </div>
          )}
        </div>
      ) : (
        <p className="m-0 py-6 text-center text-[14px] text-muted">No loads inspected in these dates.</p>
      ),
      note: 'Top: every inspected load in these dates. Below: what was fixed on the loads that needed a re-check.',
      table: { head: ['What was done', { label: 'Loads', right: true }], rows: m.customer.fixes.map((f) => [f.label, f.n]) },
    },

    // ---------- Carriers
    {
      id: 'cc-carriers',
      section: 'carrier',
      span: 'xl:col-span-6',
      question: 'Which carriers arrive on time?',
      figure: {
        value: pct(s.onTime),
        label: 'on-time arrivals',
        bad: below(s.onTime, ON_TIME_TARGET),
        pills: (
          <>
            <DeltaPill d={dp(s.onTime, ps?.onTime, pct, false)} before={before} />
            {target(`Target ${pct(ON_TIME_TARGET)}`)}
          </>
        ),
      },
      insight: lowCarriers.length ? `${lowCarriers.map((c) => c.label).slice(0, 3).join(', ')} ${lowCarriers.length === 1 ? 'is' : 'are'} under target. Tap a carrier to focus the page on it.` : carriers.length ? 'Every carrier is at or above target.' : 'Not enough booked trucks in these dates.',
      bad: lowCarriers.length > 0,
      body: <DotPlot rows={carriers.map((c) => ({ ...c, n: c.booked }))} target={ON_TIME_TARGET} targetLabel={`Target ${pct(ON_TIME_TARGET)}`} onPick={(r) => h.focus('carrier', r.label)} pickLabel="Focus on this carrier" empty="Not enough booked trucks in these dates." />,
      note: 'Each dot is one carrier: the share of its booked trucks that arrived within 15 minutes of the booked time. A bigger dot means more booked trucks. Green is at or above target.',
      table: { head: ['Carrier', { label: 'On time', right: true }, 'Booked trucks'], rows: carriers.map((c) => [c.label, c.text, c.detail]) },
    },
    {
      id: 'cc-bins',
      section: 'carrier',
      span: 'xl:col-span-6',
      question: 'How early or late do booked trucks arrive?',
      figure: {
        value: dur(m.carrier.avgLate),
        label: 'average lateness of late trucks',
        bad: m.carrier.late > 0,
        pills: m.carrier.late ? <Pill tone="bad">{plural(m.carrier.late, 'late truck')}</Pill> : null,
      },
      insight: m.carrier.booked ? `${onBin ? `${Math.round((onBin.value / m.carrier.booked) * 100)}% arrived within 15 minutes of their time.` : ''} ${m.carrier.late ? 'Tap a column to see who was late.' : 'No booked truck was late.'}` : 'No booked trucks in these dates.',
      bad: m.carrier.late > 0 && m.carrier.late / Math.max(1, m.carrier.booked) > 1 - ON_TIME_TARGET,
      body: (
        <Columns
          rows={m.carrier.bins.map((b) => ({ ...b, color: b.side === 'early' ? 'var(--ov-step-2)' : 'var(--ov-mark)' }))}
          peaks={1}
          onPick={(r) => h.drill({ title: `Arrived ${r.label.toLowerCase()}`, sub: `${plural(r.value, 'booked truck')}.`, valueLabel: 'Minutes from booked time', rows: r.trucks.map((t) => ({ ...t, text: t.value > 0 ? `${dur(t.value)} late` : t.value < 0 ? `${dur(-t.value)} early` : 'On time' })) })}
        />
      ),
      legend: [
        ['Early', '', { background: 'var(--ov-step-2)' }],
        ['On time (within 15 min)', '', { background: 'var(--ov-mark)' }],
        ['Late', 'ov-bad'],
      ],
      note: 'Each column counts booked trucks by how far from their booked time they arrived.',
      table: { head: ['Arrived', { label: 'Trucks', right: true }], rows: m.carrier.bins.map((b) => [b.label, b.value]) },
    },
  ]
}

// ---------------------------------------------------------------- Drill-down panel
// Slides in from the right with the trucks behind the mark that was tapped. Closes on Esc, Close, or a tap
// outside it.
function Drill({ drill, onClose }) {
  const ref = useRef(null)
  const open = !!drill
  useEffect(() => {
    if (!open) return
    const away = (ev) => ref.current && !ref.current.contains(ev.target) && !ev.target.closest?.('[role="button"]') && onClose()
    const esc = (ev) => ev.key === 'Escape' && onClose()
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    ref.current?.querySelector('button')?.focus({ preventScroll: true })
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [open, onClose])
  const rows = drill?.rows ?? []
  return (
    <aside
      ref={ref}
      role="dialog"
      aria-labelledby="ov-drill-t"
      aria-hidden={!open}
      inert={open ? undefined : ''}
      className={'no-print fixed top-[var(--header-h,114px)] right-0 bottom-0 z-40 grid w-[min(440px,100vw)] grid-rows-[auto_minmax(0,1fr)] border-l border-hair bg-panel shadow-overlay transition-transform duration-300 ease-out ' + (open ? 'translate-x-0' : 'translate-x-full')}
    >
      <div className="grid gap-1 border-b border-hair p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 id="ov-drill-t" className="font-display text-[19px] leading-snug font-bold">
            {drill?.title}
          </h2>
          <button type="button" onClick={onClose} className={ui.btnGhost} aria-label="Close the list">
            <Icon name="close" size={18} />
          </button>
        </div>
        <p className="m-0 text-[13.5px] text-muted">{drill?.sub}</p>
      </div>
      <div className="overflow-y-auto p-5 pt-3">
        {rows.length ? (
          <table className="w-full text-[13.5px]">
            <thead>
              <tr className="text-left text-[12px] text-muted">
                <th className="py-2 pr-2 font-semibold">Trailer</th>
                <th className="py-2 pr-2 font-semibold">Carrier</th>
                <th className="py-2 pr-2 font-semibold">Customer</th>
                <th className="py-2 text-right font-semibold">{drill?.valueLabel}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hair">
              {rows.slice(0, 60).map((r) => (
                <tr key={r.id} className={r.id === drill.mark ? 'bg-signal-tint' : ''}>
                  <td className="py-2 pr-2 font-semibold">{r.trailer}</td>
                  <td className="py-2 pr-2">{r.carrier}</td>
                  <td className="py-2 pr-2">{r.customer}</td>
                  <td className={'py-2 text-right font-semibold whitespace-nowrap ' + (r.flag ? 'ov-bad-text' : '')}>{r.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-[14px] text-muted">No trucks to list.</p>
        )}
        {rows.length > 60 && <p className="mt-3 text-[12.5px] text-muted">Showing the first 60 of {rows.length}.</p>}
      </div>
    </aside>
  )
}

// ---------------------------------------------------------------- Filters sidebar
function Filters({ open, setOpen, preset, setPreset, custom, setCustom, f, setF, options, range }) {
  const ref = useRef(null)
  const timer = useRef(null)
  // Closes on its own a few seconds after a change, unless the person keeps using it.
  const touch = (closeSoon) => {
    clearTimeout(timer.current)
    if (closeSoon) timer.current = setTimeout(() => setOpen(false), 3500)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!open) return
    const away = (ev) => {
      if (ref.current && !ref.current.contains(ev.target) && !ev.target.closest?.('[data-filters-tab]')) setOpen(false)
    }
    const esc = (ev) => ev.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [open, setOpen])
  const change = (fn) => {
    fn()
    touch(true)
  }
  const chip = (on) =>
    'min-h-10 cursor-pointer rounded-full border px-3 text-[13.5px] font-semibold transition-colors duration-150 ' + (on ? 'border-signal bg-signal text-signal-ink' : 'border-line bg-panel text-ink hover:border-signal-bright')
  const count = [f.carrier, f.customer, f.kind].filter(Boolean).length + (preset !== DEFAULT_PRESET ? 1 : 0)
  return (
    <>
      <button
        type="button"
        data-filters-tab
        aria-expanded={open}
        aria-controls="ov-filters"
        onClick={() => setOpen(!open)}
        className={'no-print fixed top-1/2 left-0 z-30 hidden -translate-y-1/2 md:flex cursor-pointer flex-col items-center gap-2 rounded-r-xl bg-chrome px-2 py-4 text-white shadow-raised transition-transform duration-200 ' + (open ? '-translate-x-full' : '')}
      >
        <Icon name="filters" size={18} />
        <span className="text-[13px] font-bold [writing-mode:vertical-rl]">Filters</span>
        {count > 0 && <span className="rounded-full bg-signal-bright px-1.5 text-[11px] font-bold text-chrome">{count}</span>}
      </button>
      <aside
        id="ov-filters"
        ref={ref}
        aria-label="Filters"
        aria-hidden={!open}
        // React 18 passes inert through only as a string; "" turns it on, undefined leaves it off.
        inert={open ? undefined : ''}
        onPointerMove={() => touch(false)}
        onKeyDown={() => touch(false)}
        className={'no-print fixed top-[var(--header-h,114px)] bottom-0 left-0 z-40 grid w-[300px] content-start gap-5 overflow-y-auto border-r border-hair bg-panel p-5 shadow-overlay transition-transform duration-300 ease-out ' + (open ? 'translate-x-0' : '-translate-x-full')}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[19px] font-bold">Filters</h2>
          <button type="button" onClick={() => setOpen(false)} className={ui.btnGhost} aria-label="Close filters">
            <Icon name="close" size={18} />
          </button>
        </div>
        <p className="-mt-3 text-[13px] text-muted">Showing {fmtRange(range)}. The panel closes on its own after a change.</p>
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-[13px] font-semibold text-muted">Dates</legend>
          <div className="flex flex-wrap gap-1.5">
            {[...PRESETS, { id: 'custom', label: 'Pick dates' }].map((p) => (
              <button key={p.id} type="button" aria-pressed={preset === p.id} onClick={() => change(() => setPreset(p.id))} className={chip(preset === p.id)}>
                {p.label}
              </button>
            ))}
          </div>
          {preset === 'custom' && (
            <div className="grid grid-cols-2 gap-2">
              {['from', 'to'].map((k) => (
                <label key={k} className="grid gap-1 text-[12.5px] font-semibold text-muted">
                  {k === 'from' ? 'From' : 'To'}
                  <input type="date" value={custom[k]} onChange={(e) => e.target.value && change(() => setCustom({ ...custom, [k]: e.target.value }))} className="min-h-10 rounded-lg border-[1.5px] border-line bg-field px-2 text-[14px] text-ink" />
                </label>
              ))}
            </div>
          )}
        </fieldset>
        {[
          ['carrier', 'Carrier', options.carrier],
          ['customer', 'Customer', options.customer],
        ].map(([k, label, list]) => (
          <label key={k} className="grid gap-1.5 text-[13px] font-semibold text-muted">
            {label}
            <select value={f[k]} onChange={(e) => change(() => setF({ ...f, [k]: e.target.value }))} className={'min-h-11 rounded-lg border-[1.5px] bg-field px-2.5 text-[14.5px] text-ink ' + (f[k] ? 'border-signal' : 'border-line')}>
              <option value="">All</option>
              {list.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        ))}
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-[13px] font-semibold text-muted">Fresh or frozen</legend>
          <div className="flex gap-1.5">
            {[
              ['', 'All'],
              ['Fresh', 'Fresh'],
              ['Frozen', 'Frozen'],
            ].map(([v, label]) => (
              <button key={label} type="button" aria-pressed={f.kind === v} onClick={() => change(() => setF({ ...f, kind: v }))} className={chip(f.kind === v)}>
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        {count > 0 && (
          <button
            type="button"
            onClick={() =>
              change(() => {
                setF({ carrier: '', customer: '', kind: '' })
                setPreset(DEFAULT_PRESET)
              })
            }
            className={ui.btnSmall + ' justify-self-start'}
          >
            <Icon name="undo" size={16} />
            Clear filters
          </button>
        )}
      </aside>
    </>
  )
}

// ---------------------------------------------------------------- The page
export default function OverviewDashboard({ entries, sampleCount, onLoadSample, onRemoveSample }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(t)
  }, [])
  const today = dayKey(new Date(now))
  const [preset, setPresetRaw] = useState(DEFAULT_PRESET)
  const [custom, setCustomRaw] = useState({ from: shiftDate(today, -6), to: today })
  const [focusDay, setFocusDay] = useState(null)
  const [f, setF] = useState({ carrier: '', customer: '', kind: '' })
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState('dash')
  const [mode, setMode] = useState(loadMode)
  const [tour, setTour] = useState(null) // { i, playing }
  const [tip, setTip] = useState(null)
  const [glow, setGlow] = useState(null)
  const [drill, setDrill] = useState(null)
  const [schedIdx, setSchedIdx] = useState(null)
  const tourBar = useRef(null)
  // Choosing dates in Filters ends a "focus on one day".
  const setPreset = (p) => {
    setFocusDay(null)
    setPresetRaw(p)
  }
  const setCustom = (c) => {
    setFocusDay(null)
    setCustomRaw(c)
  }

  useEffect(() => {
    try {
      localStorage.setItem(MODE_KEY, JSON.stringify(mode))
    } catch {
      // Only a convenience.
    }
  }, [mode])

  const baseRange = preset === 'custom' ? (custom.from <= custom.to ? custom : { from: custom.to, to: custom.from }) : PRESETS.find((p) => p.id === preset).range(today)
  const range = focusDay ? { from: focusDay, to: focusDay } : baseRange
  const options = useMemo(() => filterOptions(entries), [entries])
  // Rebuilt when the data, dates or filters change, and every 30 seconds for the live figures.
  const m = useMemo(() => buildDashboard(entries, range, f, now), [entries, range.from, range.to, f, now]) // eslint-disable-line react-hooks/exhaustive-deps
  // Charts grow in again when the dates or filters change (not on the 30-second refresh).
  const dataKey = `${range.from}|${range.to}|${f.carrier}|${f.customer}|${f.kind}|${entries.length}`
  useEffect(() => setSchedIdx(null), [dataKey])

  const focus = useCallback((key, value) => {
    setDrill(null)
    setF((x) => ({ ...x, [key]: value }))
  }, [])
  const focusOnDay = useCallback((key) => {
    setDrill(null)
    setFocusDay(key)
  }, [])
  const closeDrill = useCallback(() => setDrill(null), [])
  const charts = useMemo(
    () => chartsFor(m, { drill: setDrill, focus, focusDay: focusOnDay, schedIdx, setSchedIdx, compare: mode.compare }),
    [m, focus, focusOnDay, schedIdx, mode.compare],
  )
  const actions = useMemo(() => nextActions(m), [m])

  // Day/Night: a wipe across the page (View Transitions), or a plain switch where that isn't available.
  const toggleNight = () => {
    const go = () => flushSync(() => setMode((x) => ({ ...x, night: !x.night })))
    if (!document.startViewTransition || reduced()) return go()
    document.documentElement.classList.add('ov-wipe')
    const t = document.startViewTransition(go)
    t.finished.finally(() => document.documentElement.classList.remove('ov-wipe'))
  }

  // The tour: one chart at a time, scrolled into view and outlined, with its question and insight.
  const step = tour ? charts[tour.i] : null
  useEffect(() => {
    if (!step) return
    document.getElementById(`chart-${step.id}`)?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' })
  }, [step])
  useEffect(() => {
    if (!tour?.playing) return
    const t = setTimeout(() => setTour((x) => (x ? (x.i + 1 < charts.length ? { ...x, i: x.i + 1 } : null) : x)), TOUR_MS)
    return () => clearTimeout(t)
  }, [tour, charts.length])
  useEffect(() => {
    if (!tour) return
    // Any click outside the tour bar, or Esc, ends the tour.
    const stop = (ev) => !tourBar.current?.contains(ev.target) && setTour(null)
    const esc = (ev) => ev.key === 'Escape' && setTour(null)
    document.addEventListener('pointerdown', stop)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', stop)
      document.removeEventListener('keydown', esc)
    }
  }, [tour])
  const startTour = () => {
    setTab('dash')
    setOpen(false)
    setDrill(null)
    setTour({ i: 0, playing: true })
  }

  // One tooltip for every mark with data-tip (hover or keyboard focus).
  const showTip = (ev) => {
    const el = ev.target.closest?.('[data-tip]') ?? (ev.target.matches?.('[role="button"]') ? ev.target.querySelector?.('[data-tip]') : null)
    if (!el) return setTip(null)
    const r = el.getBoundingClientRect()
    const kb = ev.type === 'focus' || ev.type === 'focusin'
    setTip({ text: el.dataset.tip, x: kb ? r.left + r.width / 2 : ev.clientX, y: kb ? r.top : ev.clientY })
  }

  const showChart = (id) => {
    setTab('dash')
    setTimeout(() => {
      document.getElementById(`chart-${id}`)?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' })
      setGlow(id)
      setTimeout(() => setGlow(null), 2200)
    }, 60)
  }

  const who = [f.carrier, f.customer, f.kind && `${f.kind.toLowerCase()} loads`].filter(Boolean).join(', ') || 'all trucks'
  const noData = !m.trucks && !m.live.here
  const s = m.s
  const overLimit = s.over2h != null && Math.round(s.over2h * 100) > Math.round((1 - OUT_IN_2H_TARGET) * 100)
  const bigDay = m.cost.cumulative.reduce((b, c) => (c.day > (b?.day ?? 0) ? c : b), null)
  const chargeDelta = mode.compare && m.prev ? deltaOf(s.charges, m.prev.s.charges, usd, true) : null
  const chips = [
    f.carrier && ['carrier', `Carrier: ${f.carrier}`],
    f.customer && ['customer', `Customer: ${f.customer}`],
    f.kind && ['kind', `${f.kind} loads`],
    focusDay && ['day', `Day: ${fmtRange(range)}`],
  ].filter(Boolean)

  return (
    <div
      className={'ov-root min-h-[calc(100vh-var(--header-h,114px))] bg-page text-ink transition-colors duration-200 ' + (mode.night ? 'ov-night ' : '') + (mode.bw ? 'ov-bw' : '')}
      onMouseOver={showTip}
      onMouseLeave={() => setTip(null)}
      onFocus={showTip}
      onBlur={() => setTip(null)}
    >
      {/* Shared fills: black hatching for flagged marks in Black-and-White; blue hatching for "carrier's side". */}
      <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
        <defs>
          <pattern id="ov-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" style={{ fill: 'var(--color-panel)' }} />
            <rect width="2.5" height="6" style={{ fill: 'var(--color-ink)' }} />
          </pattern>
          <pattern id="ov-dispute" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="5" height="5" style={{ fill: 'var(--color-panel)' }} />
            <rect width="2.2" height="5" style={{ fill: 'var(--ov-mark)' }} />
          </pattern>
        </defs>
      </svg>

      <Filters open={open} setOpen={setOpen} preset={preset} setPreset={setPreset} custom={custom} setCustom={setCustom} f={f} setF={setF} options={options} range={baseRange} />
      <Drill drill={drill} onClose={closeDrill} />

      <div className="mx-auto grid max-w-[1500px] gap-7 px-4 py-7 sm:px-6 lg:px-10">
        {/* Title row */}
        <header className="grid gap-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="grid min-w-0 gap-1">
              <span className="text-[12.5px] font-semibold tracking-wide text-muted">Poultry plant · Overview</span>
              <h1 className="font-display text-[30px] leading-tight font-bold">Plant performance</h1>
              <p className="text-[14px] text-muted">
                {fmtRange(range)} · {who} · {plural(m.trucks, 'truck')} · updated {clockTime(m.now)}
              </p>
            </div>
            <div className="no-print flex flex-wrap items-center gap-2">
              <button type="button" onClick={startTour} className={ui.btnSmallPrimary} disabled={noData}>
                <Icon name="play" size={17} />
                Play tour
              </button>
              <button
                type="button"
                onClick={() => setMode((x) => ({ ...x, compare: !x.compare }))}
                aria-pressed={mode.compare}
                title={`Compare with ${fmtRange(m.prevRange)}`}
                className={ui.btnSmall + (mode.compare ? ' border-signal bg-signal-tint' : '')}
              >
                <Icon name="compare" size={17} />
                Compare with the days before
              </button>
              <button type="button" onClick={toggleNight} aria-pressed={mode.night} className={ui.btnSmall}>
                <Icon name={mode.night ? 'day' : 'night'} size={17} />
                {mode.night ? 'Day' : 'Night'}
              </button>
              <button type="button" onClick={() => setMode((x) => ({ ...x, bw: !x.bw }))} aria-pressed={mode.bw} className={ui.btnSmall + (mode.bw ? ' border-signal bg-signal-tint' : '')}>
                <Icon name="contrast" size={17} />
                Black &amp; white
              </button>
            </div>
          </div>
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <div role="tablist" aria-label="Overview views" className="flex gap-1 rounded-xl border border-hair bg-panel p-1 shadow-card">
              {[
                ['dash', 'Dashboard', 'chart'],
                ['next', 'What to do next', 'idea'],
              ].map(([id, label, icon]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => setTab(id)}
                  className={'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-4 font-display text-[15px] font-bold transition-colors duration-150 ' + (tab === id ? 'bg-signal text-signal-ink shadow-card' : 'text-muted hover:bg-signal-tint hover:text-ink')}
                >
                  <Icon name={icon} size={17} />
                  {label}
                  {id === 'next' && actions.length > 0 && <span className={'rounded-full px-1.5 text-[12px] ' + (tab === id ? 'bg-panel/25' : 'ov-badge bg-danger text-white')}>{actions.length}</span>}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[13.5px]">
              <button type="button" data-filters-tab onClick={() => setOpen(true)} className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-line bg-panel px-3 font-semibold hover:border-signal-bright">
                <Icon name="filters" size={15} />
                Filters · {fmtRange(baseRange)}
              </button>
              {chips.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => (key === 'day' ? setFocusDay(null) : setF((x) => ({ ...x, [key]: '' })))}
                  aria-label={`Clear ${label}`}
                  className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-signal bg-signal-tint px-3 font-semibold text-ink"
                >
                  Focused on {label.replace(/^(Carrier|Customer|Day): /, '')}
                  <Icon name="close" size={15} />
                </button>
              ))}
              {!chips.length && !noData && <span className="hidden text-[13px] text-muted lg:inline">Tap a carrier, customer or day to focus the page.</span>}
              {sampleCount > 0 ? (
                <button type="button" onClick={() => window.confirm('Remove the sample visits and sample bookings?') && onRemoveSample()} className={ui.btnGhost + ' text-[13.5px]'}>
                  Remove sample data
                </button>
              ) : (
                <button type="button" onClick={onLoadSample} className={ui.btnGhost + ' text-[13.5px]'}>
                  Load sample data
                </button>
              )}
            </div>
          </div>
        </header>

        {/* The one hero figure: waiting charges, with their running total. Shown only here. */}
        {!noData && tab === 'dash' && (
          <section aria-label="Waiting charges" className="ov-hero grid gap-6 rounded-[22px] p-6 sm:p-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center">
            <div className="grid content-start gap-3">
              <span className="text-[12.5px] font-semibold tracking-wide" style={{ color: 'var(--ov-hero-muted)' }}>
                Waiting charges · {fmtRange(range)}
              </span>
              <b className="text-[60px] leading-none font-bold tracking-tight sm:text-[64px]">{usd(s.charges)}</b>
              <span className="flex flex-wrap gap-2">
                {chargeDelta && (
                  <span className={'ov-hero-pill ' + (chargeDelta.good || chargeDelta.flat ? '' : 'ov-hero-pill-bad')} title={`Compared with ${fmtRange(m.prevRange)}`}>
                    {chargeDelta.flat ? chargeDelta.text : `${chargeDelta.text} vs before`}
                  </span>
                )}
                {s.charges > 0 && (
                  <span className="ov-hero-pill ov-hero-pill-bad">
                    <Icon name="warning" size={13} />
                    Target $0
                  </span>
                )}
                {s.perMonth != null && <span className="ov-hero-pill">About {usd(s.perMonth)} a month</span>}
              </span>
              <p className="m-0 max-w-[440px] text-[14.5px] leading-snug" style={{ color: 'var(--ov-hero-soft)' }}>
                Carriers can bill ${DETENTION.ratePerHour} for every hour a pickup stays past its {DETENTION.freeMin / 60} free hours.{' '}
                {s.over2h != null && (
                  <>
                    <b className={overLimit ? 'ov-hero-bad' : ''}>{pct(s.over2h)}</b> of pickups stayed longer (limit {pct(1 - OUT_IN_2H_TARGET)}).{' '}
                  </>
                )}
                {bigDay && bigDay.day > 0 && m.cost.cumulative.length > 1 && (
                  <>
                    {bigDay.label} added the most: {usd(bigDay.day)}.
                  </>
                )}
              </p>
            </div>
            <HeroLine points={m.cost.cumulative} fmt={usd} />
          </section>
        )}

        {noData ? (
          <p className="flex items-start gap-2 rounded-2xl border border-hair bg-panel p-6 text-muted shadow-card">
            <Icon name="info" size={18} className="mt-0.5" />
            No trucks in these dates. Pick other dates in Filters, or load the sample data to see the dashboard.
          </p>
        ) : tab === 'dash' ? (
          <>
            {/* Jump to a section */}
            <nav aria-label="Dashboard sections" className="no-print sticky top-[var(--header-h,114px)] z-20 -mx-2 -my-3 overflow-x-auto bg-page/90 px-2 py-2.5 backdrop-blur">
              <ul className="flex gap-2">
                {SECTIONS.map((sec, i) => {
                  const bad = charts.filter((c) => c.section === sec.id && c.bad).length
                  return (
                    <li key={sec.id} className="shrink-0">
                      <a href={`#ov-${sec.id}`} title={sec.title} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-hair bg-panel px-3.5 text-[13.5px] font-semibold shadow-card hover:border-signal-bright">
                        <i className="inline-block size-2 rounded-full" style={{ background: `var(--ov-sec-${i + 1})` }} aria-hidden="true" />
                        {sec.short}
                        {bad > 0 && (
                          <span className="ov-bad-text ov-badge rounded-full bg-danger-soft px-1.5 text-[11px] font-bold" aria-label={`${bad} flagged`}>
                            {bad}
                          </span>
                        )}
                      </a>
                    </li>
                  )
                })}
              </ul>
            </nav>

            {SECTIONS.map((sec, si) => (
              <section key={sec.id} id={`ov-${sec.id}`} aria-labelledby={`ov-${sec.id}-t`} className="grid scroll-mt-[calc(var(--header-h,114px)+64px)] gap-4 pt-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-xl" style={{ background: `var(--ov-sec-${si + 1})`, color: 'var(--ov-on-mark)' }} aria-hidden="true">
                    <Icon name={sec.icon} size={20} />
                  </span>
                  <div className="min-w-0">
                    <h2 id={`ov-${sec.id}-t`} className="font-display text-[22px] leading-tight font-bold">
                      {sec.title}
                    </h2>
                    <p className="text-[14px] text-muted">{sec.line}</p>
                  </div>
                </div>
                <div className="grid gap-5 xl:grid-cols-12">
                  {charts
                    .filter((c) => c.section === sec.id)
                    .map((c) => (
                      <div key={`${c.id}-${dataKey}`} className={'grid min-w-0 rounded-[18px] transition-shadow duration-300 ' + c.span + ' ' + (glow === c.id || step?.id === c.id ? 'ov-spot' : '')}>
                        <ChartCard id={c.id} question={c.question} figure={c.figure} insight={c.insight} bad={c.bad} legend={c.legend} note={c.note} table={c.table} tools={c.tools}>
                          {c.body}
                        </ChartCard>
                      </div>
                    ))}
                </div>
              </section>
            ))}
          </>
        ) : (
          <section aria-labelledby="ov-next-t" className="grid gap-4">
            <div>
              <h2 id="ov-next-t" className="font-display text-[22px] font-bold">
                What to do next
              </h2>
              <p className="text-[14px] text-muted">
                {actions.length
                  ? `${actions.length} actions for ${fmtRange(range)}, ${who}. The most costly or urgent is first. Each one is worked out from the dashboard's numbers.`
                  : 'Everything is within its target for these dates. Nothing needs action.'}
              </p>
            </div>
            <ol className="grid gap-3">
              {actions.map((a, i) => {
                const t = TONE[a.tone]
                return (
                  <li key={a.id} className="grid gap-3 rounded-2xl border border-hair bg-panel p-5 shadow-card sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center">
                    <span className="grid size-10 place-items-center rounded-full bg-signal-tint font-display text-[17px] font-bold text-ink">{i + 1}</span>
                    <div className="grid min-w-0 gap-1">
                      <span className="flex flex-wrap items-center gap-2 text-[12.5px] font-semibold text-muted">
                        <span className={'inline-flex items-center gap-1 ' + t.cls}>
                          <Icon name={t.icon} size={14} />
                          {t.label}
                        </span>
                        · {a.area}
                      </span>
                      <h3 className="font-display text-[18px] leading-snug font-bold">{a.title}</h3>
                      <p className="text-[14.5px] text-muted">{a.why}</p>
                    </div>
                    <button type="button" onClick={() => showChart(a.chart)} className={ui.btnSmall + ' justify-self-start'}>
                      Show the chart
                      <Icon name="arrowRight" size={16} />
                    </button>
                  </li>
                )
              })}
            </ol>
          </section>
        )}
      </div>

      {/* The tour bar */}
      {step && (
        <div ref={tourBar} role="region" aria-label="Tour" className="no-print fixed inset-x-0 bottom-4 z-50 mx-auto w-[min(760px,calc(100vw-2rem))] animate-pop overflow-hidden rounded-2xl border border-hair bg-panel shadow-overlay">
          <span key={`${tour.i}-${tour.playing}`} className={'block h-1 origin-left bg-signal ' + (tour.playing ? 'ov-tour-bar' : 'scale-x-0')} style={{ animationDuration: `${TOUR_MS}ms` }} aria-hidden="true" />
          <div className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="grid min-w-0 gap-0.5" aria-live="polite">
              <span className="text-[12.5px] font-semibold text-muted">
                {tour.i + 1} of {charts.length} · {SECTIONS.find((x) => x.id === step.section).title}
              </span>
              <b className="font-display text-[16px]">
                {step.question}
                {step.figure ? ` · ${step.figure.value} ${step.figure.label}` : ''}
              </b>
              <span className={'text-[14px] ' + (step.bad ? 'ov-bad-text' : 'text-muted')}>{step.insight}</span>
            </div>
            <div className="flex gap-1.5">
              <button type="button" aria-label="Back" disabled={tour.i === 0} onClick={() => setTour({ ...tour, i: tour.i - 1 })} className={ui.btnSmall + ' w-11 px-0'}>
                <Icon name="back" size={17} />
              </button>
              <button type="button" aria-label={tour.playing ? 'Pause' : 'Play'} onClick={() => setTour({ ...tour, playing: !tour.playing })} className={ui.btnSmall + ' w-11 px-0'}>
                <Icon name={tour.playing ? 'pause' : 'play'} size={17} />
              </button>
              <button type="button" aria-label="Next" onClick={() => setTour(tour.i + 1 < charts.length ? { ...tour, i: tour.i + 1 } : null)} className={ui.btnSmall + ' w-11 px-0'}>
                <Icon name="next" size={17} />
              </button>
              <button type="button" onClick={() => setTour(null)} className={ui.btnSmall}>
                Exit
              </button>
            </div>
          </div>
        </div>
      )}

      {tip && (
        <div role="tooltip" className="pointer-events-none fixed z-[60] max-w-[280px] -translate-x-1/2 -translate-y-[calc(100%+10px)] rounded-lg bg-chrome px-2.5 py-1.5 text-[12.5px] font-semibold text-white shadow-raised" style={{ left: tip.x, top: tip.y }}>
          {tip.text}
        </div>
      )}
    </div>
  )
}
