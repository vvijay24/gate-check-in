import { cloneElement, useEffect, useRef, useState } from 'react'
import { Icon } from '../icons'
import { DOCKS } from '../yard'
import { dayKey, shiftDate } from '../time'
import { bookingsFromEntries } from '../schedule'
import { withAppointments } from '../appointments'
import { AppointmentsSection } from './shipping/appointments'
import { atDockNow } from '../handoff'
import { phaseOf } from './Dashboard'
import { dockKey, occupiedDocks } from './AssignDock'
import YardPlayer from './YardPlayer'
import EntryDialog from './EntryDialog'
import { Card, PageTitle, SubTabs } from './shipping/parts'
import { DocksSection, DropsSection, InspectionSection, LoadingSection, OrdersTiles, ReportSection } from './shipping/sections'
import { NowSection, carrierOf, needsYou } from './shipping/now'
import { lineUp, planDocks } from './shipping/lineup'
import { ScheduleSection, scheduleSummary } from './shipping/schedule'
import { LoadSheetsSection } from './shipping/loads'
import { FindOrder, OrderHistory } from './shipping/history'
import TodayBrief from './TodayBrief'

// The Shipping tab, for the clerk at the desk. Two groups in the bar: Today (Now; Appointments, right
// beside it: the Week calendar to book, move and cancel, and the Day list that was Today's schedule;
// Docks & loads; Yard map) and Past days (Records). Each section's title is its bar name, with one status line
// and a "Live" marker. Wide screens: a full-height navy rail on the left, pinned under the header.
// Narrow screens: a row of chips. Partners (Carriers, Customers, Waiting charges) moves to the Overview; its
// components stay in shipping/sections.jsx.

const SECTIONS = [
  { id: 'now', group: 'Today', label: 'Live board', icon: 'now' },
  { id: 'appointments', group: 'Today', label: 'Appointments', icon: 'calendarCheck' },
  { id: 'docks', group: 'Today', label: 'Docks & loads', icon: 'dock' },
  { id: 'yard', group: 'Today', label: 'Yard map', icon: 'yard' },
  { id: 'records', group: 'Past days', label: 'Records', icon: 'log' },
]
const KEY = 'shipping-section'
// Sections from before this layout, so a remembered one still opens in the right place.
const OLD = { live: 'now', docks: 'docks', partners: 'now', log: 'records', report: 'records', schedule: 'appointments' }

// Live board → Waiting for a dock: the clerk's Move up button. Off for now; see the line-up below.
const MOVE_UP = false

// Appointments' two views: the week to book, move and cancel (first), and one day's bookings as a list.
const APPT_VIEW_KEY = 'shipping-appt-view'

const DOCK_TABS = [
  { id: 'use', label: 'Dock use', icon: 'calendar', line: "The day's dock schedule and how busy each dock was. To see the docks right now, open the Live board." },
  { id: 'loading', label: 'Loading', icon: 'load', line: 'Who is loading now and how long it is taking. View only: the dock crew works on the Loading & Inspection tab.' },
  { id: 'inspection', label: 'Inspection', icon: 'inspect', line: "Loads waiting for inspection, failed loads being fixed, and passed loads waiting for the inspector's release. View only." },
  { id: 'loads', label: 'Load sheets', icon: 'orders', line: 'What went on each trailer, and the box temperature against its rule.' },
  { id: 'drops', label: 'Drop trailers', icon: 'drop', line: 'Trailers left without a driver: empty ones to load, and loaded ones waiting for a driver.' },
]
const RECORD_TABS = [
  { id: 'log', label: 'Entry log', icon: 'log' },
  { id: 'report', label: 'Daily report', icon: 'report' },
]

// Kept on this device for today only: { day, items: { [key]: ms } }. Used for orders marked staged (by
// order no.) and carriers called (by booking id).
function useDayStore(key) {
  const today = dayKey(new Date())
  const [store, setStore] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key))
      return saved?.day === today ? saved : { day: today, items: {} }
    } catch {
      return { day: today, items: {} }
    }
  })
  const items = store.day === today ? store.items : {}
  const update = (fn) =>
    setStore((s) => {
      const next = { day: today, items: fn(s.day === today ? { ...s.items } : {}) }
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        // Still applies for this session.
      }
      return next
    })
  return [items, update]
}

// Wide screens: a 220px navy rail fixed to the window's left edge, from under the header to the bottom
// (like Insights' rail), so it never scrolls and no empty page shows beside it. The five sections are
// spread evenly from top to bottom, the current one marked with a grey-blue bar on its left. App pads
// the page to clear it. Narrow screens: a row of chips.
function Sidebar({ section, onSelect, counts }) {
  return (
    <nav
      aria-label="Shipping sections"
      className="no-print min-w-0 lg:fixed lg:top-[var(--header-h,114px)] lg:bottom-0 lg:left-0 lg:z-[5] lg:w-[220px] lg:bg-chrome lg:px-3 lg:py-4 lg:[&_button:focus-visible]:outline-signal-bright"
    >
      <ul className="-mx-1 flex gap-2 overflow-x-auto px-1 pt-0.5 pb-2 lg:mx-0 lg:h-full lg:flex-col lg:justify-evenly lg:gap-1 lg:overflow-visible lg:p-0">
        {SECTIONS.map((s) => {
          const on = section === s.id
          const b = counts[s.id]
          return (
            <li key={s.id} className="shrink-0">
              <button
                type="button"
                aria-current={on ? 'page' : undefined}
                onClick={() => onSelect(s.id)}
                className={
                  'relative flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-full border px-3.5 text-left text-[14.5px] font-semibold whitespace-nowrap shadow-card transition-colors duration-150 ' +
                  'lg:min-h-12 lg:rounded-xl lg:border-0 lg:px-3 lg:text-[15px] lg:shadow-none ' +
                  'lg:before:absolute lg:before:top-2 lg:before:bottom-2 lg:before:-left-3 lg:before:w-[3px] lg:before:rounded-r ' +
                  (on
                    ? 'border-signal bg-signal text-signal-ink lg:bg-white/12 lg:text-white lg:before:bg-signal-bright'
                    : 'border-hair bg-panel text-ink hover:bg-signal-tint lg:bg-transparent lg:text-rail-text lg:hover:bg-white/6 lg:hover:text-white')
                }
              >
                <Icon name={s.icon} size={20} className={on ? '' : 'lg:opacity-80'} />
                {s.label}
                {b && (
                  <span
                    className={
                      'ml-auto inline-flex min-w-6 items-center justify-center rounded-full px-1.5 text-[12px] font-bold tabular-nums ' +
                      (b.bad ? 'bg-danger text-white' : b.warn ? 'bg-warn text-warn-ink' : on ? 'bg-panel/25 text-current lg:bg-signal-bright lg:text-chrome' : 'bg-signal-soft text-signal lg:bg-white/12 lg:text-rail-text')
                    }
                  >
                    <span aria-hidden={b.words ? true : undefined}>{b.n}</span>
                    {b.words && <span className="sr-only">{b.words}</span>}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`
const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
// "Thu Nov 12".
const dayName = (key) => {
  const d = new Date(`${key}T00:00`)
  return `${WEEKDAY[d.getDay()]} ${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}`
}

// The Day list for another day: ◀ Yesterday | Today | Tomorrow ▶, and a date box.
function DayPicker({ day, today, onChange }) {
  const seg = (on) =>
    'inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg px-3 text-[14px] font-semibold transition-colors duration-150 ' +
    (on ? 'bg-signal text-signal-ink shadow-card' : 'text-ink hover:bg-signal-tint')
  return (
    <div className="no-print flex flex-wrap items-center gap-3">
      <div role="group" aria-label="Day to show" className="flex gap-1 rounded-xl border border-hair bg-panel p-1 shadow-card">
        <button type="button" aria-label="Previous day" onClick={() => onChange(shiftDate(day, -1))} className={seg(false) + ' px-2.5'}>
          <Icon name="chevron" size={18} className="rotate-180" />
        </button>
        {[
          ['Yesterday', shiftDate(today, -1)],
          ['Today', today],
          ['Tomorrow', shiftDate(today, 1)],
        ].map(([label, key]) => (
          <button key={label} type="button" aria-pressed={day === key} onClick={() => onChange(key)} className={seg(day === key)}>
            {label}
          </button>
        ))}
        <button type="button" aria-label="Next day" onClick={() => onChange(shiftDate(day, 1))} className={seg(false) + ' px-2.5'}>
          <Icon name="chevron" size={18} />
        </button>
      </div>
      <label className="flex items-center gap-2 text-[14px] font-semibold text-muted">
        Date
        <input
          type="date"
          value={day}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          className="min-h-11 cursor-pointer rounded-[10px] border-[1.5px] border-line bg-panel px-2.5 text-[14px] font-semibold text-ink hover:border-signal-bright"
        />
      </label>
    </div>
  )
}

// `log` is the Entry log (built in App with its handlers). `schedule`: today's bookings (App builds it
// once, so the Gate sees the same list). `onDelayReason(id, reasonId)` saves why a truck stayed long;
// `onNotice(text | { text, undo })` shows a notice at the bottom of the screen. `onFillDocks` (SAMPLE)
// fills every dock and lines up trucks behind them, to show the line-up.
// `replayRequest` ({ day, key }, from the Overview): open the Yard map replaying that day.
// `appointments`: pickups booked ahead (Appointments); today's join `schedule` here, on Shipping only.
export default function ShippingPage({ entries, schedule = [], appointments = [], onBook, onMoveAppt, onCancelAppt, onAssignDock, onOrderReady, onDelayReason, onNotice, onEdit, onUpdateEntry, onCheckOut, onFillDocks, replayRequest, onReplayHandled, log }) {
  const [now, setNow] = useState(Date.now)
  const [section, setSection] = useState(() => {
    try {
      const saved = sessionStorage.getItem(KEY)
      return SECTIONS.some((s) => s.id === saved) ? saved : OLD[saved] ?? 'now'
    } catch {
      return 'now'
    }
  })
  const [dockTab, setDockTab] = useState('use')
  const [recordTab, setRecordTab] = useState('log')
  // The entry open in the View entry pop-up, and the order open in the order history pop-up.
  const [viewingId, setViewingId] = useState(null)
  const [historyId, setHistoryId] = useState(null)
  // The day the Day list shows (today unless the clerk picks another).
  const [schedDay, setSchedDay] = useState(() => dayKey(new Date()))
  // Appointments: 'week' (calendar) or 'day' (list), remembered for the session.
  const [apptView, setApptViewState] = useState(() => {
    try {
      return sessionStorage.getItem(APPT_VIEW_KEY) === 'day' ? 'day' : 'week'
    } catch {
      return 'week'
    }
  })
  const setApptView = (v) => {
    setApptViewState(v)
    try {
      sessionStorage.setItem(APPT_VIEW_KEY, v)
    } catch {
      // Only a convenience.
    }
  }
  const [staged, setStaged] = useDayStore('shipping-staged')
  const [calls, setCalls] = useDayStore('shipping-calls')
  // The clerk's order for the line-up (entry ids), for today.
  const [lineStore, setLineStore] = useDayStore('dock-lineup')
  const top = useRef(null)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(t)
  }, [])

  const select = (id) => {
    setSection(id)
    try {
      sessionStorage.setItem(KEY, id)
    } catch {
      // Remembering the section is only a convenience.
    }
    const el = top.current
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // Today's list: the schedule plus today's appointments. Orders marked staged here count on top of the
  // schedule's own.
  const todayKey = dayKey(new Date(now))
  const day = withAppointments(schedule, appointments, entries, todayKey).map((a) => (staged[a.orderNo] ? { ...a, staged: true } : a))
  const markStaged = (a) => {
    setStaged((items) => ({ ...items, [a.orderNo]: Date.now() }))
    onNotice?.({
      text: `${a.orderNo} marked staged for ${carrierOf(a)}`,
      undo: () => {
        setStaged((items) => {
          delete items[a.orderNo]
          return items
        })
        onNotice?.('Undone')
      },
    })
  }
  const call = (id) => setCalls((items) => ({ ...items, [id]: Date.now() }))

  // The line-up for the docks and when each busy dock should be free (shipping/lineup.jsx).
  // Move up is switched off for now (it confused people): the line always keeps the usual order, and any
  // order saved earlier is ignored. Set MOVE_UP to true to bring the button and the saved order back.
  const line = lineUp(entries, MOVE_UP ? lineStore.order : [])
  const plan = planDocks(entries, line, now)
  const moveUp = (id) => {
    const ids = line.map((e) => e.id)
    const i = ids.indexOf(id)
    if (i < 1) return
    ;[ids[i - 1], ids[i]] = [ids[i], ids[i - 1]]
    const e = line[i]
    setLineStore((items) => ({ ...items, order: ids }))
    onNotice?.({
      text: `Trailer ${e.trailerNumber} moved up to number ${i}`,
      undo: () => {
        setLineStore((items) => ({ ...items, order: line.map((x) => x.id) }))
        onNotice?.('Undone')
      },
    })
  }
  // When a busy dock frees up and a truck is waiting, say who's next.
  const openKey = DOCKS.filter((d) => !occupiedDocks(entries).has(dockKey(d))).join(',')
  const lastOpen = useRef(openKey)
  const firstUp = plan.rows.find((r) => r.inMin === 0)
  useEffect(() => {
    const before = new Set(lastOpen.current.split(','))
    lastOpen.current = openKey
    const freed = openKey.split(',').filter((d) => d && !before.has(d))
    if (freed.length && firstUp) onNotice?.(`Dock ${firstUp.dock} is free. Trailer ${firstUp.e.trailerNumber} is next.`)
    // Only when the set of open docks changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openKey])

  // Figures for the sidebar and the titles.
  const rows = needsYou({ entries, schedule: day, now, calls })
  const todo = rows.filter((r) => !r.info)
  const anyLate = todo.some((r) => r.kind === 'late')
  const sched = scheduleSummary(day, null, now)
  const busy = occupiedDocks(entries)
  const free = DOCKS.filter((d) => !busy.has(dockKey(d))).length
  const atDock = entries.filter(atDockNow)
  const loading = atDock.filter((e) => ['trailer', 'trailerFail', 'ready', 'loading'].includes(phaseOf(e))).length
  const toInspect = atDock.filter((e) => ['inspect', 'failed'].includes(phaseOf(e))).length
  const counts = {
    now: todo.length ? { n: todo.length, bad: anyLate, warn: !anyLate, words: `${plural(todo.length, 'thing')} ${todo.length === 1 ? 'needs' : 'need'} action` } : null,
    appointments: sched.late ? { n: sched.late, bad: true, words: `${plural(sched.late, 'truck')} late or not here` } : null,
    // Only while a dock is free; with every dock busy the badge goes rather than reading "0 free".
    docks: free ? { n: `${free} free`, words: `${free} of ${DOCKS.length} docks free` } : null,
  }

  const view = (id) => setViewingId(id)
  // The day the Yard map replays: { day, key }. Records ("Replay this day") and the Overview ask for it.
  const [replay, setReplay] = useState(null)
  const replayDay = (day) => {
    setReplay({ day, key: Date.now() })
    select('yard')
  }
  useEffect(() => {
    if (!replayRequest?.day) return
    replayDay(replayRequest.day)
    onReplayHandled?.()
    // Only when the Overview asks again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replayRequest?.key])
  // Records → Assign dock: go to Now and pick the dock on the dock wall. Ends once the truck has a dock.
  const [pickingId, setPickingId] = useState(null)
  const picking = entries.find((e) => e.id === pickingId && !e.dockDoor && !e.timeOut) ?? null
  const pickDock = (id) => {
    setPickingId(id)
    select('now')
    setTimeout(() => document.getElementById('dock-wall-title')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
  }
  // "Find an order" sits in the title row of every section.
  const find = <FindOrder entries={entries} onOpen={setHistoryId} />
  const today = dayKey(new Date(now))
  const isToday = schedDay === today
  // A day ahead shows its appointments; a past day the trucks that arrived with a booked time.
  const shownDay = isToday ? day : schedDay > today ? withAppointments([], appointments, entries, schedDay) : bookingsFromEntries(entries, schedDay)
  const byId = Object.fromEntries(entries.map((e) => [e.id, e]))
  const schedLine = isToday
    ? sched.line
    : schedDay > today
      ? shownDay.length
        ? `${plural(shownDay.length, 'truck')} booked for ${dayName(schedDay)}. To book, move or cancel, open the Week calendar.`
        : `No bookings for ${dayName(schedDay)} yet. To book a truck, open the Week calendar.`
      : scheduleSummary(shownDay, byId, now, dayName(schedDay)).line
  const body = {
    now: (
      <>
        <PageTitle
          title="Live board"
          now={now}
          line={todo.length ? `${plural(todo.length, 'thing')} ${todo.length === 1 ? 'needs' : 'need'} action. The most urgent is first.` : 'No action required right now.'}
        >
          {find}
        </PageTitle>
        <NowSection
          entries={entries}
          schedule={day}
          now={now}
          rows={rows}
          calls={calls}
          onCall={call}
          onStage={markStaged}
          onView={view}
          onAssignDock={onAssignDock}
          onOrderReady={onOrderReady}
          onDelayReason={onDelayReason}
          onOpenSchedule={() => {
            setSchedDay(today)
            setApptView('day')
            select('appointments')
          }}
          plan={plan}
          picking={picking}
          onCancelPick={() => setPickingId(null)}
          onMoveUp={MOVE_UP ? moveUp : undefined}
          sampleLoaded={entries.some((e) => e.sample)}
          onFillDocks={onFillDocks}
        />
      </>
    ),
    docks: (
      <>
        <PageTitle
          title="Docks & loads"
          now={now}
          line={`${DOCKS.length - free} of ${DOCKS.length} docks busy. ${plural(loading, 'truck')} loading, ${toInspect} waiting for inspection. ${DOCK_TABS.find((t) => t.id === dockTab).line}`}
        >
          {find}
        </PageTitle>
        <SubTabs label="Docks & loads views" tabs={DOCK_TABS} value={dockTab} onChange={setDockTab} />
        {dockTab === 'use' && <DocksSection entries={entries} now={now} head={false} />}
        {dockTab === 'loading' && <LoadingSection entries={entries} now={now} head={false} />}
        {dockTab === 'inspection' && <InspectionSection entries={entries} now={now} head={false} />}
        {dockTab === 'loads' && <LoadSheetsSection entries={entries} now={now} />}
        {dockTab === 'drops' && <DropsSection entries={entries} now={now} onView={view} head={false} />}
      </>
    ),
    yard: (
      <>
        <PageTitle
          title="Yard map"
          now={now}
          line="Every truck and trailer on site in 3D. Pause it, or replay any of the last 30 days. Tap a truck for its card."
        >
          {find}
        </PageTitle>
        <Card icon="yard" title="Union Springs yard" sub="Docks, the yard lane and the gate">
          <div className="p-4 sm:p-5">
            <YardPlayer entries={entries} onEdit={onEdit} onCheckOut={onCheckOut} replay={replay} />
          </div>
        </Card>
      </>
    ),
    appointments: (
      <>
        <PageTitle
          title="Appointments"
          now={now}
          line={
            apptView === 'day'
              ? schedLine
              : (() => {
                  const ahead = appointments.filter((a) => a.day > today && a.day <= shiftDate(today, 7)).length
                  const tomorrow = appointments.filter((a) => a.day === shiftDate(today, 1)).length
                  return `Book pickups for the coming days, then move or cancel them here. ${plural(ahead, 'truck')} booked for the next 7 days${tomorrow ? `, ${tomorrow} of them tomorrow` : ''}.`
                })()
          }
        >
          {find}
        </PageTitle>
        <SubTabs
          label="Appointments views"
          tabs={[
            { id: 'week', label: 'Week calendar', icon: 'calendar' },
            // The badge is today's late trucks, so it shows only while the list is on today.
            { id: 'day', label: isToday ? "Today's list" : `List for ${dayName(schedDay)}`, icon: 'orders', badge: (isToday && sched.late) || undefined, warn: !!sched.late },
          ]}
          value={apptView}
          onChange={setApptView}
        />
        {apptView === 'day' ? (
          <>
            <DayPicker day={schedDay} today={today} onChange={setSchedDay} />
            <ScheduleSection key={schedDay} schedule={shownDay} entries={entries} now={now} onStage={markStaged} onView={view} isToday={isToday} />
          </>
        ) : (
          <AppointmentsSection appointments={appointments} todayBookings={day} entries={entries} now={now} onBook={onBook} onMove={onMoveAppt} onCancel={onCancelAppt} />
        )}
      </>
    ),
    records: (
      <>
        <PageTitle title="Records" now={now} line="Every truck that came through the gate, and the daily report.">
          {find}
        </PageTitle>
        <SubTabs label="Records views" tabs={RECORD_TABS} value={recordTab} onChange={setRecordTab} />
        {recordTab === 'log' ? (
          <>
            <OrdersTiles entries={entries} now={now} />
            {cloneElement(log, { bare: true, onPickDock: pickDock, onReplayDay: replayDay })}
          </>
        ) : (
          <ReportSection entries={entries} now={now} head={false} />
        )}
      </>
    ),
  }[section]

  return (
    // One column, up to 1600px wide and centred in the space beside the rail: Today in brief, then the page.
    // The rail is fixed to the window's edge on wide screens (out of the flow); on narrow screens it is the
    // row of chips between the brief and the page.
    <div ref={top} className="mx-auto grid w-full max-w-[1600px] scroll-mt-[calc(var(--header-h,114px)+16px)] grid-cols-[minmax(0,1fr)] gap-5">
      <EntryDialog
        entry={entries.find((x) => x.id === viewingId) ?? null}
        entries={entries}
        onClose={() => setViewingId(null)}
        onSave={(id, changes) => {
          onUpdateEntry(id, changes)
          setViewingId(null)
        }}
      />
      <OrderHistory entry={entries.find((x) => x.id === historyId) ?? null} onClose={() => setHistoryId(null)} />
      {/* Today in brief gets the Live board's booking list (with orders marked staged here) and its count of
          things that need action, so the two say the same. */}
      <div className="min-w-0">
        <TodayBrief key="brief-shipping" role="shipping" entries={entries} schedule={day} needs={todo.length} />
      </div>
      <Sidebar section={section} onSelect={select} counts={counts} />
      <div key={section} className="grid min-w-0 animate-fade content-start gap-5">
        {body}
      </div>
    </div>
  )
}
