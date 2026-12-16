import { useEffect, useRef, useState } from 'react'
import { DOCKS } from '../../yard'
import * as ui from '../../ui'
import { Icon } from '../../icons'
import { clock12, clockTime, dayKey, shiftDate } from '../../time'
import { CARRIERS, CUSTOMERS } from '../../sampleData'
import { HOURS, MINUTES, PER_HOUR, SLOTS_PER_DAY, hourOfTime, isOpenDay, msOf, takenAt, toBooking, weekStart } from '../../appointments'
import { Tile, Tiles } from './parts'
import { carrierOf } from './now'
import { bookingsFromEntries } from '../../schedule'

// Shipping → Appointments: book pickups for the coming days, and move or cancel them. One week at a time
// (Monday to Sunday; Sunday is closed), an hour per row from 5 AM to 9 PM, PER_HOUR trucks an hour. Tap an
// open slot to book it, or a booking to move or cancel it. The panel on the right does the work.

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const pad = (n) => String(n).padStart(2, '0')
// "Thu Dec 3".
export const dayLabel = (day) => {
  const d = new Date(`${day}T00:00`)
  return `${WEEKDAY[d.getDay()]} ${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}`
}
const hourLabel = (h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`
const plural = (n, one, many = one + 's') => `${n.toLocaleString()} ${n === 1 ? one : many}`
const carrierName = (c) => (c === 'Pickup' ? "Customer's own truck" : c)

// A small choice button: picked = raised white chip with a slate border (the app's seg style, desk size).
function Chip({ on, disabled, onClick, children, label }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={
        'inline-flex min-h-11 cursor-pointer flex-col items-center justify-center rounded-[10px] border-[1.5px] px-2.5 py-1 text-[14px] leading-tight font-semibold transition-[border-color,box-shadow,background-color] duration-150 ' +
        (on
          ? 'border-signal bg-panel text-ink shadow-raised'
          : disabled
            ? 'cursor-not-allowed border-dashed border-line bg-field text-muted/70'
            : 'border-line bg-panel text-ink hover:border-signal-bright hover:bg-signal-tint')
      }
    >
      {children}
    </button>
  )
}

const fieldLabel = 'mb-1.5 block text-[13px] font-semibold text-muted'

// Day, hour and minute for a booking. `exceptId`: the booking being moved (its own place doesn't count).
function WhenPicker({ days, list, value, onChange, exceptId, now, errors = {} }) {
  const today = dayKey(new Date(now))
  const nowHour = new Date(now).getHours()
  const pastHour = (day, h) => day < today || (day === today && h <= nowHour)
  return (
    <>
      <div id="field-apptDay">
        <span className={fieldLabel}>Day</span>
        <div className="flex flex-wrap gap-1.5">
          {days.map((d) => {
            const shut = !isOpenDay(d) || d < today
            return (
              <Chip key={d} on={value.day === d} disabled={shut} onClick={() => onChange({ ...value, day: d, hour: null })}>
                {dayLabel(d).split(' ')[0]} {Number(d.slice(8))}
              </Chip>
            )
          })}
        </div>
        {errors.day && <p className={ui.errorText + ' mt-1'}>{errors.day}</p>}
      </div>
      {value.day && (
        <div id="field-apptHour">
          <span className={fieldLabel}>Time · {PER_HOUR} trucks an hour fit our {DOCKS.length} docks</span>
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 xl:grid-cols-4">
            {HOURS.map((h) => {
              const left = PER_HOUR - takenAt(list, value.day, h, exceptId)
              const past = pastHour(value.day, h)
              return (
                <Chip
                  key={h}
                  on={value.hour === h}
                  disabled={(left <= 0 && value.hour !== h) || past}
                  onClick={() => onChange({ ...value, hour: h })}
                  label={`${hourLabel(h)}, ${past ? 'past' : left > 0 ? `${left} left` : 'full'}`}
                >
                  {hourLabel(h)}
                  <span className="text-[11px] font-medium text-muted">{past ? 'Past' : left > 0 ? `${left} left` : 'Full'}</span>
                </Chip>
              )
            })}
          </div>
          {errors.hour && <p className={ui.errorText + ' mt-1'}>{errors.hour}</p>}
          {value.hour != null && (() => {
            // Bookings already at each minute of this hour. Two trucks at the same minute is allowed (there
            // are several docks), but the clerk should see it before picking.
            const at = (m) => list.filter((x) => x.day === value.day && x.time === `${String(value.hour).padStart(2, '0')}:${m}` && x.id !== exceptId).length
            const clock = (m) => `${hourLabel(value.hour).split(' ')[0]}:${m}`
            const here = at(value.min)
            return (
              <>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[13px] font-semibold text-muted">Minutes</span>
                  {MINUTES.map((m) => {
                    const n = at(m)
                    return (
                      <Chip key={m} on={value.min === m} onClick={() => onChange({ ...value, min: m })} label={`${clock(m)}${n ? `, ${n} already booked` : ', free'}`}>
                        :{m}
                        {n > 0 && <span className="text-[11px] font-medium text-muted">{n} booked</span>}
                      </Chip>
                    )
                  })}
                </div>
                {here > 0 && (
                  <p className="mt-1.5 text-[13px] text-warn-ink">
                    {here === 1 ? 'Another truck is' : `${here} trucks are`} already booked at {clock(value.min)}. That's allowed with {DOCKS.length} docks, or pick a free minute.
                  </p>
                )}
              </>
            )
          })()}
        </div>
      )}
    </>
  )
}

const timeOf = (w) => `${pad(w.hour)}:${w.min}`
const whenWords = (w) => `${dayLabel(w.day)}, ${clock12(timeOf(w))}`

const EMPTY = { orderNo: '', carrier: '', otherCarrier: '', customer: '', otherCustomer: '', kind: 'Fresh', pallets: 22 }

// The Book a truck form. `moving` (Reschedule from the Live board): today's booking being moved. The form
// starts filled in with its load, keeps its Order No and type, and books the new time in its place.
const fromBooking = (b) => {
  const carrier = b.carrier === 'Pickup' || CARRIERS.includes(b.carrier) ? b.carrier : 'Other'
  const customer = CUSTOMERS.includes(b.customer) ? b.customer : 'Other'
  return { ...EMPTY, orderNo: b.orderNo, carrier, otherCarrier: carrier === 'Other' ? b.carrier : '', customer, otherCustomer: customer === 'Other' ? b.customer : '', kind: b.kind || 'Fresh', pallets: b.pallets || 22 }
}
function BookForm({ list, days, when, setWhen, onBook, now, moving, onStopMoving }) {
  const [f, setF] = useState(() => (moving ? fromBooking(moving) : EMPTY))
  const [errors, setErrors] = useState({})
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const carrier = f.carrier === 'Other' ? f.otherCarrier.trim() : f.carrier
  const customer = f.customer === 'Other' ? f.otherCustomer.trim() : f.customer
  const orderNo = f.orderNo.trim().toUpperCase()
  const ready = when.day && when.hour != null
  const sameCarrier = ready && carrier ? list.filter((a) => a.day === when.day && a.carrier === carrier) : []
  const submit = (ev) => {
    ev.preventDefault()
    const dup = list.find((a) => a.orderNo === orderNo && !(moving && a.orderNo === moving.orderNo))
    const err = {
      ...(!when.day && { day: 'Pick a day.' }),
      ...(when.day && when.hour == null && { hour: 'Pick a time.' }),
      ...(!orderNo ? { orderNo: 'Type the Order No.' } : dup && { orderNo: `${orderNo} is already booked for ${dayLabel(dup.day)}, ${clock12(dup.time)}.` }),
      ...(!carrier && { carrier: 'Pick the carrier.' }),
      ...(!customer && { customer: 'Pick the customer.' }),
    }
    setErrors(err)
    if (Object.keys(err).length) {
      document.getElementById(`field-appt${Object.keys(err)[0][0].toUpperCase()}${Object.keys(err)[0].slice(1)}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      return
    }
    onBook({ day: when.day, time: timeOf(when), orderNo, carrier, customer, kind: f.kind, pallets: f.pallets, ...(moving && { type: moving.type }) })
    setF(EMPTY)
    setWhen({ day: when.day, hour: null, min: '00' })
  }
  const missing = [!when.day && 'day', when.day && when.hour == null && 'time', !orderNo && 'Order No', !carrier && 'carrier', !customer && 'customer'].filter(Boolean)
  return (
    // The fields scroll inside the panel; the Book button and "Still needed" stay pinned at the bottom.
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-4">
      {moving && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-warn px-3 py-2.5 text-[13.5px] text-warn-ink">
          <Icon name="calendar" size={16} className="shrink-0" />
          <span className="min-w-0 flex-1">
            Rescheduling <b>{moving.orderNo}</b> ({moving.type === 'Drop Trailer' ? 'drop' : 'pickup'}), booked for today at {clock12(moving.time)}. Pick the new day and time.
          </span>
          <button type="button" onClick={onStopMoving} className={ui.btnGhost + ' min-h-9 px-2 text-[13px]'}>
            Stop rescheduling
          </button>
        </div>
      )}
      <WhenPicker days={days} list={list} value={when} onChange={setWhen} now={now} errors={errors} />
      <div id="field-apptOrderNo">
        <label htmlFor="appt-order" className={fieldLabel}>
          Order No
        </label>
        <input
          id="appt-order"
          value={f.orderNo}
          onChange={(e) => set('orderNo', e.target.value)}
          placeholder="SO-51388"
          autoComplete="off"
          className={ui.input + ' min-h-12 text-[16px]' + (errors.orderNo ? ui.inputError : '')}
        />
        {errors.orderNo && <p className={ui.errorText + ' mt-1'}>{errors.orderNo}</p>}
      </div>
      <div id="field-apptCarrier">
        <span className={fieldLabel}>Carrier</span>
        <div className="flex flex-wrap gap-1.5">
          {[...CARRIERS, 'Other'].map((c) => (
            <Chip key={c} on={f.carrier === c} onClick={() => set('carrier', c)}>
              {c === 'Other' ? 'Other…' : carrierName(c)}
            </Chip>
          ))}
        </div>
        {f.carrier === 'Other' && (
          <input aria-label="Carrier name" value={f.otherCarrier} onChange={(e) => set('otherCarrier', e.target.value)} placeholder="Carrier name" className={ui.input + ' mt-2 min-h-12 text-[16px]'} />
        )}
        {errors.carrier && <p className={ui.errorText + ' mt-1'}>{errors.carrier}</p>}
      </div>
      <div id="field-apptCustomer">
        <span className={fieldLabel}>Customer</span>
        <div className="flex flex-wrap gap-1.5">
          {[...CUSTOMERS, 'Other'].map((c) => (
            <Chip key={c} on={f.customer === c} onClick={() => set('customer', c)}>
              {c === 'Other' ? 'Other…' : c}
            </Chip>
          ))}
        </div>
        {f.customer === 'Other' && (
          <input aria-label="Customer name" value={f.otherCustomer} onChange={(e) => set('otherCustomer', e.target.value)} placeholder="Customer name" className={ui.input + ' mt-2 min-h-12 text-[16px]'} />
        )}
        {errors.customer && <p className={ui.errorText + ' mt-1'}>{errors.customer}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <span className={fieldLabel}>Fresh or frozen</span>
          <div className="flex gap-1.5">
            {['Fresh', 'Frozen'].map((k) => (
              <Chip key={k} on={f.kind === k} onClick={() => set('kind', k)}>
                {k}
              </Chip>
            ))}
          </div>
        </div>
        <div>
          <span className={fieldLabel}>Pallets</span>
          <div className="flex items-center gap-1.5">
            <button type="button" aria-label="One pallet fewer" onClick={() => set('pallets', Math.max(1, f.pallets - 1))} className={ui.btnSmall + ' w-11 px-0 text-[20px]'}>
              −
            </button>
            <b className="w-9 text-center text-[18px] tabular-nums" aria-live="polite">
              {f.pallets}
            </b>
            <button type="button" aria-label="One pallet more" onClick={() => set('pallets', Math.min(30, f.pallets + 1))} className={ui.btnSmall + ' w-11 px-0 text-[20px]'}>
              +
            </button>
          </div>
        </div>
      </div>
      {sameCarrier.length > 0 && (
        <p className="flex gap-2 rounded-xl bg-warn px-3 py-2.5 text-[13px] text-warn-ink">
          <Icon name="warning" size={16} className="mt-0.5 shrink-0" />
          {carrierName(carrier)} already has {plural(sameCarrier.length, 'truck')} booked on {dayLabel(when.day)} ({sameCarrier.map((a) => clock12(a.time)).join(', ')}). Check it isn't the same order.
        </p>
      )}
      <p className="rounded-xl bg-signal-tint px-3 py-2.5 text-[13px] text-muted">On the day, the booking shows on the Live board and in the day's list. When the truck checks in with this Order No, it counts as arrived.</p>
      </div>
      <div className="grid gap-1.5 border-t border-hair bg-panel px-4 pt-3 pb-4">
        <button type="submit" className={ui.btnSmallPrimary + ' min-h-13 w-full text-[16px]'}>
          <Icon name="calendarCheck" size={19} />
          {moving ? (ready ? `Move to ${whenWords(when)}` : 'Pick the new time') : ready ? `Book · ${whenWords(when)}` : 'Book this truck'}
        </button>
        {missing.length > 0 && <p className="text-[13px] text-muted">Still needed: {missing.join(', ')}.</p>}
      </div>
    </form>
  )
}

// One booking, opened from the calendar: its details, Move and Cancel booking.
function BookingPanel({ a, list, days, entries, now, onMove, onCancel, onClose }) {
  const b = toBooking(a, entries)
  const arrived = b.entryId ? entries.find((e) => e.id === b.entryId) : null
  const past = msOf(a) < now
  const [when, setWhen] = useState({ day: a.day, hour: hourOfTime(a.time), min: a.time.slice(3) })
  const changed = when.day !== a.day || when.hour == null || timeOf(when) !== a.time
  const canMove = !arrived && !past && !a.readOnly
  return (
    <div className="grid gap-4 p-4">
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[14px]">
        <dt className="text-muted">Booked for</dt>
        <dd className="font-semibold">{dayLabel(a.day)}, {clock12(a.time)}</dd>
        <dt className="text-muted">Carrier</dt>
        <dd className="font-semibold">{carrierOf(a)}</dd>
        <dt className="text-muted">Customer</dt>
        <dd>{a.customer}</dd>
        <dt className="text-muted">Load</dt>
        <dd>
          {a.kind}, {plural(a.pallets, 'pallet')}
        </dd>
        {a.bookedAt && (
          <>
            <dt className="text-muted">Booked on</dt>
            <dd>
              {dayLabel(dayKey(new Date(a.bookedAt)))}, {clockTime(a.bookedAt)}
            </dd>
          </>
        )}
      </dl>
      {arrived ? (
        <p className="flex gap-2 rounded-xl bg-ok-soft px-3 py-2.5 text-[13px] font-semibold text-ok">
          <Icon name="done" size={16} className="mt-0.5 shrink-0" />
          Arrived: trailer {arrived.trailerNumber || '—'} checked in at {clock12(arrived.timeIn)}. It can't be moved now.
        </p>
      ) : a.readOnly ? (
        <p className="rounded-xl bg-signal-tint px-3 py-2.5 text-[13px] text-muted">This booking is on today's schedule but wasn't made in Book appointment, so it can't be moved or cancelled here.</p>
      ) : past ? (
        <p className="rounded-xl bg-signal-tint px-3 py-2.5 text-[13px] text-muted">This booked time has passed, so it can't be moved. It shows on the Live board until the truck arrives or is a no-show.</p>
      ) : (
        <>
          <h4 className="font-display text-[15px] font-bold">Move to</h4>
          <WhenPicker days={days} list={list} value={when} onChange={setWhen} exceptId={a.id} now={now} />
          <button type="button" disabled={!changed || when.hour == null} onClick={() => onMove(a, when.day, timeOf(when))} className={ui.btnSmallPrimary + ' w-full'}>
            <Icon name="calendar" size={18} />
            {changed && when.hour != null ? `Move to ${whenWords(when)}` : 'Pick a new day or time'}
          </button>
        </>
      )}
      <div className="flex flex-wrap justify-between gap-2 border-t border-hair pt-3">
        <button type="button" onClick={onClose} className={ui.btnGhost}>
          <Icon name="chevron" size={16} className="rotate-180" />
          Book another truck
        </button>
        {canMove && (
          <button
            type="button"
            onClick={() => window.confirm(`Cancel the booking for ${a.orderNo} (${carrierOf(a)}) on ${dayLabel(a.day)}, ${clock12(a.time)}?`) && onCancel(a)}
            className={ui.btnSmall + ' border-danger/40 text-danger hover:border-danger hover:bg-danger-soft'}
          >
            <Icon name="failed" size={18} />
            Cancel booking
          </button>
        )}
      </div>
    </div>
  )
}

// `todayBookings`: today's whole list (the same one Today's list and Now use). Its bookings that weren't
// made here (the day's own schedule) show in today's column too, so the counts agree; they open their
// details only, since they can't be moved or cancelled here.
// `newSignal`: above 0 when "+ New appointment" was tapped; the Book a truck form opens (closing any booking
// shown), scrolls into view and takes the focus on its first field, then `onNewDone()` clears the signal.
export function AppointmentsSection({ appointments: own, todayBookings = [], entries, now, onBook, onMove, onCancel, newSignal = 0, onNewDone, moving, onReschedule, onStopMoving }) {
  const today = dayKey(new Date(now))
  const fromSchedule = todayBookings
    .filter((b) => !b.appointment)
    .map((b) => ({ id: b.id, day: today, time: b.time, orderNo: b.orderNo, carrier: b.carrier, customer: b.customer, kind: b.kind, pallets: b.pallets, readOnly: true }))
  const appointments = [...own, ...fromSchedule]
  // The week that opens first: this one, or next week on a Sunday (closed).
  const home = weekStart(isOpenDay(today) ? today : shiftDate(today, 1))
  const [week, setWeek] = useState(home)
  const [when, setWhen] = useState({ day: null, hour: null, min: '00' })
  const [openId, setOpenId] = useState(null)
  const panel = useRef(null)
  // Monday to Saturday; Sunday is closed, so it has no column.
  const days = Array.from({ length: 6 }, (_, i) => shiftDate(week, i))
  // Days already gone show what happened: the bookings their trucks checked in with (view only), so a
  // past day never reads "0 booked".
  const fromPast = days
    .filter((d) => d < today && isOpenDay(d))
    .flatMap((d) => {
      const made = new Set(own.filter((a) => a.day === d).map((a) => a.orderNo))
      return bookingsFromEntries(entries, d)
        .filter((b) => !made.has(b.orderNo))
        .map((b) => ({ id: b.id, day: d, time: b.time, orderNo: b.orderNo, carrier: b.carrier, customer: b.customer, kind: b.kind, pallets: b.pallets, readOnly: true }))
    })
  const shownList = [...appointments, ...fromPast]
  const open = shownList.find((a) => a.id === openId)
  const inWeek = shownList.filter((a) => a.day >= days[0] && a.day <= days[5])
  const nowHour = new Date(now).getHours()

  const perDay = days.map((d) => inWeek.filter((a) => a.day === d).length)
  const openDays = days.filter(isOpenDay)
  const cap = openDays.length * SLOTS_PER_DAY
  const busiest = perDay.indexOf(Math.max(...perDay))
  const pallets = inWeek.reduce((s, a) => s + a.pallets, 0)
  const fresh = inWeek.filter((a) => a.kind === 'Fresh').reduce((s, a) => s + a.pallets, 0)
  const thisWeek = week === home
  const weekWords = home === weekStart(today) ? 'this week' : 'next week'

  const show = () => panel.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  const pickSlot = (day, h) => {
    setOpenId(null)
    setWhen({ day, hour: h, min: '00' })
    show()
  }
  const pickBooking = (a) => {
    setOpenId(a.id)
    show()
  }
  useEffect(() => {
    if (!newSignal) return
    setOpenId(null)
    // After the form has rendered: bring it into view and put the focus on the first day to pick.
    const t = setTimeout(() => {
      panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      // Days already gone are disabled, so the first one that can still be picked.
      panel.current?.querySelector('#field-apptDay button:not(:disabled), #appt-order')?.focus({ preventScroll: true })
      onNewDone?.()
    }, 50)
    return () => clearTimeout(t)
    // Only when the button is tapped.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newSignal])

  return (
    <div className="grid gap-5">
      <Tiles>
        <Tile icon="calendar" label="Trucks booked" value={plural(inWeek.length, 'truck')} note={`Pickups, ${dayLabel(days[0]).slice(4)} to ${dayLabel(days[5]).slice(4)}`} />
        <Tile icon="calendarCheck" label="Open slots left" value={(cap - inWeek.length).toLocaleString()} note={`Of ${cap}: ${PER_HOUR} an hour, 5 AM to 10 PM`} />
        <Tile
          icon="truck"
          label="Busiest day"
          value={perDay[busiest] ? dayLabel(days[busiest]) : '—'}
          tone={perDay[busiest] / SLOTS_PER_DAY > 0.85 ? 'warn' : undefined}
          note={perDay[busiest] ? `${perDay[busiest]} of ${SLOTS_PER_DAY} slots booked` : 'Nothing booked yet'}
        />
        <Tile icon="load" label="Pallets booked" value={pallets.toLocaleString()} note={`${fresh.toLocaleString()} fresh · ${(pallets - fresh).toLocaleString()} frozen`} />
      </Tiles>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-labelledby="appt-week" className={ui.card + ' min-w-0 overflow-hidden'}>
          <div className="flex flex-wrap items-center justify-between gap-3 bg-signal-tint px-4 py-3">
            <div className="flex items-center gap-2">
              <button type="button" aria-label="Previous week" onClick={() => setWeek(shiftDate(week, -7))} className={ui.btnSmall + ' w-11 px-0'}>
                <Icon name="chevron" size={18} className="rotate-180" />
              </button>
              <h3 id="appt-week" className="min-w-[150px] text-center font-display text-[17px] font-bold">
                {dayLabel(days[0]).slice(4)} – {dayLabel(days[5]).slice(4)}
              </h3>
              <button type="button" aria-label="Next week" onClick={() => setWeek(shiftDate(week, 7))} className={ui.btnSmall + ' w-11 px-0'}>
                <Icon name="chevron" size={18} />
              </button>
              {!thisWeek && (
                <button type="button" onClick={() => setWeek(home)} className={ui.btnGhost}>
                  Back to {weekWords}
                </button>
              )}
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-muted">
              <li className="inline-flex items-center gap-1.5">
                <i className="inline-block h-3 w-1 rounded-full bg-pickup" aria-hidden="true" />
                Booked pickup · tap to move or cancel
              </li>
              <li className="inline-flex items-center gap-1.5">
                <i className="inline-block size-3 rounded-[3px] border border-dashed border-line" aria-hidden="true" />
                Open · tap to book
              </li>
              <li className="inline-flex items-center gap-1.5">
                <i className="inline-block size-3 rounded-[3px] bg-warn" aria-hidden="true" />
                Hour full
              </li>
              <li>Sunday closed</li>
            </ul>
          </div>
          <div className="relative overflow-x-auto">
            <div className="grid min-w-[700px] grid-cols-[52px_repeat(6,minmax(0,1fr))] text-[12px]">
              <div className="border-b border-hair" />
              {days.map((d, i) => {
                const shut = !isOpenDay(d)
                const n = perDay[i]
                return (
                  <div key={d} className={'border-b border-l border-hair px-2 py-2 ' + (d === today ? 'bg-signal-tint' : '')}>
                    {/* Today's pill has its own line, so it never spills into the next day's column. */}
                    {d === today && <span className="mb-0.5 inline-block rounded-full bg-signal px-2 py-px text-[11px] font-bold text-signal-ink">Today</span>}
                    <b className="block truncate text-[14px]">{dayLabel(d)}</b>
                    <span className="text-muted">{shut ? 'Closed' : `${n} of ${SLOTS_PER_DAY} booked`}</span>
                    {!shut && (
                      <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-field" aria-hidden="true">
                        <span className={'block h-full rounded-full ' + (n / SLOTS_PER_DAY > 0.85 ? 'bg-warn-edge' : 'bg-signal')} style={{ width: `${(n / SLOTS_PER_DAY) * 100}%` }} />
                      </span>
                    )}
                  </div>
                )
              })}
              {HOURS.map((h) => (
                <div key={h} className="contents">
                  <div className="border-b border-hair pt-1.5 pr-2 text-right text-muted">{hourLabel(h)}</div>
                  {days.map((d) => {
                    if (!isOpenDay(d)) return <div key={d} className="border-b border-l border-hair bg-[repeating-linear-gradient(135deg,var(--color-field)_0_6px,var(--color-panel)_6px_12px)]" />
                    const here = inWeek.filter((a) => a.day === d && hourOfTime(a.time) === h).sort((x, y) => x.time.localeCompare(y.time))
                    const left = PER_HOUR - here.length
                    const past = d < today || (d === today && h <= nowHour)
                    return (
                      <div key={d} className={'grid content-start gap-1 border-b border-l border-hair p-1 ' + (left <= 0 ? 'bg-warn/45' : past ? 'bg-field' : '')}>
                        {here.map((a) => {
                          const sel = a.id === openId
                          return (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() => pickBooking(a)}
                              aria-pressed={sel}
                              aria-label={`${a.orderNo}, ${carrierOf(a)}, ${dayLabel(d)} ${clock12(a.time)}, ${a.kind}. Move or cancel.`}
                              className={
                                'min-w-0 cursor-pointer rounded-md border border-l-[3px] border-hair border-l-pickup bg-panel px-1.5 py-1 text-left leading-tight transition-shadow duration-150 hover:shadow-raised ' +
                                (sel ? 'ring-2 ring-signal' : '') +
                                (past ? ' opacity-70' : '')
                              }
                            >
                              <span className="block truncate">
                                <b>{clock12(a.time).replace(' AM', '').replace(' PM', '')}</b> {carrierOf(a)}
                              </span>
                              <span className="block truncate text-muted">
                                {a.orderNo} · {a.kind}
                              </span>
                            </button>
                          )
                        })}
                        {left > 0 && !past && (
                          <button
                            type="button"
                            onClick={() => pickSlot(d, h)}
                            aria-label={`Book ${dayLabel(d)}, ${hourLabel(h)}: ${left} open`}
                            className={
                              'min-h-7 cursor-pointer rounded-md border border-dashed text-center font-semibold transition-colors duration-150 hover:border-signal hover:bg-signal-tint hover:text-signal ' +
                              (when.day === d && when.hour === h && !openId ? 'border-signal bg-signal-tint text-signal' : 'border-line text-muted')
                            }
                          >
                            + {left} open
                          </button>
                        )}
                        {left <= 0 && <span className="px-1 font-bold text-warn-ink">Full</span>}
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </section>

        <aside ref={panel} aria-labelledby="appt-panel" className={ui.card + ' flex scroll-mt-[calc(var(--header-h,114px)+20px)] flex-col overflow-hidden xl:sticky xl:top-[calc(var(--header-h,114px)+20px)] xl:max-h-[calc(100dvh-var(--header-h,114px)-40px)]'}>
          <div className="flex items-center gap-3 bg-signal-tint px-4 py-3">
            <span className="grid size-9 place-items-center rounded-[10px] bg-panel text-signal shadow-card" aria-hidden="true">
              <Icon name={open ? 'calendar' : 'calendarCheck'} size={19} />
            </span>
            <h3 id="appt-panel" className="font-display text-[18px] font-bold">
              {open ? `Booking ${open.orderNo}` : moving ? `Reschedule ${moving.orderNo}` : 'Book a truck'}
            </h3>
          </div>
          {open ? (
            <div className="min-h-0 flex-1 overflow-y-auto">
            <BookingPanel
              key={open.id + open.day + open.time}
              a={open}
              list={appointments}
              days={days}
              entries={entries}
              now={now}
              onMove={(a, day, time) => onMove(a, day, time)}
              onCancel={(a) => {
                setOpenId(null)
                onCancel(a)
              }}
              onClose={() => setOpenId(null)}
            />
            </div>
          ) : (
            <BookForm key={moving?.id ?? 'new'} list={appointments} days={days} when={when} setWhen={setWhen} onBook={moving ? (a) => (onReschedule(moving, a), onStopMoving()) : onBook} now={now} moving={moving} onStopMoving={onStopMoving} />
          )}
        </aside>
      </div>
    </div>
  )
}
