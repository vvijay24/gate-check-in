// Appointments: pickups booked ahead by Shipping (Shipping → Appointments). Kept on this device with the
// rest of the app's data. When the day comes they join that day's schedule in Shipping (Now, Today's
// schedule, Today in brief); the Gate's list is left as it is. A truck that checks in with the same
// Order No counts as the booking's arrival.
//
// Each appointment: { id, day 'YYYY-MM-DD', time 'HH:MM', orderNo, carrier, customer, kind 'Fresh' |
// 'Frozen', pallets, bookedAt, sample? }.
import { dayKey, shiftDate } from './time'
import { CARRIERS, CUSTOMERS } from './sampleData'

export const APPT_KEY = 'shipping-appointments'
// 3 trucks an hour, so the docks don't back up (to confirm with the plant).
export const PER_HOUR = 3
// Open Monday to Saturday, 5 AM to 10 PM: the last hour that takes bookings starts at 9 PM.
export const FIRST_HOUR = 5
export const LAST_HOUR = 21
export const HOURS = Array.from({ length: LAST_HOUR - FIRST_HOUR + 1 }, (_, i) => FIRST_HOUR + i)
export const SLOTS_PER_DAY = HOURS.length * PER_HOUR
export const MINUTES = ['00', '15', '30', '45']

const pad = (n) => String(n).padStart(2, '0')
export const isOpenDay = (day) => new Date(`${day}T00:00`).getDay() !== 0
export const hourOfTime = (time) => Number(time.slice(0, 2))
export const msOf = (a) => new Date(`${a.day}T${a.time}`).getTime()
// The Monday of the week `day` falls in.
export const weekStart = (day) => {
  const wd = new Date(`${day}T00:00`).getDay()
  return shiftDate(day, wd === 0 ? -6 : 1 - wd)
}

export function loadAppointments() {
  try {
    const saved = JSON.parse(localStorage.getItem(APPT_KEY))
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

// Bookings in one hour of one day (leaving out `exceptId`, the booking being moved).
export const takenAt = (list, day, hour, exceptId) => list.filter((a) => a.day === day && hourOfTime(a.time) === hour && a.id !== exceptId).length

// An appointment as a row of the day's schedule (schedule.js's booking shape), matched to the truck that
// checked in for its order that day, if any.
export function toBooking(a, entries = []) {
  const entry = entries.find((e) => e.dateIn === a.day && e.pickupNumber && e.pickupNumber === a.orderNo)
  return {
    id: `appt-${a.id}`,
    ms: msOf(a),
    time: a.time,
    orderNo: a.orderNo,
    carrier: a.carrier,
    customer: a.customer,
    type: a.type === 'Drop Trailer' ? 'Drop Trailer' : 'Pickup',
    kind: a.kind,
    pallets: a.pallets,
    staged: !!entry?.orderReadyAt,
    entryId: entry?.id ?? null,
    appointment: true,
  }
}

// `schedule` (the day's list from App) plus the appointments booked for `day`; an order already in the
// list isn't added twice.
export function withAppointments(schedule, appointments, entries, day) {
  const have = new Set(schedule.map((a) => a.orderNo))
  const extra = appointments.filter((a) => a.day === day && !have.has(a.orderNo)).map((a) => toBooking(a, entries))
  return [...schedule, ...extra].sort((a, b) => a.ms - b.ms)
}

// SAMPLE: made-up bookings for the next two weeks (from tomorrow), busier in the morning and midweek.
// Drawn from a fixed seed per day, so loading the sample again gives the same calendar.
const HOUR_FILL = { 5: 0.5, 6: 0.75, 7: 0.85, 8: 0.85, 9: 0.75, 10: 0.7, 11: 0.6, 12: 0.5, 13: 0.55, 14: 0.55, 15: 0.5, 16: 0.45, 17: 0.4, 18: 0.3, 19: 0.25, 20: 0.15, 21: 0.1 }
const DAY_FILL = [0, 0.8, 0.9, 1, 1.05, 0.9, 0.45]
function seeded(seed) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function makeSampleAppointments(now = Date.now()) {
  const today = dayKey(new Date(now))
  const list = []
  for (let i = 1; i <= 14; i++) {
    const day = shiftDate(today, i)
    if (!isOpenDay(day)) continue
    const random = seeded(Number(day.replaceAll('-', '')))
    const fill = DAY_FILL[new Date(`${day}T00:00`).getDay()]
    for (const h of HOURS) {
      for (let k = 0; k < PER_HOUR; k++) {
        if (random() >= HOUR_FILL[h] * fill * 0.85) continue
        list.push({
          id: `sample-appt-${day}-${h}-${k}`,
          sample: true,
          day,
          time: `${pad(h)}:${MINUTES[Math.floor(random() * 4)]}`,
          orderNo: '',
          carrier: CARRIERS[Math.floor(random() * CARRIERS.length)],
          customer: CUSTOMERS[Math.floor(random() * CUSTOMERS.length)],
          kind: random() < 0.6 ? 'Fresh' : 'Frozen',
          pallets: 18 + Math.floor(random() * 8),
          bookedAt: now - Math.floor(random() * 6 * 864e5),
        })
      }
    }
  }
  // Order numbers in booking order, so they read as one run.
  list.sort((a, b) => msOf(a) - msOf(b)).forEach((a, i) => (a.orderNo = `SO-${61000 + i}`))
  return list
}
