import { useEffect, useMemo, useRef, useState } from 'react'
import CheckInForm from './components/CheckInForm'
import CheckOutPage from './components/CheckOutPage'
import GuardOnDuty, { GuardStart, recentGuards } from './components/GuardOnDuty'
import { clock12, dayKey, departureMs } from './time'
import EntryLog from './components/EntryLog'
import ShippingPage from './components/ShippingPage'
import { phaseOf } from './components/Dashboard'
import { DockWork } from './components/dock/DockWork'
import Messages from './components/Messages'
import TodayBrief from './components/TodayBrief'
// The Overview: carrier waiting charges (the approved mockup); the older truck turnaround overview stays in components/Overview.jsx.
import Overview from './components/WaitingOverview'
import Analytics from './components/Analytics'
import { addBusyDocks, makeSampleEntries } from './sampleData'
import { makeSampleSchedule } from './schedule'
import { APPT_KEY, loadAppointments, makeSampleAppointments } from './appointments'
import { dayLabel } from './components/shipping/appointments'
import { freshCheckIn } from './gateForm'
import { GateBar, InPicker, OutPicker, PanelBack, notBookedStart } from './components/gate/GateHome'
import { reasonById } from './delayReasons'
import { GATE } from './formConfig'
import { awaitingRelease, checkOutBlock, isReleased } from './handoff'
import { Icon } from './icons'
import { useGateBeat } from './gateHeartbeat'
import * as ui from './ui'

const STORAGE_KEY = 'guard-load-log'
// Today's bookings Shipping cancelled or moved (Coming up today).
const CANCELLED_KEY = 'booking-cancelled'
const EVENTS_KEY = 'gate-events'
// The guard on duty, set at the start of each day on the Gate and kept on this device: { name, day }.
const GUARD_KEY = 'guard-on-duty'

const TABS = [
  { id: 'gate', label: 'Gate', icon: 'gate' },
  { id: 'shipping', label: 'Shipping', icon: 'shipping' },
  { id: 'docks', label: 'Loading & Inspection', icon: 'dock' },
  { id: 'analytics', label: 'Overview', icon: 'overview' },
  { id: 'insights', label: 'Insights', icon: 'speed' },
]

const timeNow = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

function loadEntries() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? []
    // Older entries stored a single `loadType`; convert to the `visitPurpose` list.
    // There is one gate: entries from before (no gate, or Gate 1 in / Gate 2 out) came in and, if
    // departed, went out through it.
    // The plant has no deliveries: older visits saved as Delivery count as pickups.
    return saved.map(({ loadType, ...e }) => ({
      ...e,
      visitPurpose: [...new Set((e.visitPurpose ?? (loadType ? [loadType] : [])).map((p) => (p === 'Delivery' ? 'Pickup' : p)))],
      gateIn: GATE,
      gateOut: e.timeOut ? GATE : '',
    }))
  } catch {
    return []
  }
}

export default function App() {
  const [entries, setEntries] = useState(loadEntries)
  // Check in's column: null shows the booking list; { initial, booking, key } opens the form (`initial` a
  // saved entry when correcting one, else the starting answers; `booking` when it came from the schedule).
  const [checkIn, setCheckIn] = useState(null)
  const editing = checkIn?.initial?.id ? checkIn.initial : null
  const openCheckIn = (initial, booking) => setCheckIn({ initial, booking, key: Date.now() })
  const [notice, setNotice] = useState('')
  const [storageError, setStorageError] = useState(false)
  const [clock, setClock] = useState(timeNow)
  // A link with ?tab=insights (Insights' shareable views) opens on Insights; otherwise the Gate.
  const [tab, setTab] = useState(() => (new URLSearchParams(window.location.search).get('tab') === 'insights' ? 'insights' : 'gate'))
  // The Gate shows Check in and Check out side by side. `leaving`: the truck open in Check out (none = the
  // list of trucks leaving).
  const [leaving, setLeaving] = useState(null)
  // The guard on duty and the day they were set; only today's counts, so the first guard of each day
  // has to enter it (also at midnight with the app open — the clock re-renders every 15 s).
  const [guardSet, setGuardSet] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(GUARD_KEY))
      return { name: saved?.name ?? '', day: saved?.day ?? '' }
    } catch {
      return { name: '', day: '' }
    }
  })
  const guard = guardSet.day === dayKey(new Date()) ? guardSet.name : ''
  const changeGuard = (name) => {
    const next = { name, day: dayKey(new Date()) }
    setGuardSet(next)
    try {
      localStorage.setItem(GUARD_KEY, JSON.stringify(next))
    } catch {
      // The name still applies for this session.
    }
  }

  // `now` moves with the clock, for the Gate's "in 30m" / "40m late".
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const t = setInterval(() => {
      setClock(timeNow())
      setNow(Date.now())
    }, 15000)
    return () => clearInterval(t)
  }, [])
  // The Gate's heartbeat for Shipping's sync badge. One device for now, so it beats while the app is open
  // on any tab (it stands in for the guard tablet feed; see gateHeartbeat.js).
  useGateBeat()

  // SAMPLE: Shipping ticked "BOL printed and signed" on every sample load that was released or has left,
  // including sample trucks released or checked out after the sample was loaded, and a sample already saved
  // on this device. Real loads are never ticked for Shipping: a missing tick on one is a real miss.
  useEffect(() => {
    const due = (e) => e.sample && !e.bol?.signed && (e.release?.releasedAt || e.timeOut)
    if (!entries.some(due)) return
    setEntries((list) =>
      list.map((e) => {
        if (!due(e)) return e
        const at = e.release?.releasedAt ?? departureMs(e)
        return { ...e, bol: { signed: true, by: 'Shipping', at: (Number.isFinite(at) ? at : Date.now()) - 4 * 60000 } }
      }),
    )
  }, [entries])

  // Today's bookings (SAMPLE, schedule.js), built once per day and per number of entries so the Gate and
  // Shipping see the same list; a new check-in (one more entry) moves its booking to arrived.
  const today = dayKey(new Date(now))
  // Bookings Shipping cancelled (or moved with Reschedule), kept on this device:
  // { [booking id]: { orderNo, day, reason, note, at } }. They drop out of today's list for the Gate and
  // Shipping alike.
  const [cancelledBookings, setCancelledBookings] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CANCELLED_KEY)) ?? {}
    } catch {
      return {}
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(CANCELLED_KEY, JSON.stringify(cancelledBookings))
    } catch {
      // Kept in memory for this session.
    }
  }, [cancelledBookings])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const madeSchedule = useMemo(() => makeSampleSchedule(entries, Date.now()), [today, entries.length])
  const schedule = useMemo(() => madeSchedule.filter((a) => !cancelledBookings[a.id]), [madeSchedule, cancelledBookings])

  // The header's height as --header-h, so things pinned below it (the Overview sidebar) start exactly
  // where it ends, even when its contents wrap.
  const headerRef = useRef(null)
  useEffect(() => {
    const el = headerRef.current
    if (!el) return
    const set = () => document.documentElement.style.setProperty('--header-h', `${el.offsetHeight}px`)
    set()
    const ro = new ResizeObserver(set)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
      setStorageError(false)
    } catch {
      // Usually the storage quota is full (photos are large); entries stay in memory for this session.
      setStorageError(true)
    }
  }, [entries])
  // A Gate open in another browser tab saves its check-ins and check-outs here too: take them in, so
  // Shipping's Gate activity (and the rest) update without a refresh. The browser only tells other tabs,
  // and only when the saved text changed, so this never loops.
  useEffect(() => {
    const onStorage = (ev) => {
      if (ev.key !== STORAGE_KEY || ev.newValue == null) return
      try {
        setEntries(JSON.parse(ev.newValue))
      } catch {
        // A half-written value: the next save brings it in.
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Pickups booked ahead in Shipping → Appointments (appointments.js), kept in this browser.
  const [appointments, setAppointments] = useState(loadAppointments)
  useEffect(() => {
    try {
      localStorage.setItem(APPT_KEY, JSON.stringify(appointments))
    } catch {
      // Kept in memory for this session.
    }
  }, [appointments])
  const apptWithUndo = (next, text) => {
    const before = appointments
    setAppointments(next)
    setNotice({
      text,
      undo: () => {
        setAppointments(before)
        setNotice('Undone')
      },
    })
  }
  const handleBook = (a) =>
    apptWithUndo(
      [...appointments, { ...a, id: `appt-${Date.now().toString(36)}`, bookedAt: Date.now() }],
      `${a.orderNo} booked for ${a.carrier === 'Pickup' ? a.customer : a.carrier} · ${dayLabel(a.day)}, ${clock12(a.time)}`,
    )
  const handleMoveAppt = (a, day, time) =>
    apptWithUndo(
      appointments.map((x) => (x.id === a.id ? { ...x, day, time } : x)),
      `${a.orderNo} moved to ${dayLabel(day)}, ${clock12(time)}`,
    )
  const handleCancelAppt = (a) =>
    apptWithUndo(
      appointments.filter((x) => x.id !== a.id),
      `Booking for ${a.orderNo} on ${dayLabel(a.day)} cancelled`,
    )
  // Shipping → Coming up today: cancel one of today's bookings with a reason. A booking made in Book
  // appointment leaves the appointments; one from the day's schedule is marked cancelled. One Undo puts it
  // back either way. `moved` (Reschedule) books the new time in the same step.
  const cancelBooking = (b, reason, note, moved) => {
    const day = dayKey(new Date(b.ms))
    const beforeAppts = appointments
    const beforeCancelled = cancelledBookings
    const own = b.appointment ? appointments.find((x) => x.day === day && x.orderNo === b.orderNo) : null
    let next = own ? appointments.filter((x) => x !== own) : appointments
    if (moved) next = [...next, { ...moved, id: `appt-${Date.now().toString(36)}`, bookedAt: Date.now() }]
    setAppointments(next)
    if (!own) setCancelledBookings((m) => ({ ...m, [b.id]: { orderNo: b.orderNo, day, reason, note: note || '', at: Date.now(), by: 'Shipping' } }))
    setNotice({
      text: moved ? `${b.orderNo} moved to ${dayLabel(moved.day)}, ${clock12(moved.time)}` : `Booking for ${b.orderNo} cancelled: ${reason}`,
      undo: () => {
        setAppointments(beforeAppts)
        setCancelledBookings(beforeCancelled)
        setNotice('Undone')
      },
    })
  }
  const handleCancelBooking = (b, reason, note) => cancelBooking(b, reason, note)
  const handleReschedule = (b, a) => cancelBooking(b, 'Rescheduled', `Moved to ${dayLabel(a.day)}, ${clock12(a.time)}`, a)

  // A notice is a string, or { text, undo } for a one-tap action that can be taken back. With Undo it
  // stays 8 seconds, otherwise 3.
  // `note` is a second, smaller line and `link` ({ href, label, icon }) a button that opens another app
  // (Text driver). A notice with a link stays 20 seconds, so there is time to use it.
  const noticeText = typeof notice === 'string' ? notice : notice?.text
  const noticeUndo = typeof notice === 'object' ? notice?.undo : null
  const noticeNote = typeof notice === 'object' ? notice?.note : null
  const noticeLink = typeof notice === 'object' ? notice?.link : null
  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(''), noticeLink ? 20000 : noticeUndo ? 8000 : 3000)
    return () => clearTimeout(t)
  }, [notice, noticeUndo, noticeLink])
  // Applies `change` to one entry and shows `text` with an Undo that puts the entry back exactly as it was.
  const changeWithUndo = (id, change, text, extra) => {
    const before = entries.find((e) => e.id === id)
    setEntries((list) => list.map((e) => (e.id === id ? change(e) : e)))
    setNotice({
      ...extra,
      text,
      undo: before
        ? () => {
            setEntries((list) => list.map((e) => (e.id === id ? before : e)))
            setNotice('Undone')
          }
        : null,
    })
  }

  // Gate events the Overview's Data Quality section counts; today only check-outs blocked because
  // the truck wasn't inspected or released. Kept in this browser beside the entries.
  const [gateEvents, setGateEvents] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(EVENTS_KEY)) ?? []
    } catch {
      return []
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(EVENTS_KEY, JSON.stringify(gateEvents))
    } catch {
      // Only the Overview counts these; losing them doesn't affect the gate log.
    }
  }, [gateEvents])

  // `mode`: 'in' (Check In, new or a correction) or 'out' (Check Out, or a correction to a departure).
  const handleSave = (form, mode) => {
    if (form.id) {
      const opened = mode === 'out' ? leaving : editing
      const checkedOut = mode === 'out' && !opened?.timeOut
      // Anything but a first check-out is a correction to a saved entry; the Overview counts them.
      setEntries((list) =>
        list.map((e) =>
          e.id === form.id
            ? { ...form, updatedAt: Date.now(), ...(!checkedOut && { edits: (e.edits ?? 0) + 1, editedAt: Date.now(), editedBy: 'Gate' }) }
            : e,
        ),
      )
      if (mode === 'out') setLeaving(null)
      else setCheckIn(null)
      setNotice(checkedOut ? `Checked out trailer ${form.trailerNumber}, ${form.truckName}` : `Updated entry for ${form.truckName}`)
    } else {
      // Back to the booking list, ready for the next truck.
      setEntries((list) => [{ ...form, id: crypto.randomUUID(), createdAt: Date.now() }, ...list])
      setCheckIn(null)
      setNotice(`Checked in trailer ${form.trailerNumber}, ${form.truckName}`)
    }
  }

  const openGate = (mode, entry) => {
    if (mode === 'out') setLeaving(entry)
    else openCheckIn(entry)
    setTab('gate')
    // Scroll to the column it opened in (Check Out comes first on narrow screens, beside Check In on wide ones).
    requestAnimationFrame(() => document.getElementById(mode === 'out' ? 'gate-out' : 'gate-in')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
  const handleEdit = (entry) => openGate('in', entry)
  // "Open in Insights" from Shipping: Insights reads its section from the address when it opens.
  // Records → "Replay this day": the Overview's Yard map, replaying that day.
  const [replayRequest, setReplayRequest] = useState(null)
  const openReplay = (day) => {
    setReplayRequest({ day, key: Date.now() })
    setTab('analytics')
    window.scrollTo({ top: 0 })
  }
  const openInsights = (section) => {
    try {
      window.history.replaceState(null, '', `${window.location.pathname}?tab=insights&s=${section}`)
    } catch {
      // Insights still opens, on its first section.
    }
    setTab('insights')
    window.scrollTo({ top: 0 })
  }
  const handleCheckOut = (entry) => {
    // A guard opening a truck that can't leave yet is a mistake the system stopped.
    if (checkOutBlock(entry)) setGateEvents((list) => [...list, { type: 'blocked', id: entry.id, at: Date.now() }])
    openGate('out', entry)
  }

  // Shipping's correction from the View entry pop-up: only the changed check-in details, counted as an edit.
  const handleShippingEdit = (id, changes) => {
    const now = Date.now()
    setEntries((list) => list.map((e) => (e.id === id ? { ...e, ...changes, updatedAt: now, edits: (e.edits ?? 0) + 1, editedAt: now, editedBy: 'Shipping' } : e)))
    const entry = entries.find((e) => e.id === id)
    setNotice(`Updated entry for trailer ${changes.trailerNumber ?? entry?.trailerNumber ?? ''}`)
  }

  // Shipping marks a waiting truck's order ready (the product is staged); only then can it get a dock.
  const handleOrderReady = (id) => {
    const entry = entries.find((e) => e.id === id)
    changeWithUndo(
      id,
      (e) => ({ ...e, orderReadyAt: Date.now(), orderReadyBy: 'Shipping' }),
      `${entry?.pickupNumber ? `Order ${entry.pickupNumber}` : 'Order'} marked ready, trailer ${entry?.trailerNumber ?? ''} can get a dock`,
    )
  }

  const handleAssignDock = (id, dockDoor) => {
    const entry = entries.find((e) => e.id === id)
    // Tell the driver: a text with the dock, ready to send from the device's messaging app.
    const phone = (entry?.driverPhone ?? '').replace(/[^\d+]/g, '')
    const msg = `Trailer ${entry?.trailerNumber ?? ''}: please go to Dock ${dockDoor} now.`
    changeWithUndo(
      id,
      (e) => ({ ...e, dockDoor, dockAssignedAt: Date.now() }),
      `Dock ${dockDoor} assigned to trailer ${entry?.trailerNumber ?? ''}`,
      phone
        ? { note: `Driver ${entry?.truckerNameIn || entry?.truckerName || ''}, ${entry?.driverPhone}`.replace(/\s+/g, ' ').trim(), link: { href: `sms:${phone}?body=${encodeURIComponent(msg)}`, label: 'Text driver', icon: 'messages' } }
        : { note: 'No driver phone number recorded at check-in. Tell the driver by radio or at the gate.' },
    )
  }

  // The Selected load panel's "BOL printed and signed" tick, saved as bol: { signed, by, at } (untick removes it).
  const handleBol = (id, signed) => {
    const entry = entries.find((e) => e.id === id)
    changeWithUndo(
      id,
      (e) => ({ ...e, bol: signed ? { signed: true, by: 'Shipping', at: Date.now() } : undefined }),
      `BOL ${signed ? 'marked printed and signed' : 'tick removed'} for trailer ${entry?.trailerNumber ?? ''}`,
    )
  }

  // Shipping's reason for a long stay (delayReasons.js), saved as { id, by, at }.
  // `id` may be a list (Alerts' NO DOCK FREE row logs one reason on every truck waiting for a dock), with
  // one notice and one Undo for all of them.
  const handleDelayReason = (id, reasonId) => {
    if (Array.isArray(id)) {
      const ids = new Set(id)
      const before = entries.filter((e) => ids.has(e.id))
      const reason = { id: reasonId, by: 'Shipping', at: Date.now() }
      setEntries((list) => list.map((e) => (ids.has(e.id) ? { ...e, delayReason: reason } : e)))
      setNotice({
        text: `Reason saved for ${before.length} trailer${before.length === 1 ? '' : 's'}: ${reasonById(reasonId)?.label ?? reasonId}`,
        undo: () => {
          const old = new Map(before.map((e) => [e.id, e]))
          setEntries((list) => list.map((e) => old.get(e.id) ?? e))
          setNotice('Undone')
        },
      })
      return
    }
    const entry = entries.find((e) => e.id === id)
    changeWithUndo(
      id,
      (e) => ({ ...e, delayReason: { id: reasonId, by: 'Shipping', at: Date.now() } }),
      `Reason saved for trailer ${entry?.trailerNumber ?? ''}: ${reasonById(reasonId)?.label ?? reasonId}`,
    )
  }

  // Loading & Inspection's "Loading started" / "Loading finished": `patch` is { loadStartedAt } or { loadFinishedAt }.
  const handleLoading = (id, patch) => {
    setEntries((list) => list.map((e) => (e.id === id ? { ...e, ...patch } : e)))
    const entry = entries.find((e) => e.id === id)
    setNotice(`Trailer ${entry?.trailerNumber ?? ''}: loading ${patch.loadStartedAt ? 'started' : 'finished'}`)
  }

  // Loading & Inspection's trailer check, done on the empty trailer before loading. A pass lets the dock
  // start loading; a fail stays on the dock card until the trailer is re-checked.
  const handleSaveTrailerCheck = (id, trailerCheck) => {
    setEntries((list) => list.map((e) => (e.id === id ? { ...e, trailerCheck } : e)))
    const trailer = entries.find((e) => e.id === id)?.trailerNumber ?? ''
    setNotice(
      trailerCheck.result === 'Pass'
        ? `Trailer ${trailer} checked · ready to load`
        : `Trailer ${trailer} not OK · ${trailerCheck.issues[0] ?? 're-check needed'}`,
    )
  }

  // Saves the Loading Inspection on the entry; the applied seal fills Outgoing Seals # if it's still empty.
  // Saving an inspection again clears any earlier release, so the inspector must release the truck again.
  const handleSaveInspection = (id, loadingInspection) => {
    setEntries((list) =>
      list.map((e) =>
        e.id === id
          ? { ...e, loadingInspection, release: undefined, outgoingSeals: e.outgoingSeals || loadingInspection.sealApplied }
          : e,
      ),
    )
    const trailer = entries.find((e) => e.id === id)?.trailerNumber ?? ''
    setNotice(
      loadingInspection.result === 'Pass'
        ? `Inspection passed · trailer ${trailer} is ready to release to the gate`
        : `Inspection failed for trailer ${trailer} · re-check needed before it can leave`,
    )
  }

  // The inspector releases a truck that passed its inspection to the gate (Loading & Inspection only;
  // Shipping just sees the status). The confirmed seal and order
  // number go onto the visit, so the Gate's check-out starts with them. A dropped trailer is released to
  // the yard instead (`toYard`, with its parking `spot`): it leaves the dock and waits there for a driver.
  const handleRelease = (id, { orderNo, seal, paperwork, releasedBy, note, toYard, spot }) => {
    setEntries((list) =>
      list.map((e) =>
        e.id === id
          ? {
              ...e,
              pickupNumber: orderNo || e.pickupNumber,
              outgoingSeals: seal || e.outgoingSeals,
              release: { releasedAt: Date.now(), releasedBy, paperwork, orderNo, seal, note, ...(toYard && { toYard: true, spot }) },
            }
          : e,
      ),
    )
    const trailer = entries.find((e) => e.id === id)?.trailerNumber ?? ''
    setNotice(toYard ? `Trailer ${trailer} released to the yard${spot ? ` · spot ${spot}` : ''}` : `Trailer ${trailer} released to the gate`)
  }

  // Tab badges: what's waiting for each team.
  // Loading & Inspection: loaded trucks to inspect or re-check, and passed trucks to release.
  const inspectorTodo = entries.filter((e) => !e.timeOut && e.dockDoor && (awaitingRelease(e) || ['inspect', 'failed'].includes(phaseOf(e)))).length
  const badges = { docks: inspectorTodo, gate: entries.filter(isReleased).length }
  const badgeWords = { docks: 'to inspect or release', gate: 'released to the gate' }

  // Sample visits are marked `sample: true` and go in by arrival time among the real entries;
  // loading again replaces the old samples. Trucks typed in by hand that are still on site from before
  // today (test check-ins never checked out) are cleared too, so they don't show days on site.
  const handleLoadSample = () => {
    const samples = makeSampleEntries()
    const day = dayKey(new Date())
    const stale = (e) => !e.sample && !e.timeOut && e.dateIn < day
    const old = entries.filter(stale).length
    setEntries((list) => [...samples, ...list.filter((e) => !e.sample && !stale(e))].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)))
    // Sample bookings for the next two weeks; bookings made by hand stay (a sample one whose Order No
    // was booked by hand is left out).
    const sampleAppts = makeSampleAppointments()
    setAppointments((list) => {
      const own = list.filter((a) => !a.sample)
      const taken = new Set(own.map((a) => a.orderNo))
      return [...own, ...sampleAppts.filter((a) => !taken.has(a.orderNo))]
    })
    setNotice(
      `Loaded ${samples.length} sample visits from the last month and ${sampleAppts.length} sample bookings for the next two weeks` +
        (old ? `. Removed ${old} ${old === 1 ? 'truck' : 'trucks'} still on site from before today` : ''),
    )
  }
  // SAMPLE: opening the app with ?sample=1 loads fresh sample data and opens Shipping. The flag is then
  // taken off the address, so a refresh doesn't load the sample again over what was done since.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    if (q.get('sample') !== '1') return
    q.delete('sample')
    window.history.replaceState(null, '', window.location.pathname + (q.size ? `?${q}` : '') + window.location.hash)
    handleLoadSample()
    setTab('shipping')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // SAMPLE: every dock busy and a few trucks waiting for one, to show Shipping's line-up.
  const handleFillDocks = () => {
    const extra = addBusyDocks(entries)
    setEntries((list) => [...extra, ...list].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)))
    setNotice(`Added ${extra.length} sample trucks: every dock is busy and some are waiting`)
  }
  const handleRemoveSample = () => {
    setEntries((list) => list.filter((e) => !e.sample))
    setAppointments((list) => list.filter((a) => !a.sample))
    setNotice('Removed the sample visits and sample bookings')
  }
  const sampleCount = entries.filter((e) => e.sample).length

  // A booking picked on the Gate (from the Check in list or "Do this next"): its check-in form, filled in.
  const pickBooking = (a) => {
    openCheckIn(
      {
        ...freshCheckIn(),
        visitPurpose: [a.type],
        appointmentTime: a.time,
        pickupNumber: a.orderNo,
        customerPickupFor: a.customer,
        truckName: a.carrier,
      },
      a,
    )
    document.getElementById('gate-in')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleDelete = (id) => {
    setEntries((list) => list.filter((e) => e.id !== id))
    if (editing?.id === id) setCheckIn(null)
    if (leaving?.id === id) setLeaving(null)
  }

  return (
    <>
      <header ref={headerRef} className="sticky top-0 z-10 bg-chrome text-white shadow-raised">
        {/* One row, the same height on every page, so the tabs below never move between pages. The page's
            extras sit on the same line, left of the clock: the guard on duty (Gate), the inspector on duty
            (Loading & Inspection, through a portal). Shipping fills the row itself (date, large clock, clerk,
            sync badge; ShipHeadInfo, through a portal), so this clock hides there and there's one clock. */}
        <div className="on-chrome mx-auto flex h-16 max-w-[1400px] items-center justify-end gap-3 px-4 sm:gap-4 sm:px-5">
          {tab === 'gate' && (
            <div className="text-ink">
              <GuardOnDuty guard={guard} recent={recentGuards(entries)} onChange={changeGuard} />
            </div>
          )}
          {tab === 'docks' && <div id="duty-slot" className="text-ink empty:hidden" />}
          {tab === 'shipping' ? <div id="ship-head-slot" className="contents" /> : <span className="code shrink-0 text-xl text-signal-bright">{clock}</span>}
        </div>
        <nav role="tablist" className="no-print no-scrollbar mx-auto flex max-w-[1400px] gap-1 overflow-x-auto px-5">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              onClick={() => setTab(t.id)}
              className={
                // The active tab joins the page below it, marked by a slate strip along its top.
                'relative inline-flex min-h-[52px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-t-xl px-[18px] font-display text-[17px] font-semibold transition-colors duration-150 ' +
                (tab === t.id
                  ? 'bg-page text-ink before:absolute before:inset-x-[18px] before:top-0 before:h-[3px] before:rounded-b-sm before:bg-signal'
                  : 'text-rail-text hover:bg-white/5 hover:text-white')
              }
            >
              <Icon name={t.icon} />
              {t.label}
              {badges[t.id] > 0 && (
                <span
                  className={
                    'inline-flex min-w-6 items-center justify-center rounded-full px-1.5 align-middle font-body text-[13px] font-bold tabular-nums ' +
                    (tab === t.id ? 'bg-signal text-signal-ink' : 'bg-signal-bright text-chrome')
                  }
                >
                  {badges[t.id]}
                  <span className="sr-only"> {badgeWords[t.id]}</span>
                </span>
              )}
            </button>
          ))}
        </nav>
      </header>

      {/* Insights uses the width beside its rail, fixed to the window's left edge. Shipping runs wide
          (ShippingPage sets its width). The Overview runs
          edge to edge with its own navy menu on the left; it sets its own width.
          The other tabs stay centered. */}
      {/* Floor mode for the tablet pages, desk mode for the desk pages (sizes in index.css). */}
      <main
        data-mode={tab === 'gate' || tab === 'docks' ? 'floor' : 'desk'}
        className={
          tab === 'insights'
            ? 'space-y-5 px-4 py-5 sm:px-5 lg:px-6 lg:py-6'
            : tab === 'shipping'
              ? 'space-y-6 px-4 py-6 sm:px-5 lg:px-6'
              : tab === 'analytics'
                ? ''
                : 'mx-auto max-w-[1400px] space-y-6 px-4 py-6 sm:px-5'
        }
      >
        {storageError && (
          <div role="alert" className="no-print flex items-start gap-3 rounded-2xl border border-danger/30 bg-danger-soft px-5 py-4 font-semibold text-danger shadow-card">
            <Icon name="warning" className="mt-0.5" />
            Browser storage is full — the latest changes are NOT saved and will be lost when this page closes. Delete
            old entries to free up space.
          </div>
        )}

        {/* Pinned to the bottom centre, so it is seen wherever the page is scrolled. */}
        <div role="status" className="no-print pointer-events-none fixed inset-x-0 bottom-4 z-40 mx-auto w-[min(640px,calc(100vw-2rem))]">
          {noticeText && (
            <div key={noticeText} className="pointer-events-auto flex animate-pop items-center gap-3 rounded-2xl border border-hair bg-panel py-2 pr-2 pl-5 font-semibold text-ok shadow-overlay">
              <Icon name="done" className="shrink-0" />
              <span className="grid min-w-0 flex-1 py-2 text-ink">
                {noticeText}
                {noticeNote && <span className="text-[14px] font-normal text-muted">{noticeNote}</span>}
              </span>
              {noticeLink && (
                <a href={noticeLink.href} className={ui.btnSmallPrimary}>
                  <Icon name={noticeLink.icon} size={18} />
                  {noticeLink.label}
                </a>
              )}
              {noticeUndo && (
                <button type="button" onClick={noticeUndo} className={ui.btnSmall}>
                  <Icon name="undo" size={18} />
                  Undo
                </button>
              )}
            </div>
          )}
        </div>

        {tab === 'gate' ? (
          <div role="tabpanel" id="panel-gate" aria-labelledby="tab-gate" className="grid gap-6">
            {!guard && <GuardStart recent={recentGuards(entries)} onChange={changeGuard} />}
            {/* Hidden (not removed) while no guard is on duty, so anything already typed survives the
                midnight reset. Check in on the left, Check out on the right (stacked on narrow screens):
                each a short list until a truck is picked, then its form under "Back to …". */}
            <div className="grid gap-4" hidden={!guard}>
              <GateBar entries={entries} schedule={schedule} now={now} guard={guard} onPickBooking={pickBooking} />
              <div className="grid items-start gap-5 lg:grid-cols-2">
                <div id="gate-in" className="grid min-w-0 scroll-mt-[calc(var(--header-h,114px)+16px)] gap-3">
                  {checkIn ? (
                    <>
                      <PanelBack label="Back to bookings" onBack={() => setCheckIn(null)} booking={checkIn.booking} now={now} />
                      <CheckInForm
                        key={checkIn.key}
                        initial={checkIn.initial}
                        entries={entries}
                        guard={guard}
                        onSave={(form) => handleSave(form, 'in')}
                        onCancel={editing ? () => setCheckIn(null) : undefined}
                      />
                    </>
                  ) : (
                    <InPicker
                      schedule={schedule}
                      now={now}
                      onPick={pickBooking}
                      onNotBooked={(typed) => openCheckIn({ ...freshCheckIn(), ...notBookedStart(typed) })}
                    />
                  )}
                </div>
                <div id="gate-out" className="grid min-w-0 scroll-mt-[calc(var(--header-h,114px)+16px)] gap-3">
                  {leaving ? (
                    <>
                      <PanelBack label="Back to trucks leaving" onBack={() => setLeaving(null)} />
                      <CheckOutPage
                        key={leaving.id}
                        entries={entries}
                        initial={leaving}
                        guard={guard}
                        onPick={handleCheckOut}
                        onSave={(form) => handleSave(form, 'out')}
                        onCancel={() => setLeaving(null)}
                      />
                    </>
                  ) : (
                    <OutPicker entries={entries} onPick={handleCheckOut} />
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : tab === 'docks' ? (
          <div role="tabpanel" id="panel-docks" aria-labelledby="tab-docks" className="grid gap-5">
            <TodayBrief key="brief-dock" role="dock" entries={entries} schedule={schedule} />
            <DockWork
              entries={entries}
              onEdit={handleEdit}
              onCheckOut={handleCheckOut}
              onSaveInspection={handleSaveInspection}
              onSaveTrailerCheck={handleSaveTrailerCheck}
              onLoading={handleLoading}
              onRelease={handleRelease}
            />
          </div>
        ) : tab === 'analytics' ? (
          <div role="tabpanel" id="panel-analytics" aria-labelledby="tab-analytics">
            <Overview
              entries={entries}
              schedule={schedule}
              onReplayDay={openReplay}
              replayRequest={replayRequest}
              onReplayHandled={() => setReplayRequest(null)}
              onEdit={handleEdit}
              onCheckOut={handleCheckOut}
              sampleCount={sampleCount}
              onLoadSample={handleLoadSample}
              onRemoveSample={handleRemoveSample}
            />
          </div>
        ) : tab === 'insights' ? (
          <div role="tabpanel" id="panel-insights" aria-labelledby="tab-insights">
            <Analytics
              entries={entries}
              gateEvents={gateEvents}
              sampleCount={sampleCount}
              onLoadSample={handleLoadSample}
              onRemoveSample={handleRemoveSample}
            />
          </div>
        ) : (
          <div role="tabpanel" id="panel-shipping" aria-labelledby="tab-shipping">
            <ShippingPage
              entries={entries}
              onAssignDock={handleAssignDock}
              onDelayReason={handleDelayReason}
              onNotice={setNotice}
              onFillDocks={handleFillDocks}
              schedule={schedule}
              appointments={appointments}
              onBook={handleBook}
              onMoveAppt={handleMoveAppt}
              onCancelAppt={handleCancelAppt}
              onCancelBooking={handleCancelBooking}
              onReschedule={handleReschedule}
              onEdit={handleEdit}
              onUpdateEntry={handleShippingEdit}
              onBol={handleBol}
              onCheckOut={handleCheckOut}
              onOpenInsights={openInsights}
              log={<EntryLog entries={entries} onEdit={handleEdit} onCheckOut={handleCheckOut} onDelete={handleDelete} onAssignDock={handleAssignDock} onOrderReady={handleOrderReady} />}
            />
          </div>
        )}
        {(tab === 'gate' || tab === 'shipping') && <Messages raised={tab === 'gate'} launcher={tab !== 'shipping'} />}
      </main>
    </>
  )
}
