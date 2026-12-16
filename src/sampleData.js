// Three months (13 weeks) of made-up gate entries, for trying out the dashboards. Each entry is marked
// `sample: true` so it can be removed later without touching real entries. Same seed = same visits every time.
// The plant only loads outbound: about 4 in 5 visits are pickups (the driver waits), the rest drop an empty
// trailer that is loaded and released to the yard, then hooked by a driver later. Every visit waits for
// Shipping to mark its order ready before it gets a dock; now and then an order runs late.
// A settled plant: every week behaves alike, weekends are quieter, and things go wrong at random: a late
// or early truck, a late order, a broken seal, a reefer off temperature, a failed trailer check or load
// inspection, a dock short a loader, a broken leveler or forklift, a QA / USDA hold, a driver not at the
// truck, a slow release. Every hour past the 2 free hours is what a carrier can bill (5).
import { EMPTY_FORM, GATE } from './formConfig'
import { arrivalMs, dayKey, departureMs } from './time'
import { DOCKS } from './yard'
import { CHECK_NAMES, LOAD_CHECKS, TRAILER_CHECKS } from './inspectionChecks'
import { addSampleLoadSheets } from './loadSheet'
import { addSampleReasons } from './delayReasons'
import { FIRST_HOUR, LAST_HOUR, PER_HOUR } from './appointments'

const DAYS = 91
// Also used by the sample booking schedule (schedule.js).
export const CARRIERS = ['KLLM', 'Brannon Golden', 'Penske', 'Syfan', 'U S Citylink', 'Pickup']
export const CUSTOMERS =['US Foods', 'Vertical Cold', 'Decatur West', 'Green Valley', 'Gold Creek', 'Brakebush Bros','Pacific-Agri']
const DRIVERS = ['D. Brooks', 'L. Nguyen', 'C. Ramirez', 'T. Walker', 'A. Patel', 'K. Johnson', 'S. Miller', 'J. Lopez', 'M. Davis', 'R. Wilson']
const FUEL = ['1/4', '1/2', '3/4', 'Full']
// Check-ins by hour from 5 AM to 7 PM, busiest mid-morning.
const HOUR_WEIGHTS = [1, 2, 3, 4, 5, 5, 4, 4, 4, 4, 3, 3, 2, 1, 1]
// Trucks per day: [fewest, how many more at most], Sunday first.
const DAY_VOLUME = [[6, 5], [26, 8], [26, 8], [26, 8], [26, 8], [26, 8], [12, 5]]
// What a re-check fixed, by the check that failed.
const FIXES = {
  trailerClean: 'Swept and washed out, re-checked',
  odorFree: 'Aired out and washed, re-checked',
  palletsGood: 'Swapped the broken pallets, re-checked',
  packagingIntact: 'Re-wrapped the damaged cases, re-checked',
  loadSecured: 'Added load locks and straps, re-checked',
}

function seeded(seed) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// The minute of the day a truck arrives, busiest mid-morning.
function arrivalMinuteOf(random) {
  let r = random() * HOUR_WEIGHTS.reduce((a, b) => a + b, 0)
  let h = 0
  while (r > HOUR_WEIGHTS[h]) r -= HOUR_WEIGHTS[h++]
  return (5 + h) * 60 + Math.floor(random() * 60)
}
// Booked time minus arrival, in minutes. Most arrive around their booking (up to 10 min late or 25 min
// early); about 1 in 20 is 45 min – 2 h late, and a few come very early.
function bookingOffset(random) {
  const between = (a, b) => a + random() * (b - a)
  const r = random()
  return r < 0.05 ? -between(45, 120) : r < 0.08 ? between(45, 90) : between(-10, 25)
}

const pad = (n) => String(n).padStart(2, '0')
const hhmm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`
const MIN = 60000
// SAMPLE: the longest a pickup stays on site, from check-in to leaving (drop trailers can wait longer in the
// yard for a driver).
const PICKUP_MAX = 5 * 60 * MIN
const TECHNICIANS = ['J. Ortiz', 'M. Chen', 'A. Patel', 'D. Brooks', 'L. Nguyen']

// SAMPLE: a busy afternoon for the Shipping line-up. Every open dock gets a truck (some getting ready,
// some loading) and three more trucks wait with their order ready: two booked, one without a booking.
// Returns only the new visits, marked `sample` so "Remove sample data" takes them away too.
export function addBusyDocks(entries, now = Date.now()) {
  const busy = new Set(entries.filter((e) => !e.timeOut && e.dockDoor && !e.release?.toYard).map((e) => String(e.dockDoor)))
  const free = DOCKS.filter((d) => !busy.has(String(d)))
  const stamp = now.toString(36)
  let n = 0
  const truck = (arrivedAgo, carrier, customer, extra) => {
    const at = now - arrivedAgo * MIN
    const arrival = new Date(at)
    const i = ++n
    return {
      ...EMPTY_FORM,
      id: `sample-busy-${stamp}-${i}`,
      sample: true,
      createdAt: at,
      checkInStartedAt: at - 4 * MIN,
      dateIn: dayKey(arrival),
      timeIn: hhmm(arrival),
      gateIn: GATE,
      visitPurpose: ['Pickup'],
      truckName: carrier,
      trailerNumber: String(30000 + ((now / 1000 + i * 7919) % 60000 | 0)),
      truckerNameIn: DRIVERS[i % DRIVERS.length],
      driverPhone: `555-${300 + i}-${4100 + i * 37}`,
      guardOnDuty: 'R. Singh',
      reefer: 'Yes',
      tempSet: '34',
      tempActual: '34.2',
      fuelIn: '3/4',
      sealIntact: 'Yes',
      pickupNumber: `SO-5${3100 + i}`,
      customerPickupFor: customer,
      orderReadyBy: 'Shipping',
      ...extra,
    }
  }
  const booked = (minsAgo) => hhmm(new Date(Math.round((now - minsAgo * MIN) / (15 * MIN)) * 15 * MIN))
  const trailerCheck = (at) => ({ ...Object.fromEntries(TRAILER_CHECKS.map((c) => [c.name, 'Yes'])), precoolTemp: '-4', setPoint: '34', reeferRunning: 'Yes', technician: TECHNICIANS[0], inspector: 'R. Singh', result: 'Pass', issues: [], savedAt: at })
  // At each open dock: getting ready (5 min in), loading 15 min in, or loading 40 min in.
  const docked = free.map((d, i) => {
    const step = i % 3
    const assigned = now - [5, 25, 50][step] * MIN
    const loadAt = now - [0, 15, 40][step] * MIN
    return truck([30, 50, 75][step], CARRIERS[(i + 1) % 5], CUSTOMERS[i % CUSTOMERS.length], {
      appointmentTime: booked([25, 45, 70][step]),
      orderReadyAt: assigned - 6 * MIN,
      dockDoor: d,
      dockAssignedAt: assigned,
      ...(step > 0 && { trailerCheck: trailerCheck(loadAt - 2 * MIN), loadStartedAt: loadAt }),
    })
  })
  const waiting = [
    truck(45, 'Syfan', 'US Foods', { appointmentTime: booked(30), orderReadyAt: now - 25 * MIN }),
    truck(35, 'KLLM', 'Green Valley', { appointmentTime: booked(15), orderReadyAt: now - 18 * MIN }),
    truck(20, 'Penske', 'Gold Creek', { appointmentTime: booked(20), orderReadyAt: now - 6 * MIN }),
  ]
  return addSampleLoadSheets([...docked, ...waiting])
}

export function makeSampleEntries(now = Date.now()) {
  const random = seeded(20261027)
  const pick = (list) => list[Math.floor(random() * list.length)]
  const between = (a, b) => a + random() * (b - a)
  const guardAt = (ms) => (new Date(ms).getHours() >= 14 ? 'R. Singh' : random() < 0.55 ? 'M. Alvarez' : 'J. Carter')
  const arrivalMinute = () => arrivalMinuteOf(random)
  // What Shipping will give as the reason for a visit that runs long, when it is obvious (see below).
  const causeOf = new Map()

  const firstDay = new Date(now)
  firstDay.setHours(0, 0, 0, 0)
  firstDay.setDate(firstDay.getDate() - (DAYS - 1))

  const entries = []
  const doorFree = DOCKS.map(() => 0)
  // Bookings taken per day and hour: the booking rules allow PER_HOUR trucks an hour (appointments.js).
  const booked = new Map()
  let n = 0
  for (let d = 0; d < DAYS; d++) {
    const dayStart = new Date(firstDay)
    dayStart.setDate(dayStart.getDate() + d)
    const [fewest, more] = DAY_VOLUME[dayStart.getDay()]
    // SAMPLE "today in brief": today is the last day drawn, so changing its draws leaves the other days
    // as they were. Today has the usual number of trucks for its weekday, so it compares fairly with the
    // same weekday before; the one thing that goes wrong is Dock 4, slow because its crew is short-handed.
    // The same draws whatever the time, so the day stays put.
    const isToday = d === DAYS - 1
    const times = Array.from({ length: fewest + Math.floor(random() * more) }, arrivalMinute).sort((a, b) => a - b)
    // What goes wrong for a whole day, drawn once per day:
    // - about 1 day in 4, one dock is short a loader all day and loads about 70% slower (today it is Dock 4);
    // - about 1 day in 6, a dock leveler or forklift breaks during the day: the truck loading at that dock
    //   is stuck for 1–2.5 hours and the others queue for the remaining docks.
    const shortDock = isToday ? '4' : random() < 0.25 ? pick(DOCKS) : null
    const breakdown = !isToday && random() < 0.17 ? { dock: pick(DOCKS), at: dayStart.getTime() + between(7, 15) * 60 * MIN, mins: between(60, 150), hit: false } : null

    for (const minute of times) {
      const arrive = dayStart.getTime() + minute * MIN
      if (arrive > now) continue
      const r = random()
      const purpose = r < 0.8 ? 'Pickup' : 'Drop Trailer'
      const drop = purpose === 'Drop Trailer'
      const carrier = pick(CARRIERS)
      const reefer = random() < 0.6
      const sealBroken = random() < 0.02
      // A reefer now and then arrives 4–7° off its set point.
      const tempOff = reefer && random() < 0.03 ? (random() < 0.5 ? -1 : 1) * between(4, 7) : 0
      const arrival = new Date(arrive)
      const e = {
        ...EMPTY_FORM,
        id: `sample-${++n}`,
        sample: true,
        // Most check-ins are saved within minutes; now and then one is typed in later.
        createdAt: Math.min(now, arrive + Math.round((random() < 0.02 ? between(20, 90) : between(0, 4)) * MIN)),
        // An occasional check-in is corrected after saving.
        ...(random() < 0.04 && { edits: 1 }),
        dateIn: dayKey(arrival),
        timeIn: hhmm(arrival),
        gateIn: GATE,
        visitPurpose: [purpose],
        truckName: carrier,
        trailerNumber: random() < 0.7 ? String(10000 + Math.floor(random() * 89999)) : `${carrier.replace(/[^A-Z]/g, '').slice(0, 2)}-${1000 + Math.floor(random() * 8999)}`,
        truckerNameIn: pick(DRIVERS),
        driverPhone: `555-${100 + Math.floor(random() * 899)}-${1000 + Math.floor(random() * 8999)}`,
        guardOnDuty: guardAt(arrive),
        incomingSeals: String(400000 + Math.floor(random() * 99999)),
        sealIntact: sealBroken ? 'No' : 'Yes',
        reefer: reefer ? 'Yes' : 'No',
        tempSet: reefer ? '34' : '',
        tempActual: reefer ? (34 + (tempOff || between(-1.5, 1.5))).toFixed(1) : '',
        fuelIn: reefer ? pick(FUEL) : '',
        shipmentContents: sealBroken ? 'Seal broken on arrival · told Shipping' : tempOff ? 'Reefer off temp on arrival · told Shipping' : '',
      }
      // The guard started the check-in a few minutes before saving it (now and then it ran long). The
      // stage times vary with the visit number instead of new random draws, so the rest of the sample
      // stays the same.
      e.checkInStartedAt = e.createdAt - (3 + ((n * 7) % 5) + (n % 9 === 0 ? 4 : 0)) * MIN
      // Every visit is loaded for an order and booked.
      e.pickupNumber = `SO-${50000 + n}`
      e.customerPickupFor = pick(CUSTOMERS)
      // Every visit is booked (no walk-ins): pickups and drop trailers alike. A pickup books around when it
      // meant to come (it may then run early or late); a drop books the quarter hour nearest its arrival.
      {
        const offset = drop ? 0 : bookingOffset(random)
        const want = Math.round((minute + offset) / 15) * 15
        // The quarter hour it would have booked, or the nearest one in an hour with room, inside booking
        // hours, however far that is: the per-hour limit always holds. No random draws, so the rest of the
        // sample stays the same.
        const steps = [0]
        for (let d = 15; d <= 24 * 60; d += 15) steps.push(-d, d)
        const open = (m) => m >= FIRST_HOUR * 60 && m < (LAST_HOUR + 1) * 60 && (booked.get(`${e.dateIn} ${Math.floor(m / 60)}`) ?? 0) < PER_HOUR
        // A day with every slot taken (it doesn't happen in the sample) books the nearest quarter hour anyway.
        const appt = steps.map((d) => want + d).find(open) ?? Math.min(Math.max(want, FIRST_HOUR * 60), LAST_HOUR * 60 + 45)
        const key = `${e.dateIn} ${Math.floor(appt / 60)}`
        booked.set(key, (booked.get(key) ?? 0) + 1)
        e.appointmentTime = `${pad(Math.floor(appt / 60))}:${pad(appt % 60)}`
      }

      let depart
      // The reason Shipping will give if this visit runs long: a missing driver or a dock breakdown.
      let cause = ''
      {
        // Now and then the empty trailer or the finished load fails its check and is fixed and re-checked,
        // which holds the dock 15–30 min longer. The app keeps only the latest check, so a visit that
        // already moved on shows the passing re-check (with what was done); one still waiting shows the fail.
        const trailerFail = random() < 0.02 && pick(['trailerClean', 'odorFree'])
        const loadFail = random() < 0.04 && pick(['palletsGood', 'packagingIntact', 'loadSecured'])
        const trailerDelay = trailerFail ? between(15, 30) * MIN : 0
        const recheckDelay = loadFail ? between(15, 30) * MIN : 0
        // Shipping marks the order ready (the product is staged) and the dock board tells everyone at once:
        // for a pickup usually within 10 min of check-in, about 1 in 5 later; a dropped trailer's order can
        // wait longer, as no driver is waiting.
        const orderWait = drop ? between(20, 180) : random() < 0.2 ? between(12, 40) : between(2, 10)
        const orderReadyAt = Math.round(e.createdAt + orderWait * MIN)
        if (orderReadyAt <= now) Object.assign(e, { orderReadyAt, orderReadyBy: 'Shipping' })
        // Then it queues for the door that frees up first; Shipping assigns it from the board.
        let door = 0
        DOCKS.forEach((_, i) => {
          if (doorFree[i] < doorFree[door]) door = i
        })
        const dockAt = Math.max(orderReadyAt + between(3, 10) * MIN, doorFree[door])
        // The dock short a loader that day takes about 70% longer.
        const slowDoor = DOCKS[door] === shortDock
        // About 1 pickup in 16, the driver isn't at the truck when the dock is called (asleep, on a break),
        // so backing in starts 10–40 min late. That is on the carrier's side.
        const driverDelay = !drop && random() < 0.06 ? between(10, 40) * MIN : 0
        // About 1 load in 12 is held for a QA or USDA check (temperature, label, sample) before it can go.
        const qaHold = random() < 0.08 ? between(20, 60) * MIN : 0
        // Trailer check, loading and inspection at the dock.
        let work = between(38, 94) * (slowDoor ? 1.7 : 1) * MIN
        // Release: the inspector signs on the tablet and the bill of lading prints at once. It still runs
        // long now and then (about 1 in 7), and late in the day when the clerk is busy. Then the driver
        // checks out at the gate.
        const releaseMin = between(7, 13) + (random() < 0.14 ? between(10, 25) : 0) + (new Date(arrive).getHours() >= 14 ? between(0, 8) : 0)
        const toGate = between(3, 6) * MIN
        // A pickup is never on site longer than PICKUP_MAX: when the wait for a dock ran long, its time at
        // the dock is cut short (to no less than 38 min).
        if (!drop) work = Math.max(Math.min(work, arrive + PICKUP_MAX - (dockAt + driverDelay + trailerDelay + recheckDelay + qaHold + releaseMin * MIN + toGate)), 38 * MIN)
        // The day's breakdown hits the truck loading at that dock when it happens; it can stay past PICKUP_MAX.
        if (driverDelay) cause = 'driverwait'
        const start = dockAt + driverDelay
        if (breakdown && !breakdown.hit && DOCKS[door] === breakdown.dock && start <= breakdown.at && start + trailerDelay + work > breakdown.at) {
          breakdown.hit = true
          work += breakdown.mins * MIN
          cause = 'equipment'
        }
        if (dockAt <= now) {
          e.dockDoor = DOCKS[door]
          e.dockAssignedAt = Math.round(dockAt)
        }
        // Everything at a dock is inspected (and now and then held), then released.
        const firstInspectAt = Math.round(start + trailerDelay + work)
        const inspectedAt = Math.round(firstInspectAt + recheckDelay + qaHold)
        const pickupReleaseAt = Math.round(inspectedAt + releaseMin * MIN)
        // A pickup leaves through the gate; a dropped trailer is released to the yard a few minutes after
        // it passes, which frees the dock, and is hooked by a driver a few hours later (now and then overnight).
        const pickupDepart = Math.round(pickupReleaseAt + toGate)
        const yardAt = Math.round(inspectedAt + between(4, 10) * MIN)
        // A driver hooks a loaded drop trailer 1-5 h after it's parked; now and then it waits overnight (8-14 h).
        depart = drop ? yardAt + Math.round((random() < 0.06 ? between(8, 14) : between(1, 5)) * 60) * MIN : pickupDepart
        doorFree[door] = drop ? yardAt : pickupDepart
        // Loading & Inspection's "Loading started / finished": a short pre-load, then loading, then the
        // inspection (each now and then running long).
        // The dock technician who checks and loads the trailer (picked without random() so the rest of the sample stays the same).
        const technician = TECHNICIANS[(n * 7) % TECHNICIANS.length]
        const firstTrailerAt = Math.round(start + (2 + ((n * 5) % 9)) * MIN)
        const loadStartedAt = Math.round(firstTrailerAt + 2 * MIN + trailerDelay)
        const loadFinishedAt = Math.round(firstInspectAt - (9 + ((n * 3) % 9)) * MIN)
        if (loadFinishedAt > loadStartedAt + 5 * MIN) {
          // The empty trailer is checked just before loading starts (re-checked after a fail).
          const trailerAt = loadStartedAt - 2 * MIN
          const failedNow = trailerFail && trailerAt > now
          if (firstTrailerAt <= now) {
            const failed = TRAILER_CHECKS.find((c) => c.name === trailerFail)
            e.trailerCheck = {
              ...Object.fromEntries(TRAILER_CHECKS.map((c) => [c.name, 'Yes'])),
              ...(failedNow && { [trailerFail]: 'No' }),
              precoolTemp: String(-2 - (n % 6)),
              setPoint: e.tempSet || '-10',
              reeferRunning: 'Yes',
              technician,
              inspector: guardAt(failedNow ? firstTrailerAt : trailerAt),
              result: failedNow ? 'Fail' : 'Pass',
              issues: failedNow ? [`${failed.label}: No`] : [],
              ...(trailerFail && !failedNow && { correctiveAction: FIXES[trailerFail] }),
              savedAt: failedNow ? firstTrailerAt : trailerAt,
            }
          }
          if (loadStartedAt <= now) e.loadStartedAt = loadStartedAt
          if (loadFinishedAt <= now) e.loadFinishedAt = loadFinishedAt
          // SAMPLE: Shipping noted why Dock 4's loads ran long today.
          if (isToday && slowDoor && loadStartedAt <= now) e.delayReason = { id: 'crew', by: 'Shipping', at: Math.min(now, loadFinishedAt) }
        }
        const failedNow = loadFail && inspectedAt > now
        if (firstInspectAt <= now) {
          const failed = LOAD_CHECKS.find((c) => c.name === loadFail)
          const at = failedNow ? firstInspectAt : inspectedAt
          // A seal goes on only when the load passes (the draw stays, so the rest of the sample doesn't shift).
          const seal = String(700000 + Math.floor(random() * 99999))
          e.loadingInspection = {
            ...Object.fromEntries(CHECK_NAMES.map((name) => [name, 'Yes'])),
            ...(failedNow && { [loadFail]: 'No' }),
            precoolTemp: e.trailerCheck?.precoolTemp ?? '',
            reeferRunning: 'Yes',
            trailerCheckedAt: e.trailerCheck?.savedAt,
            result: failedNow ? 'Fail' : 'Pass',
            issues: failedNow ? [`${failed.label}: No`] : [],
            correctiveAction: loadFail && !failedNow ? FIXES[loadFail] : '',
            inspectedAt: at,
            savedAt: at,
            palletsLoaded: String(18 + Math.floor(random() * 8)),
            technician,
            inspector: guardAt(at),
            sealApplied: failedNow ? '' : seal,
          }
        }
        if (inspectedAt <= now) {
          const releasedAt = drop ? yardAt : pickupReleaseAt
          if (releasedAt <= now) {
            e.release = {
              releasedAt,
              releasedBy: e.loadingInspection.inspector,
              paperwork: true,
              orderNo: e.pickupNumber ?? '',
              seal: e.loadingInspection.sealApplied,
              note: '',
              // Parking spots taken by loaded trailers still waiting for a hook are skipped.
              ...(drop && { toYard: true, spot: String(1 + ((n * 3) % 10)) }),
            }
          }
        }
      }

      if (depart <= now) {
        const out = new Date(depart)
        Object.assign(e, {
          dateOut: dayKey(out),
          timeOut: hhmm(out),
          gateOut: GATE,
          guardOut: guardAt(depart),
          truckerNameOut: drop ? pick(DRIVERS) : e.truckerNameIn,
          outgoingSeals: e.loadingInspection?.sealApplied ?? '',
          fuelOut: reefer ? pick(FUEL) : '',
          // The guard's check-out took a few minutes.
          checkOutStartedAt: depart - (2 + ((n * 3) % 5)) * MIN,
          checkedOutAt: depart,
        })
        // The gate checks the seal on anything that was released with one; now and then it differs.
        if (e.release?.seal) {
          const mismatch = random() < 0.02
          e.sealConfirmed = mismatch ? 'No' : 'Yes'
          if (mismatch) e.sealNote = `Seal on trailer reads ${700000 + Math.floor(random() * 99999)}`
        }
      }
      entries.push(e)
      if (cause) causeOf.set(e, cause)
    }
  }
  // So the boards show a live Re-check: if no truck on site is failing, the latest one waiting for its
  // release fails its load inspection instead.
  if (!entries.some((e) => !e.timeOut && e.loadingInspection?.result === 'Fail')) {
    const e = entries.filter((x) => !x.timeOut && x.loadingInspection && !x.release).at(-1)
    if (e) {
      const failed = LOAD_CHECKS.find((c) => c.name === 'loadSecured')
      Object.assign(e.loadingInspection, { [failed.name]: 'No', result: 'Fail', issues: [`${failed.label}: No`], correctiveAction: '', sealApplied: '' })
    }
  }
  // No two loaded trailers waiting in the yard share a parking spot.
  const used = new Set()
  for (const e of entries.filter((x) => !x.timeOut && x.release?.toYard)) {
    let spot = Number(e.release.spot)
    while (used.has(String(spot))) spot = (spot % 10) + 1
    e.release.spot = String(spot)
    used.add(e.release.spot)
  }
  // SAMPLE: two free docks for Shipping to assign. The day above hands each dock to the next truck the
  // moment it frees up, so there is never a free dock while a truck waits. Here the two pickups that got a
  // dock most recently (not yet inspected, Dock 4 left alone) go back to "order ready, no dock yet".
  const unassign = entries
    .filter((e) => !e.timeOut && e.dockDoor && e.dockDoor !== '4' && e.orderReadyAt && e.visitPurpose[0] === 'Pickup' && !e.loadingInspection && !e.release)
    .sort((a, b) => Number(!!a.trailerCheck) - Number(!!b.trailerCheck) || b.dockAssignedAt - a.dockAssignedAt)
    .slice(0, 2)
  for (const e of unassign) {
    for (const k of ['dockDoor', 'dockAssignedAt', 'trailerCheck', 'loadStartedAt', 'loadFinishedAt']) delete e[k]
  }
  // A load sheet on every visit (SAMPLE), and a delay reason on past pickups over 2 hours.
  addSampleLoadSheets(entries)
  // SAMPLE: today's problems for Shipping's Alerts panel, so each kind shows up.
  const here = entries.filter((e) => !e.timeOut && e.dateIn === dayKey(new Date(now)))
  // MISSING SEAL/DOC: one trailer that passed inspection, waiting for release, has no seal number yet. If
  // none is waiting, a loaded trailer at its dock that wasn't inspected yet passes its inspection now,
  // with the seal left blank.
  let unsealed = here.find((e) => e.loadingInspection?.result === 'Pass' && !e.release)
  if (!unsealed) {
    unsealed = here.find((e) => e.dockDoor && e.loadFinishedAt && !e.loadingInspection && !e.release && e.loadFinishedAt + 12 * MIN <= now)
    if (unsealed) {
      const at = unsealed.loadFinishedAt + 12 * MIN
      unsealed.loadingInspection = {
        ...Object.fromEntries(CHECK_NAMES.map((name) => [name, 'Yes'])),
        precoolTemp: unsealed.trailerCheck?.precoolTemp ?? '',
        reeferRunning: 'Yes',
        trailerCheckedAt: unsealed.trailerCheck?.savedAt,
        result: 'Pass',
        issues: [],
        correctiveAction: '',
        inspectedAt: at,
        savedAt: at,
        palletsLoaded: String(unsealed.loadSheet?.pallets ?? 22),
        technician: unsealed.trailerCheck?.technician ?? TECHNICIANS[0],
        inspector: new Date(at).getHours() >= 14 ? 'R. Singh' : 'M. Alvarez',
      }
    }
  }
  // Else a pickup released but still at its dock (it holds the dock until it checks out) goes back to
  // waiting for its release.
  if (!unsealed) {
    unsealed = here.find((e) => e.loadingInspection?.result === 'Pass' && e.release && !e.release.toYard && e.dockDoor)
    if (unsealed) delete unsealed.release
  }
  if (unsealed) unsealed.loadingInspection.sealApplied = ''
  // TEMP: another loaded trailer still at its dock (fresh if there is one) read warm (above 40 °F).
  const warm = here
    .filter((e) => e !== unsealed && e.loadFinishedAt && !e.release && e.loadSheet)
    .sort((a, b) => (b.loadSheet.kind === 'Fresh') - (a.loadSheet.kind === 'Fresh') || b.loadFinishedAt - a.loadFinishedAt)[0]
  if (warm) warm.loadSheet.boxTemp = 42.4
  // DETENTION: the pickup that has been here longest arrived on its booked time (so the carrier can charge)
  // and, if it hasn't been here 2 h 25 m, arrived that much earlier and waited longer for its order. Only
  // its check-in moves; its order, dock and loading times stay as they were.
  const longest = here
    .filter((e) => e !== unsealed && e !== warm && !(e.visitPurpose ?? []).includes('Drop Trailer') && e.timeIn)
    .sort((a, b) => arrivalMs(a) - arrivalMs(b))[0]
  if (longest) {
    const shift = Math.max(0, 145 * MIN - (now - arrivalMs(longest)))
    const arrive = arrivalMs(longest) - shift
    if (dayKey(new Date(arrive)) === longest.dateIn) {
      longest.timeIn = hhmm(new Date(arrive))
      longest.createdAt -= shift
      longest.checkInStartedAt -= shift
      // Booked on the nearest quarter hour, so it arrived on time.
      const q = new Date(Math.round(arrive / (15 * MIN)) * 15 * MIN)
      longest.appointmentTime = `${pad(q.getHours())}:${pad(q.getMinutes())}`
    }
  }
  // DROP DUE: empty drop trailers waiting for a dock get a booked pickup time soon (until bookings carry it).
  here
    .filter((e) => (e.visitPurpose ?? []).includes('Drop Trailer') && !e.dockDoor && !e.release)
    .slice(0, 2)
    .forEach((e, i) => {
      e.dropPickupAt = Math.ceil((now + (i ? 80 : 50) * MIN) / (15 * MIN)) * 15 * MIN
    })
  // SHIPPED OVER: one pickup that left today arrived on its booked time and stayed 2 h 25 m, so Today's
  // loads shows a shipped load that ran past its free time. Only its check-in moves, as above.
  const shippedOver = entries
    .filter((e) => e.timeOut && e.dateIn === dayKey(new Date(now)) && !(e.visitPurpose ?? []).includes('Drop Trailer') && e.timeIn && e.appointmentTime)
    .sort((a, b) => departureMs(b) - arrivalMs(b) - (departureMs(a) - arrivalMs(a)))[0]
  if (shippedOver) {
    const shift = Math.max(0, 145 * MIN - (departureMs(shippedOver) - arrivalMs(shippedOver)))
    const arrive = arrivalMs(shippedOver) - shift
    if (dayKey(new Date(arrive)) === shippedOver.dateIn) {
      shippedOver.timeIn = hhmm(new Date(arrive))
      shippedOver.createdAt -= shift
      shippedOver.checkInStartedAt -= shift
      const q = new Date(Math.round(arrive / (15 * MIN)) * 15 * MIN)
      shippedOver.appointmentTime = `${pad(q.getHours())}:${pad(q.getMinutes())}`
    }
  }
  // NO WALK-INS: every visit is booked when it is made (above). Any sample truck still without a booking is
  // booked on the quarter hour nearest its arrival.
  for (const e of entries) {
    if (e.appointmentTime || !e.timeIn) continue
    const q = new Date(Math.round(arrivalMs(e) / (15 * MIN)) * 15 * MIN)
    if (dayKey(q) === e.dateIn) e.appointmentTime = `${pad(q.getHours())}:${pad(q.getMinutes())}`
  }
  // BOOKING LIMIT: the steps above move a few check-ins and their bookings, which can put an hour over
  // PER_HOUR. The extra bookings in such an hour move to the nearest quarter hour with room (the trucks
  // those steps set up keep theirs).
  // Today's schedule also books one truck that is late (about 40 minutes ago) and one no-show (about 2 1/2
  // hours ago, schedule.js). The hours they fall in keep one slot free for them.
  {
    const today = dayKey(new Date(now))
    const hourAgo = (m) => `${today} ${pad(new Date(now - m * MIN).getHours())}`
    const reserved = new Set([hourAgo(40), hourAgo(150)])
    const capOf = (k) => (reserved.has(k) ? PER_HOUR - 1 : PER_HOUR)
    const keep = new Set([longest, shippedOver].filter(Boolean))
    const hourKey = (e) => `${e.dateIn} ${e.appointmentTime.slice(0, 2)}`
    const count = new Map()
    for (const e of entries) if (e.appointmentTime) count.set(hourKey(e), (count.get(hourKey(e)) ?? 0) + 1)
    const toMin = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))
    const over = entries
      .filter((e) => e.appointmentTime && count.get(hourKey(e)) > capOf(hourKey(e)) && !keep.has(e))
      .sort((a, b) => Number(!!b.timeOut) - Number(!!a.timeOut))
    for (const e of over) {
      if (count.get(hourKey(e)) <= capOf(hourKey(e))) continue
      const from = toMin(e.appointmentTime)
      let to = null
      for (let d = 15; d <= 24 * 60 && to == null; d += 15) {
        for (const m of [from - d, from + d]) {
          if (m >= FIRST_HOUR * 60 && m < (LAST_HOUR + 1) * 60 && (count.get(`${e.dateIn} ${pad(Math.floor(m / 60))}`) ?? 0) < capOf(`${e.dateIn} ${pad(Math.floor(m / 60))}`)) {
            to = m
            break
          }
        }
      }
      if (to == null) continue
      count.set(hourKey(e), count.get(hourKey(e)) - 1)
      e.appointmentTime = `${pad(Math.floor(to / 60))}:${pad(to % 60)}`
      count.set(hourKey(e), (count.get(hourKey(e)) ?? 0) + 1)
    }
  }
  // BOL: Shipping ticked "BOL printed and signed" on every load that was released or has left, a few
  // minutes before the release, so their release checklist is complete.
  for (const e of entries) {
    if (e.bol || !(e.release?.releasedAt || e.timeOut)) continue
    e.bol = { signed: true, by: 'Shipping', at: (e.release?.releasedAt ?? departureMs(e)) - 4 * MIN }
  }
  // A pickup over 2 hours held up by a breakdown or a missing driver gets that reason; the rest get the
  // reason suggested from the step that ran over most.
  for (const [e, id] of causeOf) {
    if (!e.timeOut || e.delayReason) continue
    const left = e.checkedOutAt ?? departureMs(e)
    if (left - arrivalMs(e) > 120 * MIN) e.delayReason = { id, by: 'Shipping', at: left }
  }
  addSampleReasons(entries)
  // A busy shift misses a reason now and then: every 20th is left out, so no week has a perfect record.
  let kept = 0
  for (const e of entries) if (e.delayReason && ++kept % 20 === 0) delete e.delayReason
  // Newest first, like the log.
  return entries.reverse()
}
