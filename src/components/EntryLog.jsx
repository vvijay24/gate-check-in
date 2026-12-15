import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import * as ui from '../ui'
import { LOG_COLUMNS, exportToExcel } from '../logColumns'
import AssignDock, { occupiedDocks } from './AssignDock'
import { LATE_GRACE_MIN, arrivalMs, clock12, clockTime, dayKey, departureMs, duration, minutesLate, shiftDate } from '../time'
import { DETENTION_ICON, DETENTION_TAG, detentionState } from '../detention'
import { Icon } from '../icons'
import CardHead from './CardHead'
import { awaitingRelease, inYard, isReleased } from '../handoff'
import { isDrop } from '../metrics'
import { checkedInAt } from '../stages'
import { STAGE_TARGETS } from '../turnaround/targets'
import { detentionFee } from '../shippingData'

const ORDER_WAIT_MAX = STAGE_TARGETS.find((s) => s.key === 'orderWait').max
// Check-in to "Order ready", ms.
const orderWait = (e) => e.orderReadyAt - checkedInAt(e)

// Today = checked in today, plus anything still on site from earlier (the default view).
// On site = not checked out yet, including trucks already at a dock.
const TABS = [
  { id: 'today', label: 'Today' },
  { id: 'all', label: 'All' },
  { id: 'onsite', label: 'On site' },
  { id: 'departed', label: 'Departed' },
]

const MAX_ROWS = 7
// "Show more" adds this many rows at a time, so a 3-month list never draws thousands of rows at once.
const MORE_ROWS = 50

const Dash = () => <span className="text-muted">—</span>

// After a passed inspection: Awaiting release (the inspector's turn), then Released to gate (the Gate's
// turn). Same wording as Outbound Shipments.
const STATUSES = ['Waiting for order', 'Ready for a dock', 'At dock', 'Awaiting release', 'Released to gate', 'Released to yard', 'Departed']
const statusOf = (e) =>
  e.timeOut
    ? 'Departed'
    : inYard(e)
      ? 'Released to yard'
      : isReleased(e)
        ? 'Released to gate'
        : awaitingRelease(e)
          ? 'Awaiting release'
          : e.dockDoor
            ? 'At dock'
            : e.orderReadyAt
              ? 'Ready for a dock'
              : 'Waiting for order'
const HOUR = 3600000
const onSiteMs = (e, now) => (e.timeOut ? departureMs(e) : now) - arrivalMs(e)
const isLate = (e) => (minutesLate(e) ?? 0) > LATE_GRACE_MIN
const hourOf = (e) => (e.timeIn ? Number(e.timeIn.slice(0, 2)) : null)
const hourLabel = (h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`
const sortedUnique = (values) => [...new Set(values.filter(Boolean))].sort()

// "Today", "Yesterday" or "Oct 26" (with the year when it isn't this year). The export keeps full dates.
function friendlyDate(key) {
  if (!key) return ''
  const now = new Date()
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (key === dayKey(now)) return 'Today'
  if (key === dayKey(yesterday)) return 'Yesterday'
  const d = new Date(`${key}T00:00`)
  return d.toLocaleDateString([], { month: 'short', day: 'numeric', ...(d.getFullYear() !== now.getFullYear() && { year: 'numeric' }) })
}

// "Day" filter: any date from the calendar, or a day back / forward with the arrows. `value` '' = every day.
const arrowCls =
  'grid size-11 shrink-0 cursor-pointer place-items-center rounded-[10px] border-[1.5px] border-line bg-panel text-ink transition-colors duration-150 hover:border-signal-bright disabled:cursor-not-allowed disabled:opacity-40'
// `shown`: the day to display when no day is picked (Today shows today's date rather than an empty box).
function DayFilter({ value, shown, today, onChange }) {
  const step = (n) => onChange(shiftDate(value || today, n))
  return (
    <div className="grid gap-1 text-[13px] font-semibold text-muted">
      <label htmlFor="log-day">Day</label>
      <div className="flex items-center gap-1">
        <button type="button" onClick={() => step(-1)} className={arrowCls} aria-label={value ? 'The day before' : 'Yesterday'}>
          <Icon name="chevron" size={18} className="rotate-180" />
        </button>
        <input
          id="log-day"
          type="date"
          max={today}
          value={value || shown || ''}
          onChange={(ev) => onChange(ev.target.value)}
          className={
            'min-h-11 w-[170px] cursor-pointer rounded-[10px] border-[1.5px] bg-panel px-2 text-[14px] font-semibold text-ink transition-colors ' +
            (value ? 'border-signal' : 'border-line hover:border-signal-bright')
          }
        />
        <button type="button" onClick={() => step(1)} disabled={!value || value >= today} className={arrowCls} aria-label="The day after">
          <Icon name="chevron" size={18} />
        </button>
      </div>
    </div>
  )
}

// The six columns on screen. `options` lists the header dropdown's choices for the rows in the tab;
// `match` says whether an entry fits the chosen value. Every field still goes into the Excel export.
const COLUMNS = [
  {
    id: 'order',
    label: 'Order no.',
    minWidth: 150,
    // Searched, not filtered: the drop-downs above the table cover the other columns.
    noFilter: true,
    options: () => [
      { value: 'with', label: 'With order no' },
      { value: 'none', label: 'No order no' },
    ],
    match: (e, v) => (v === 'with' ? !!e.pickupNumber : !e.pickupNumber),
  },
  {
    id: 'customer',
    label: 'Customer',
    options: (rows) => sortedUnique(rows.map((e) => e.customerPickupFor)).map((c) => ({ value: c, label: c })),
    match: (e, v) => e.customerPickupFor === v,
  },
  {
    id: 'date',
    label: 'Date in',
    minWidth: 110,
    options: (rows) => sortedUnique(rows.map((e) => e.dateIn)).reverse().map((d) => ({ value: d, label: friendlyDate(d) })),
    match: (e, v) => e.dateIn === v,
  },
  // From the old Outbound shipments table: the appointment against the arrival, and time on site.
  {
    id: 'appt',
    label: 'Booked / arrived',
    // On time / late, then the hour it arrived (what the Time In column used to filter by).
    options: (rows) => [
      { value: 'ontime', label: 'On time' },
      { value: 'late', label: 'Late' },
      { value: 'none', label: 'No appointment' },
      ...[...new Set(rows.map(hourOf).filter((h) => h !== null))]
        .sort((a, b) => a - b)
        .map((h) => ({ value: `h${h}`, label: `Arrived ${hourLabel(h)}–${hourLabel((h + 1) % 24)}` })),
    ],
    match: (e, v) =>
      v.startsWith('h') ? hourOf(e) === Number(v.slice(1)) : v === 'none' ? !e.appointmentTime : !!e.appointmentTime && isLate(e) === (v === 'late'),
  },
  {
    id: 'onsite',
    label: 'Time on site',
    options: () => [
      { value: '0-1', label: 'Under 1 h' },
      { value: '1-2', label: '1–2 h' },
      { value: '2-4', label: '2–4 h' },
      { value: '4-', label: 'Over 4 h' },
    ],
    match: (e, v, now) => {
      const [from, to] = v.split('-').map((h) => (h === '' ? Infinity : Number(h) * HOUR))
      const ms = onSiteMs(e, now)
      return ms >= from && ms < to
    },
  },
  {
    id: 'status',
    label: 'Status',
    options: () => STATUSES.map((s) => ({ value: s, label: s })),
    match: (e, v) => statusOf(e) === v,
  },
]

// One pill shape for every status (thin border, soft tint, icon + words); the tone carries the meaning.
// The dock number is in the Dock column, so the status doesn't repeat it.
const STATUS_LOOK = {
  'Waiting for order': ['waiting', 'border-warn-edge/40 bg-warn text-warn-ink'],
  'Ready for a dock': ['dock', 'border-signal/20 bg-signal-tint text-signal'],
  'At dock': ['load', 'border-line bg-field text-ink'],
  'Awaiting release': ['inspected', 'border-ok/30 bg-ok-soft text-ok'],
  'Released to gate': ['gate', 'border-delivery/30 bg-delivery-soft text-delivery'],
  'Released to yard': ['yard', 'border-drop/30 bg-drop-soft text-drop'],
  Departed: ['checkOut', 'border-line bg-panel text-muted'],
}
function StatusTag({ e }) {
  const s = statusOf(e)
  const [icon, look] = STATUS_LOOK[s]
  return (
    <span className={'inline-flex items-center gap-1 rounded-md border px-1.5 text-[12.5px] leading-[22px] font-semibold whitespace-nowrap ' + look}>
      <Icon name={icon} size={14} />
      {s}
    </span>
  )
}

// Booked against arrived as one difference: "2m early", "on time" (within the grace), "18m late".
function arrivalGap(e) {
  const m = minutesLate(e)
  if (m == null) return null
  if (m < 0) return { text: `${duration(-m * 60000)} early`, late: false }
  if (m <= LATE_GRACE_MIN) return { text: 'on time', late: false }
  return { text: `${duration(m * 60000)} late`, late: true }
}
const money = (n) => `$${Math.round(n).toLocaleString()}`

// Prints only the Entry Log: index.css hides everything else while body has data-print="entry-log".
function printEntryLog() {
  document.body.dataset.print = 'entry-log'
  const done = () => {
    delete document.body.dataset.print
    window.removeEventListener('afterprint', done)
  }
  window.addEventListener('afterprint', done)
  window.print()
}

// `initialFilters` (e.g. { status: 'Waiting for order' }): header filters already set when it opens.
// `bare`: no title strip (Shipping's Records tab already names it); the tabs sit beside the search.
// `onPickDock(id)`: when given (Shipping's Records), Assign dock opens Now to pick the dock on the dock wall.
// `readOnly` (Shipping's Records): no work buttons and no More menu; each row has View (`onView(id)`), and
// the table can still be printed and exported.
export default function EntryLog({ entries, onEdit, onCheckOut, onDelete, onAssignDock, onOrderReady, onPickDock, onView, readOnly = false, initialFilters, bare = false }) {
  const [tab, setTab] = useState('today')
  const [search, setSearch] = useState('')
  // Header dropdown choices by column id; '' = All.
  const [filters, setFilters] = useState(() => initialFilters ?? {})
  // The table shows the first MAX_ROWS rows until "Show all" is clicked.
  const [limit, setLimit] = useState(MAX_ROWS)
  // True while a picked day has moved the list from Today to All; clearing the day goes back to Today.
  const [fromToday, setFromToday] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  // Keeps the detention pills current.
  const [now, setNow] = useState(Date.now)
  const occupied = occupiedDocks(entries)

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(t)
  }, [])

  // The tab lists for a set of entries. All and Today: trucks still on site first; each group keeps
  // newest-first order.
  const today = dayKey(new Date(now))
  const tabLists = (list) => {
    const onsite = list.filter((e) => !e.timeOut)
    const departed = list.filter((e) => e.timeOut)
    const all = [...onsite, ...departed]
    return { today: all.filter((e) => e.dateIn === today || !e.timeOut), all, onsite, departed }
  }
  // Search matches any field (the same fields the export has); tabs and counts apply on top of it.
  const q = search.trim().toLowerCase()
  const matches = q ? entries.filter((e) => LOG_COLUMNS.some((c) => String(c.get(e) ?? '').toLowerCase().includes(q))) : entries
  const lists = tabLists(matches)
  // The Date in column is hidden on Today (every row is today's, or still here from earlier).
  const columns = COLUMNS.filter((c) => !(tab === 'today' && c.id === 'date'))
  // The drop-downs above the table narrow the selected tab further.
  const active = columns.filter((c) => filters[c.id])
  const rows = lists[tab].filter((e) => active.every((c) => c.match(e, filters[c.id], now)))
  const setFilter = (id, value) => setFilters((f) => ({ ...f, [id]: value }))
  // A day is looked up across every visit, so Today (which hides the Date in column) moves to All.
  const pickDay = (value) => {
    setFilter('date', value)
    if (value && tab === 'today') {
      setTab('all')
      setFromToday(true)
    }
    if (!value && fromToday) {
      setTab('today')
      setFromToday(false)
    }
  }
  const chooseTab = (id) => {
    setTab(id)
    setFromToday(false)
    setLimit(MAX_ROWS)
    if (id === 'today') setFilter('date', '')
  }
  const clearAll = () => {
    setSearch('')
    setFilters({})
    if (fromToday) setTab('today')
    setFromToday(false)
  }

  // "Showing 4 of 31 · Today · search "penske" · Status: Waiting": what is narrowing the list.
  const tabTotal = tabLists(entries)[tab].length
  const narrowing = [
    TABS.find((t) => t.id === tab).label,
    q && `search “${search.trim()}”`,
    ...active.map((c) => (c.id === 'date' ? `Day: ${friendlyDate(filters.date)}` : `${c.label}: ${c.options(lists[tab]).find((o) => o.value === filters[c.id])?.label ?? filters[c.id]}`)),
  ].filter(Boolean)
  const shown = rows.slice(0, limit)
  // Waiting charges per row (so far for trucks still here) and for every row in the list.
  const fees = new Map(rows.map((e) => [e.id, detentionFee(e, now)]))
  const feeTotal = [...fees.values()].reduce((a, b) => a + b, 0)
  // Today also lists trucks still here from earlier days; say how many, so Today vs On site adds up.
  const carried = tab === 'today' ? lists.today.filter((e) => e.dateIn !== today).length : 0
  // One chip per thing narrowing the list, each with its own ×.
  const chips = [
    q && { id: 'search', text: `Search: “${search.trim()}”`, clear: () => setSearch('') },
    ...active.map((c) => ({
      id: c.id,
      text: c.id === 'date' ? `Day: ${friendlyDate(filters.date)}` : `${c.label}: ${c.options(lists[tab]).find((o) => o.value === filters[c.id])?.label ?? filters[c.id]}`,
      clear: () => (c.id === 'date' ? pickDay('') : setFilter(c.id, '')),
    })),
  ].filter(Boolean)
  const open = readOnly && onView
  // Print covers every filtered row, so expand the table before the print dialog opens.
  const handlePrint = () => {
    flushSync(() => setLimit(Infinity))
    printEntryLog()
  }

  const empty = filters.date && !q && active.length === 1
    ? `No trucks checked in on ${friendlyDate(filters.date) === 'Today' ? 'today' : friendlyDate(filters.date)}. Pick another day, or tap Clear filters.`
    : q || active.length
    ? 'No entries match your search or filters.'
    : {
        today: 'No check-ins today and no trucks on site. Earlier days are under All.',
        all: 'No entries yet. Trucks checked in on the Gate tab appear here.',
        onsite: 'No trucks on site.',
        departed: 'No trucks have departed yet.',
      }[tab]

  // Exports the rows in the selected tab, with the Gate Log's columns.
  const handleExport = async () => {
    setExportError('')
    setExporting(true)
    try {
      const stamp = new Date().toISOString().slice(0, 10)
      await exportToExcel(rows, `entry-log-${tab}-${stamp}.xlsx`)
    } catch {
      setExportError('Export failed. Try again.')
    } finally {
      setExporting(false)
    }
  }

  const tabs = (
    <div role="tablist" aria-label="Entry log filter" className="no-print flex flex-wrap gap-1 rounded-xl border border-hair bg-panel p-1">
      {TABS.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={tab === t.id}
          onClick={() => chooseTab(t.id)}
          className={
            'min-h-11 cursor-pointer rounded-lg px-3.5 font-display text-[15px] font-bold transition-colors duration-150 ' +
            (tab === t.id ? 'bg-signal text-signal-ink shadow-card' : 'text-ink hover:bg-signal-tint')
          }
        >
          {t.label}{' '}
          <span className={'code ml-1 rounded-md px-1.5 text-[12.5px] font-medium ' + (tab === t.id ? 'bg-panel/20' : 'bg-field text-muted')}>{lists[t.id].length}</span>
        </button>
      ))}
    </div>
  )
  return (
    <section id="entry-log" className="min-w-0 rounded-2xl border border-hair bg-panel shadow-card">
      {!bare && (
        <CardHead icon="log" title="Entry log" sub="Every check-in, newest first">
          {tabs}
        </CardHead>
      )}

      <div className="no-print flex flex-wrap items-center gap-3 px-5 pt-4 pb-3">
        {bare && tabs}
        <label htmlFor="entry-search" className="sr-only">
          Search the entry log
        </label>
        <input
          id="entry-search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search order no., customer, trailer, carrier, driver, seal, dock or guard"
          className={ui.input.replace('min-h-[52px]', 'min-h-12').replace('text-[17px]', 'text-[16px]') + ' min-w-[240px] flex-1'}
        />
      </div>

      {/* One row of labelled drop-downs, in place of filters inside the column headers. */}
      <div className="no-print flex flex-wrap items-end gap-3 px-5 pb-3">
        <DayFilter value={filters.date ?? ''} shown={tab === 'today' ? today : ''} today={today} onChange={pickDay} />
        {columns
          .filter((c) => !c.noFilter && c.id !== 'date')
          .map((c) => (
            <label key={c.id} className="grid gap-1 text-[13px] font-semibold text-muted">
              {c.label}
              <select
                value={filters[c.id] ?? ''}
                onChange={(ev) => setFilter(c.id, ev.target.value)}
                className={
                  'min-h-11 w-[170px] cursor-pointer rounded-[10px] border-[1.5px] bg-panel px-2 text-[14px] font-semibold text-ink transition-colors ' +
                  (filters[c.id] ? 'border-signal' : 'border-line hover:border-signal-bright')
                }
              >
                <option value="">All</option>
                {c.options(lists[tab]).map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          ))}
      </div>

      <div className="no-print flex flex-wrap items-baseline gap-x-3 gap-y-1 px-5 pb-3 text-[14px]" aria-live="polite">
        <span>
          <b>
            Showing {shown.length} of {rows.length}
          </b>
          {rows.length !== tabTotal && <span className="text-muted"> that match, from {tabTotal}</span>}
          <span className="text-muted"> · {narrowing[0]}</span>
          {fromToday && filters.date && <span className="text-muted"> (moved from Today to show that day; Clear filters goes back)</span>}
          {carried > 0 && <span className="text-muted"> · includes {carried} still here from earlier days</span>}
          {feeTotal >= 1 && (
            <span className="text-muted">
              {' · '}
              <b className="code font-semibold text-danger">{money(feeTotal)}</b> in waiting charges
            </span>
          )}
        </span>
        {chips.map((c) => (
          <button key={c.id} type="button" onClick={c.clear} aria-label={`Remove ${c.text}`} className="relative inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full border border-signal/30 bg-signal-tint px-3 text-[13px] font-semibold text-signal transition-colors duration-150 after:absolute after:-inset-y-1.5 after:inset-x-0 hover:border-signal">
            {c.text}
            <Icon name="close" size={14} />
          </button>
        ))}
        {(q || active.length > 0) && (
          <button type="button" onClick={clearAll} className={ui.btnGhost}>
            <Icon name="close" size={16} />
            Clear filters
          </button>
        )}
      </div>

      {/* Phones, view-only log: one card per truck (order, status, customer, times, dock, charges); tap to
          open it. The table stays for wider screens and for printing. */}
      {readOnly && rows.length > 0 && (
        <ul className="divide-y divide-hair border-t border-hair sm:hidden print:hidden">
          {shown.map((e) => {
            const fee = fees.get(e.id)
            const gap = arrivalGap(e)
            const site = onSiteMs(e, now)
            return (
              <li key={e.id}>
                <button
                  type="button"
                  disabled={!open}
                  onClick={open ? () => onView(e.id) : undefined}
                  className="grid w-full cursor-pointer gap-1 px-4 py-3 text-left text-[14px] transition-colors duration-150 hover:bg-signal-tint disabled:cursor-default"
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      <b className="code font-medium">{e.pickupNumber || '—'}</b>
                      <span className="block text-[13px] text-muted">
                        Trailer <span className="code">{e.trailerNumber || '—'}</span>
                        {e.truckName && `, ${e.truckName}`}
                      </span>
                    </span>
                    <StatusTag e={e} />
                  </span>
                  <span>
                    {e.customerPickupFor || '—'}
                    {tab !== 'today' && e.dateIn && <span className="text-muted"> · {friendlyDate(e.dateIn)}</span>}
                  </span>
                  <span className="text-[13px] text-muted">
                    {e.appointmentTime ? (
                      <>
                        Booked <span className="code">{clock12(e.appointmentTime)}</span>
                      </>
                    ) : (
                      'Not booked'
                    )}
                    {' · '}Arrived <span className="code">{clock12(e.timeIn) || '—'}</span>
                    {gap && <span className={gap.late ? 'font-semibold text-danger' : ''}> · {gap.text}</span>}
                  </span>
                  <span className="flex flex-wrap items-center gap-x-3 text-[13px]">
                    {Number.isFinite(site) && (
                      <span>
                        On site <span className="code">{duration(site)}</span>
                      </span>
                    )}
                    {e.dockDoor && <span className="font-semibold">Dock {e.dockDoor}</span>}
                    {fee >= 1 && (
                      <span className="font-semibold text-danger">
                        {money(fee)} {e.timeOut ? 'charged' : 'so far'}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <div className={'relative overflow-x-auto' + (readOnly && rows.length > 0 ? ' max-sm:hidden print:block' : '')}>
        <table className="w-full min-w-[900px] border-collapse text-left text-[14px]">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.id} className={ui.th + ' px-3'} style={c.minWidth ? { minWidth: c.minWidth } : undefined}>
                  {c.label}
                </th>
              ))}
              <th className={ui.th + ' px-3 text-right whitespace-nowrap'}>Waiting charges</th>
              <th className={ui.th + ' no-print px-3'}>Dock</th>
              <th className={ui.th + ' no-print px-3'}>
                <span className="sr-only">{readOnly ? 'Open' : 'More actions'}</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hair">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 3} className="px-5 py-8 text-center text-muted">
                  {empty}
                </td>
              </tr>
            ) : (
              shown.map((e) => {
                const det = detentionState(e, now)
                const fee = fees.get(e.id)
                const gap = arrivalGap(e)
                return (
                // A check-in saved in the last minute starts tinted and fades, so it's easy to spot.
                <tr
                  key={e.id}
                  onClick={open ? () => onView(e.id) : undefined}
                  className={
                    'align-top transition-colors duration-150 hover:bg-signal-tint' + (open ? ' cursor-pointer' : '') + (Date.now() - (e.createdAt ?? 0) < 60000 ? ' animate-fresh' : '')
                  }
                >
                  <td className="px-3 py-3">
                    <span className="code font-medium">{e.pickupNumber || <Dash />}</span>
                    {/* Which truck this is, even for deliveries and drops that have no order no. */}
                    <span className="block text-[13px] whitespace-nowrap text-muted">
                      Trailer <span className="code">{e.trailerNumber || '—'}</span>
                      {e.truckName && `, ${e.truckName}`}
                    </span>
                  </td>
                  <td className="px-3 py-3">{e.customerPickupFor || <Dash />}</td>
                  {tab !== 'today' && (
                    <td className="whitespace-nowrap px-3 py-3" title={e.dateIn}>
                      {friendlyDate(e.dateIn) || <Dash />}
                    </td>
                  )}
                  <td className="whitespace-nowrap px-3 py-3">
                    {e.appointmentTime ? (
                      <>
                        Booked <span className="code">{clock12(e.appointmentTime)}</span>
                      </>
                    ) : (
                      'Not booked'
                    )}
                    <span className="block text-[13px] text-muted">
                      Arrived <span className="code">{clock12(e.timeIn) || '—'}</span>
                      {tab === 'today' && e.dateIn !== today && `, ${friendlyDate(e.dateIn).toLowerCase()}`}
                      {gap && !gap.late && ` · ${gap.text}`}
                    </span>
                    {gap?.late && (
                      <span className="flex items-center gap-1 text-[13px] font-semibold text-danger">
                        <Icon name="warning" size={14} />
                        {gap.text}
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    {Number.isFinite(onSiteMs(e, now)) ? <span className="code">{duration(onSiteMs(e, now))}</span> : <Dash />}
                    {det?.level === 'over' && <span className="block text-[13px] text-muted">Over 2 hours</span>}
                    {det?.level === 'near' && (
                      <span className={ui.tag + ' mt-1 flex w-fit ' + DETENTION_TAG[det.level]}>
                        <Icon name={DETENTION_ICON[det.level]} size={14} />
                        {det.text}
                      </span>
                    )}
                    {e.timeOut && (
                      <span className="block text-[13px] text-muted">
                        Left <span className="code">{clock12(e.timeOut)}</span>
                      </span>
                    )}
                    {e.dockAssignedAt && (
                      <span className="block text-[13px] text-muted">
                        Docked <span className="code">{clockTime(e.dockAssignedAt)}</span>
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <StatusTag e={e} />
                    {/* The order: when it was ready and how long the truck waited for it. */}
                    {e.orderReadyAt ? (
                      <span className={'mt-1 block text-[13px] ' + (orderWait(e) > ORDER_WAIT_MAX * 60000 ? 'font-medium text-warn-ink' : 'text-muted')}>
                        Order ready <span className="code">{clockTime(e.orderReadyAt)}</span> · waited {duration(orderWait(e))}
                        {orderWait(e) > ORDER_WAIT_MAX * 60000 && `, target ${ORDER_WAIT_MAX} min`}
                      </span>
                    ) : (
                      !e.timeOut &&
                      !e.dockDoor &&
                      !isDrop(e) && (
                        <span className={'mt-1 block text-[13px] ' + (now - checkedInAt(e) > ORDER_WAIT_MAX * 60000 ? 'font-medium text-warn-ink' : 'text-muted')}>
                          Waiting {duration(now - checkedInAt(e))} for the order
                          {now - checkedInAt(e) > ORDER_WAIT_MAX * 60000 && `, target ${ORDER_WAIT_MAX} min`}
                        </span>
                      )
                    )}
                  </td>
                  <td className="px-3 py-3 text-right whitespace-nowrap">
                    {fee >= 1 ? (
                      <>
                        <b className="code font-semibold text-danger">{money(fee)}</b>
                        <span className="block text-[13px] text-muted">{e.timeOut ? 'charged' : 'so far'}</span>
                      </>
                    ) : (
                      <Dash />
                    )}
                  </td>
                  {/* Assign dock only for trucks still on site without a dock, once their order is ready. */}
                  <td className="no-print whitespace-nowrap px-3 py-3">
                    {e.dockDoor ? (
                      <span className="font-semibold">
                        Dock <span className="code">{e.dockDoor}</span>
                      </span>
                    ) : e.timeOut ? (
                      <Dash />
                    ) : readOnly ? (
                      <Dash />
                    ) : !e.orderReadyAt ? (
                      onOrderReady ? (
                        <button type="button" onClick={() => onOrderReady(e.id)} className={ui.btnSmall}>
                          <Icon name="done" size={18} />
                          Order ready
                        </button>
                      ) : (
                        <span className="text-[13px] text-muted">Order not ready</span>
                      )
                    ) : (
                      onPickDock ? (
                        <button type="button" onClick={() => onPickDock(e.id)} className={ui.btnSmall} aria-label={`Assign a dock to trailer ${e.trailerNumber} on the Live board`}>
                          <Icon name="dock" size={18} />
                          Assign dock
                        </button>
                      ) : (
                        <AssignDock entry={e} occupied={occupied} onAssignDock={onAssignDock} compact />
                      )
                    )}
                  </td>
                  <td className="no-print whitespace-nowrap px-3 py-3">
                    {readOnly ? (
                      onView && (
                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation()
                            onView(e.id)
                          }}
                          className="grid size-11 cursor-pointer place-items-center rounded-[10px] text-muted transition-colors duration-150 hover:bg-panel hover:text-ink"
                          aria-label={`Open the entry for trailer ${e.trailerNumber}`}
                        >
                          <Icon name="chevron" size={20} />
                        </button>
                      )
                    ) : (
                    /* Always shows "More"; picking a choice runs it and the select snaps back. */
                    <select
                      aria-label={`More for ${e.truckName} ${e.trailerNumber}`}
                      value=""
                      onChange={(ev) => {
                        const choice = ev.target.value
                        if (choice === 'checkout') onCheckOut(e)
                        else if (choice === 'edit') onEdit(e)
                        else if (choice === 'delete' && window.confirm(`Delete entry for ${e.truckName}?`)) onDelete(e.id)
                      }}
                      className="min-h-11 w-[92px] cursor-pointer rounded-[10px] border-[1.5px] border-line bg-panel px-2 text-[14px] font-semibold text-ink transition-colors hover:border-signal-bright"
                    >
                      <option value="" disabled>
                        More
                      </option>
                      <option value="checkout">{e.timeOut ? 'Edit check out' : 'Check out'}</option>
                      <option value="edit">Edit check in</option>
                      <option value="delete">Delete</option>
                    </select>
                    )}
                  </td>
                </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="no-print flex flex-wrap items-center justify-end gap-3 border-t border-hair px-5 py-4">
        {rows.length > MAX_ROWS && (
          <div className="mr-auto flex flex-wrap gap-1">
            {shown.length < rows.length && (
              <button type="button" onClick={() => setLimit((n) => n + MORE_ROWS)} className={ui.btnGhost}>
                Show {Math.min(MORE_ROWS, rows.length - shown.length)} more · {(rows.length - shown.length).toLocaleString()} left
              </button>
            )}
            {shown.length > MAX_ROWS && (
              <button type="button" onClick={() => setLimit(MAX_ROWS)} className={ui.btnGhost}>
                Show less
              </button>
            )}
          </div>
        )}
        {exportError && <span className="mr-auto font-semibold text-danger">{exportError}</span>}
        <button type="button" onClick={handlePrint} disabled={!rows.length} className={ui.btnSmall}>
          <Icon name="print" />
          Print
        </button>
        <button type="button" onClick={handleExport} disabled={!rows.length || exporting} className={ui.btnSmallPrimary}>
          <Icon name="export" />
          {exporting ? 'Exporting…' : 'Export'}
        </button>
      </div>
    </section>
  )
}
