import { useEffect, useRef, useState } from 'react'
import * as ui from '../../ui'
import { Icon } from '../../icons'
import { clock12, clockTime } from '../../time'
import { contactFor } from '../../schedule'
import { todayRows } from './todayLoads'
import { FoldButton, usePanel } from './collapse'

// Shipping → Live board, top of the right column: "Coming up today". Every booking for today the guard
// hasn't checked in yet (the same loads as "Not arrived" in Today's numbers), by booked time: LATE first
// (30+ minutes past its time), then this hour and the next, then later today. A row leaves the list when
// the guard checks the truck in. Late rows carry Call carrier, Reschedule and Cancel; every row has the
// same actions under "⋯", plus Open load. Tapping a row opens the booking in the Selected load panel.

const MIN = 60000
const HOUR = 60 * MIN
// A booking this far past its time with no check-in is late (as in Today's numbers).
const LATE_MIN = 30
export const CANCEL_REASONS = ['Carrier cancelled', 'Customer changed or moved the order', 'Order not ready', 'No-show (truck never came)', 'Booked twice', 'Other']

const carrierOf = (a) => (a.carrier === 'Pickup' ? `${a.customer} (own truck)` : a.carrier)
const isDropBooking = (a) => a.type === 'Drop Trailer'
// "in 24 min", "in 1 h 24", "in 2 h"
const countdown = (ms) => {
  const m = Math.ceil(ms / MIN)
  if (m < 60) return `in ${m} min`
  return `in ${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ''}`
}
// "35 min late", "1 h 5 min late"
const lateWords = (ms) => {
  const m = Math.floor(ms / MIN)
  return m < 60 ? `${m} min late` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''} late`
}

// Cancel asks for a reason and confirms (a native dialog: Esc or Keep booking closes it).
function CancelDialog({ booking: a, onCancel, onClose }) {
  const ref = useRef(null)
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  const confirm = (ev) => {
    ev.preventDefault()
    if (!reason) return setError('Pick a reason.')
    if (reason === 'Other' && !note.trim()) return setError('Say why in a few words.')
    onCancel(a, reason, note.trim())
    onClose()
  }
  return (
    <dialog ref={ref} onClose={onClose} onClick={(ev) => ev.target === ref.current && onClose()} aria-labelledby="cancel-title" className={ui.dialog + ' w-[min(440px,calc(100vw-32px))]'}>
      <form onSubmit={confirm} className="grid gap-4 p-5">
        <div className="grid gap-1">
          <h3 id="cancel-title" className="font-display text-[19px] font-bold">
            Cancel {a.orderNo}?
          </h3>
          <p className="text-[14px] text-muted">
            {carrierOf(a)} · {isDropBooking(a) ? 'drop trailer' : 'pickup'} booked for today at {clock12(a.time)}. The Gate stops expecting it.
          </p>
        </div>
        <fieldset className="grid gap-1.5">
          <legend className="mb-1.5 text-[14px] font-semibold">Why is it cancelled?</legend>
          {CANCEL_REASONS.map((r) => (
            <label key={r} className={'flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3 text-[14.5px] transition-colors duration-150 ' + (reason === r ? 'border-signal bg-signal-tint' : 'border-hair hover:bg-field')}>
              <input type="radio" name="cancel-reason" value={r} checked={reason === r} onChange={() => (setReason(r), setError(''))} className="size-4 accent-[var(--color-signal)]" />
              {r}
            </label>
          ))}
        </fieldset>
        {reason === 'Other' && (
          <label className="grid gap-1 text-[14px] font-semibold">
            Note
            <textarea value={note} onChange={(ev) => (setNote(ev.target.value), setError(''))} rows={2} autoFocus className={ui.input + ' text-[15px] font-normal'} />
          </label>
        )}
        {error && (
          <p role="alert" className={ui.errorText}>
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className={ui.btnSmall}>
            Keep booking
          </button>
          <button type="submit" className={ui.btnSmall + ' border-danger bg-danger text-white hover:bg-danger/90'}>
            <Icon name="cancelBooking" size={16} />
            Cancel booking
          </button>
        </div>
      </form>
    </dialog>
  )
}

// The "⋯" menu: Call carrier, Reschedule, Cancel, Open load.
function MoreMenu({ a, onCall, onReschedule, onCancel, onOpen }) {
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  useEffect(() => {
    if (!open) return
    const away = (ev) => !box.current?.contains(ev.target) && setOpen(false)
    const esc = (ev) => ev.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [open])
  const item = 'flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-[14px] font-semibold hover:bg-signal-tint'
  const pick = (fn) => () => (setOpen(false), fn())
  const phone = contactFor(a).phone.replace(/\D/g, '')
  return (
    <div ref={box} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label={`More for ${a.orderNo}`} onClick={() => setOpen((x) => !x)} className="grid size-11 cursor-pointer place-items-center rounded-lg text-muted transition-colors duration-150 hover:bg-signal-tint hover:text-ink">
        <Icon name="more" size={20} />
      </button>
      {open && (
        <div role="menu" className="absolute top-full right-0 z-20 mt-1 grid w-48 animate-pop gap-0.5 rounded-xl border border-hair bg-panel p-1 shadow-overlay">
          <a role="menuitem" href={`tel:${phone}`} onClick={pick(() => onCall(a.id))} className={item}>
            <Icon name="phone" size={16} />
            Call carrier
          </a>
          <button role="menuitem" type="button" onClick={pick(() => onReschedule(a))} className={item}>
            <Icon name="calendar" size={16} />
            Reschedule
          </button>
          <button role="menuitem" type="button" onClick={pick(() => onCancel(a))} className={item + ' text-danger'}>
            <Icon name="cancelBooking" size={16} />
            Cancel
          </button>
          <button role="menuitem" type="button" onClick={pick(() => onOpen(`bk:${a.id}`))} className={item}>
            <Icon name="view" size={16} />
            Open load
          </button>
        </div>
      )}
    </div>
  )
}

// One button of a late row's action bar.
const BAR_BTN = 'inline-flex min-h-10 min-w-0 cursor-pointer items-center justify-center gap-1.5 px-1.5 text-[13px] font-semibold whitespace-nowrap transition-colors duration-150 hover:bg-signal-tint'

// One booking: time on the left; tag and carrier on the first line; order and customer (or "Empty drop-off")
// on the second, with the countdown (or how late it is) at its right; "⋯" at the far right. A late row has a thin
// amber edge and its three actions in one bar underneath.
function Row({ a, now, late, calledAt, onOpen, onCall, onReschedule, onCancel, selected }) {
  const drop = isDropBooking(a)
  const left = a.ms - now
  const phone = contactFor(a).phone.replace(/\D/g, '')
  const when = late ? lateWords(-left) : left > 0 ? countdown(left) : left > -MIN ? 'due now' : lateWords(-left)
  return (
    <li className={'relative grid grid-cols-[minmax(0,1fr)_40px] gap-x-1 gap-y-2 py-2.5 pr-1.5 pl-4 transition-colors duration-150 ' + (selected ? 'bg-signal-tint' : 'hover:bg-signal-tint/50')}>
      {late && <span aria-hidden="true" className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-warn-edge" />}
      <button
        type="button"
        onClick={() => onOpen(`bk:${a.id}`)}
        aria-label={`${a.orderNo}, ${carrierOf(a)}, ${drop ? 'drop' : 'pickup'} at ${clock12(a.time)}, ${when}. Open it.`}
        className="grid min-w-0 cursor-pointer grid-cols-[56px_minmax(0,1fr)] gap-x-2 text-left"
      >
        <span className="code pt-px text-[13.5px] font-semibold whitespace-nowrap">{clock12(a.time)}</span>
        <span className="grid min-w-0 gap-1">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className={'shrink-0 rounded-full px-1.5 text-[10.5px] leading-[18px] font-bold tracking-wide ' + (drop ? 'bg-drop/10 text-drop' : 'bg-pickup-soft text-pickup')}>{drop ? 'DROP' : 'PICKUP'}</span>
            <b className="truncate text-[14px]">{carrierOf(a)}</b>
          </span>
          <span className="flex min-w-0 items-center justify-between gap-2">
            <span className="truncate text-[12.5px] text-muted">
              <span className="code">{a.orderNo}</span> · {drop ? 'Empty drop-off' : a.customer}
            </span>
            {late ? (
              <span className="shrink-0 text-[12.5px] font-semibold whitespace-nowrap text-warn-ink">{when}</span>
            ) : (
              <span className={'shrink-0 text-[12.5px] whitespace-nowrap tabular-nums ' + (left <= 0 ? 'font-semibold text-ink' : 'text-muted')}>{when}</span>
            )}
          </span>
        </span>
      </button>
      <span className="-mt-1.5 self-start">
        <MoreMenu a={a} onCall={onCall} onReschedule={onReschedule} onCancel={onCancel} onOpen={onOpen} />
      </span>
      {late && (
        <div className="col-span-2 grid gap-1 pr-1.5">
          <div className="grid grid-cols-[1fr_1.35fr_1fr] divide-x divide-hair overflow-hidden rounded-lg border border-hair bg-panel">
            <a href={`tel:${phone}`} onClick={() => onCall(a.id)} className={BAR_BTN}>
              <Icon name="phone" size={14} />
              {calledAt ? 'Call again' : 'Call'}
            </a>
            <button type="button" onClick={() => onReschedule(a)} className={BAR_BTN}>
              <Icon name="calendar" size={14} />
              Reschedule
            </button>
            <button type="button" onClick={() => onCancel(a)} className={BAR_BTN + ' text-danger'}>
              <Icon name="cancelBooking" size={14} />
              Cancel
            </button>
          </div>
          {calledAt && <span className="text-[12px] text-muted">Carrier called at {clockTime(calledAt)}</span>}
        </div>
      )}
    </li>
  )
}
function Group({ label, tone, count, children }) {
  return (
    <li>
      <h4 className="sticky top-0 z-[1] flex items-center gap-1.5 border-y border-hair bg-field px-4 py-1 text-[11.5px] font-bold tracking-wide text-muted">
        {tone === 'late' && <span aria-hidden="true" className="size-2 rounded-full bg-warn-edge" />}
        <span className={tone === 'late' ? 'text-warn-ink' : ''}>{label}</span>
        <span className="font-semibold">· {count}</span>
      </h4>
      <ul className="divide-y divide-hair">{children}</ul>
    </li>
  )
}

export function ComingUpToday({ entries, schedule, now, calls = {}, onBook, onOpen, onCall, onReschedule, onCancelBooking, onSeeAll, selectedId }) {
  const [open, toggle] = usePanel('coming-today')
  const [cancelling, setCancelling] = useState(null)
  const list = todayRows(entries, schedule, now)
    .filter((r) => r.booking && !r.entry)
    .map((r) => r.booking)
  const drops = list.filter(isDropBooking).length
  const start = new Date(now)
  start.setMinutes(0, 0, 0)
  const h0 = start.getTime()
  const isLate = (a) => now - a.ms >= LATE_MIN * MIN
  const late = list.filter(isLate)
  const rest = list.filter((a) => !isLate(a))
  const groups = [
    { key: 'late', label: 'LATE', tone: 'late', rows: late },
    { key: 'h0', label: `${clockTime(h0)} – ${clockTime(h0 + HOUR)}`, rows: rest.filter((a) => a.ms < h0 + HOUR) },
    { key: 'h1', label: `${clockTime(h0 + HOUR)} – ${clockTime(h0 + 2 * HOUR)}`, rows: rest.filter((a) => a.ms >= h0 + HOUR && a.ms < h0 + 2 * HOUR) },
    { key: 'later', label: 'LATER TODAY', rows: rest.filter((a) => a.ms >= h0 + 2 * HOUR) },
  ].filter((g) => g.rows.length)
  const row = (a) => (
    <Row key={a.id} a={a} now={now} late={isLate(a)} calledAt={calls[a.id]} selected={selectedId === `bk:${a.id}`} onOpen={onOpen} onCall={onCall} onReschedule={onReschedule} onCancel={setCancelling} />
  )
  return (
    <section aria-labelledby="coming-today-title" className="min-w-0 overflow-hidden rounded-xl border border-hair bg-panel shadow-card">
      <div className="grid gap-0.5 px-4 py-3">
        <div className="flex items-center gap-2">
          <h3 id="coming-today-title" className="min-w-0 truncate text-[17px] font-bold">
            Coming up today
          </h3>
          <button type="button" onClick={onBook} className={ui.btnSmall + ' ml-auto min-h-9 shrink-0 px-2.5 text-[13.5px]'}>
            <Icon name="plus" size={15} />
            Book
          </button>
          <FoldButton open={open} onToggle={toggle} name="Coming up today" controls="coming-today-body" />
        </div>
        <span className="text-[13px] text-muted">
          {list.length} not checked in · {list.length - drops} pickup · {drops} drop
        </span>
      </div>
      <div id="coming-today-body" hidden={!open} className="border-t border-hair">
        {list.length ? (
          <>
            <ul className="max-h-[560px] overflow-y-auto">
              {groups.map((g) => (
                <Group key={g.key} label={g.label} tone={g.tone} count={g.rows.length}>
                  {g.rows.map(row)}
                </Group>
              ))}
            </ul>
            <div className="border-t border-hair px-4 py-1.5">
              <button type="button" onClick={onSeeAll} className={ui.btnGhost + ' text-[14px]'}>
                See all in Today’s loads →
              </button>
            </div>
          </>
        ) : (
          <p className="flex items-center gap-2 px-4 py-4 text-[14.5px] text-muted">
            <Icon name="done" size={18} className="text-ok" />
            All of today’s trucks have checked in.
          </p>
        )}
      </div>
      {cancelling && <CancelDialog booking={cancelling} onCancel={onCancelBooking} onClose={() => setCancelling(null)} />}
    </section>
  )
}
