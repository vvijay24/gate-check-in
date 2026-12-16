import { cloneElement, useCallback, useEffect, useRef, useState } from 'react'
import { Icon } from '../icons'
import * as ui from '../ui'
import { DOCKS } from '../yard'
import { dayKey, shiftDate } from '../time'
import { bookingsFromEntries } from '../schedule'
import { withAppointments } from '../appointments'
import { AppointmentsSection } from './shipping/appointments'
import { dockKey, occupiedDocks } from './AssignDock'
import EntryDialog from './EntryDialog'
import { BookingPanel, LoadPanel } from './shipping/p8'
import { ShipHeader, SubTabs } from './shipping/parts'
import { OrdersTiles, ReportSection } from './shipping/sections'
import { NowSection, carrierOf } from './shipping/now'
import { alertsFor } from './shipping/alerts'
import { lineUp, planDocks } from './shipping/lineup'
import { ScheduleSection, scheduleSummary } from './shipping/schedule'
import { ShipHeadInfo, ShipTabs } from './shipping/ShipStrip'

// The Shipping tab, for the clerk at the desk. Three sections, as tabs on the navy strip (ShipStrip):
// Live board (the clerk's to-do list and free docks), Book appointment (the Week calendar to book, move
// and cancel, and the Day list) and Order history (view only). Docks & loads moved to Loading & Inspection
// (Dock views) and the Yard map to the Overview. Each section's title says the situation, with one status
// line. Partners (Carriers, Customers, Waiting charges) moved to the Overview; its components stay in
// shipping/sections.jsx.

const SECTIONS = [
  { id: 'now', group: 'Today', label: 'Live board', icon: 'now' },
  { id: 'appointments', group: 'Today', label: 'Book appointment', icon: 'calendarCheck' },
  { id: 'records', group: 'Past days', label: 'Order history', icon: 'history' },
]
const KEY = 'shipping-section'
// Sections from before this layout, so a remembered one still opens in the right place.
// Docks & loads moved to Loading & Inspection (Dock views) and the Yard map to the Overview.
const OLD = { live: 'now', docks: 'now', yard: 'now', partners: 'now', log: 'records', report: 'records', schedule: 'appointments' }

// Live board → Waiting for a dock: the clerk's Move up button. Off for now; see the line-up below.
const MOVE_UP = false

// Appointments' two views: the week to book, move and cancel (first), and one day's bookings as a list.
const APPT_VIEW_KEY = 'shipping-appt-view'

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
// `appointments`: pickups booked ahead (Appointments); today's join `schedule` here, on Shipping only.
export default function ShippingPage({ entries, schedule = [], appointments = [], onBook, onMoveAppt, onCancelAppt, onCancelBooking, onReschedule, onAssignDock, onDelayReason, onBol, onNotice, onEdit, onUpdateEntry, onCheckOut, onFillDocks, log }) {
  const [now, setNow] = useState(Date.now)
  const [section, setSection] = useState(() => {
    try {
      const saved = sessionStorage.getItem(KEY)
      return SECTIONS.some((s) => s.id === saved) ? saved : OLD[saved] ?? 'now'
    } catch {
      return 'now'
    }
  })
  const [recordTab, setRecordTab] = useState('log')
  // The entry open in the View entry pop-up.
  const [viewingId, setViewingId] = useState(null)
  // The load open in the Selected load panel (p8.jsx).
  const [loadId, setLoadId] = useState(null)
  const closeLoad = useCallback(() => setLoadId(null), [])
  // Goes up each time "+ New appointment" is tapped, so Book appointment opens its form ready to type.
  const [newAppt, setNewAppt] = useState(0)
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

  // Figures for the tabs and the titles: the open alerts (alerts.jsx), red when any is red.
  const alerts = alertsFor({ entries, schedule: day, now, plan, calls })
  const anyRed = alerts.some((x) => x.tone === 'red')
  const sched = scheduleSummary(day, null, now)
  const counts = {
    now: alerts.length ? { count: alerts.length, tone: anyRed ? 'danger' : 'warn', words: `${plural(alerts.length, 'open alert')}` } : {},
    appointments: sched.late ? { count: sched.late, tone: 'danger', words: `${plural(sched.late, 'truck')} late or not here` } : {},
  }

  const view = (id) => setViewingId(id)
  // "+ New appointment" in the strip: Book appointment on the Week calendar, with the Book a truck form.
  const newAppointment = () => {
    setMoving(null)
    setApptView('week')
    select('appointments')
    setNewAppt((n) => n + 1)
  }
  // Reschedule (Coming up today): Book appointment opens with the booking's load filled in.
  const [moving, setMoving] = useState(null)
  const reschedule = (b) => {
    setMoving(b)
    setApptView('week')
    select('appointments')
    setNewAppt((n) => n + 1)
  }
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
        <NowSection
          entries={entries}
          schedule={day}
          now={now}
          alerts={alerts}
          onCall={call}
          calls={calls}
          onBook={newAppointment}
          onReschedule={reschedule}
          onCancelBooking={onCancelBooking}
          onStage={markStaged}
          onView={view}
          onAssignDock={onAssignDock}
          onDelayReason={onDelayReason}
          onOpenSchedule={() => {
            setSchedDay(today)
            setApptView('day')
            select('appointments')
          }}
          plan={plan}
          onOpenLoad={setLoadId}
          openLoadId={loadId}
          onMoveUp={MOVE_UP ? moveUp : undefined}
          sampleLoaded={entries.some((e) => e.sample)}
          onFillDocks={onFillDocks}
        />
      </>
    ),
    appointments: (
      <>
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
          <AppointmentsSection appointments={appointments} todayBookings={day} entries={entries} now={now} onBook={onBook} onMove={onMoveAppt} onCancel={onCancelAppt} newSignal={newAppt} onNewDone={() => setNewAppt(0)} moving={moving} onReschedule={onReschedule} onStopMoving={() => setMoving(null)} />
        )}
      </>
    ),
    records: (
      <>
        <SubTabs label="Records views" tabs={RECORD_TABS} value={recordTab} onChange={setRecordTab} />
        {recordTab === 'log' ? (
          <>
            <OrdersTiles entries={entries} now={now} />
            {cloneElement(log, { bare: true, readOnly: true, onView: view })}
          </>
        ) : (
          <ReportSection entries={entries} now={now} head={false} />
        )}
      </>
    ),
  }[section]

  // The section's header (from the Shipping mockup): breadcrumb, a title that says the situation, one line
  // under it on the other sections, Live and the search, then the sections as underline tabs.
  const head = {
    appointments: {
      title: 'Book appointment',
      line:
        apptView === 'day'
          ? schedLine
          : (() => {
              // The week's totals are in the tiles below (for the week shown), so this line only gives tomorrow.
              const tomorrow = appointments.filter((a) => a.day === shiftDate(today, 1)).length
              return `Book pickups for the coming days, then move or cancel them here.${tomorrow ? ` ${plural(tomorrow, 'truck')} booked for tomorrow.` : ''}`
            })(),
    },
    records: { title: 'Order history', line: 'Every truck that came through the gate, and the daily report. View only: print or export what you need.' },
  }[section]
  const sectionLabel = SECTIONS.find((x) => x.id === section)?.label

  return (
    // Desk mode, one column up to 1820px wide: the Shipping tabs and "+ New appointment", the section's
    // title, then the section. The date, clock, clerk and sync badge sit in the app header (ShipHeadInfo).
    <div ref={top} className="mx-auto grid w-full max-w-[1820px] scroll-mt-[calc(var(--header-h,114px)+16px)] grid-cols-[minmax(0,1fr)] gap-5">
      <ShipHeadInfo />
      <ShipTabs tabs={SECTIONS.map((x) => ({ id: x.id, label: x.label, icon: x.icon, ...counts[x.id] }))} current={section} onTab={select} onNew={newAppointment} />
      {section === 'now' && entries.some((x) => x.id === loadId) && (
        <LoadPanel entry={entries.find((x) => x.id === loadId)} entries={entries} now={now} schedule={day} onClose={closeLoad} onAssignDock={onAssignDock} onDelayReason={onDelayReason} onBol={onBol} />
      )}
      {/* A booking whose truck hasn't arrived opens in the Selected load panel too ("bk:" + booking id, from Today's loads). */}
      {section === 'now' && String(loadId).startsWith('bk:') && day.some((a) => `bk:${a.id}` === loadId) && (
        <BookingPanel booking={day.find((a) => `bk:${a.id}` === loadId)} now={now} onClose={closeLoad} />
      )}
      <EntryDialog
        entry={entries.find((x) => x.id === viewingId) ?? null}
        entries={entries}
        onClose={() => setViewingId(null)}
        onSave={(id, changes) => {
          onUpdateEntry(id, changes)
          setViewingId(null)
        }}
      />
      <div className="grid min-w-0 content-start gap-5">
        {/* The Live board has no title block: the tabs and the Alerts panel's open count say it all. */}
        {section !== 'now' && <ShipHeader crumb={`Shipping / ${sectionLabel}`} title={head.title} line={head.line} />}
        <div key={section} className="grid min-w-0 animate-fade content-start gap-5">
          {body}
        </div>
        {/* The Shipping chat opens from the bottom of the page, so no floating bubble sits over the rows. */}
        <div className="no-print flex flex-wrap items-center justify-end gap-3 border-t border-hair pt-4">
          <span className="text-[14px] text-muted">Need the Gate or the Dock?</span>
          <button type="button" onClick={() => window.dispatchEvent(new Event('open-messages'))} className={ui.btnSmall}>
            <Icon name="messages" size={18} />
            Chat
          </button>
        </div>
      </div>
    </div>
  )
}
