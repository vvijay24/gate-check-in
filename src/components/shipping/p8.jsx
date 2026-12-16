import { useEffect, useRef, useState } from 'react'
import * as ui from '../../ui'
import { Icon } from '../../icons'
import { clock12, clockTime, duration } from '../../time'
import { DOCKS } from '../../yard'
import { isDrop } from '../../metrics'
import { dockKey, occupiedDocks } from '../AssignDock'
import { TEMP_MAX_F, dropPickupMs, LogReason } from './alerts'
import { freeTime, loadStatus } from './dockGrid'

// Selected load: the load picked on a dock card, a row or an alert, in a panel on the right of the Live board. Top: what
// the load is and where, and its status. Four facts, the load line, the release checklist, and the
// actions. Shipping sees the release status here; only the inspector releases, from Loading & Inspection.
// It reads the live entry, so it updates as the dock, QA and the gate move the load along.

const pill = { red: 'bg-danger-soft text-danger', amber: 'bg-warn text-warn-ink', ok: 'bg-ok-soft text-ok' }

function Fact({ label, children, note, tone }) {
  return (
    <div className="grid content-start gap-0.5 rounded-lg border border-hair bg-field px-3 py-2">
      <span className="text-[12px] font-semibold text-muted">{label}</span>
      <b className={'text-[15px] leading-snug ' + (tone === 'red' ? 'text-danger' : tone === 'amber' ? 'text-warn-ink' : '')}>{children}</b>
      {note && <span className="text-[12px] leading-snug text-muted">{note}</span>}
    </div>
  )
}

function Check({ done, label, detail, children }) {
  return (
    <li className="flex items-start gap-2.5 py-2">
      <span className={'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ' + (done ? 'bg-ok text-white' : 'border-[1.5px] border-line bg-panel')} aria-hidden="true">
        {done && <Icon name="check" size={13} />}
      </span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="text-[14px] font-semibold">
          {label}
          <span className="sr-only">{done ? ', done' : ', not done'}</span>
        </span>
        {detail && <span className="text-[13px] leading-snug text-muted">{detail}</span>}
        {children}
      </span>
    </li>
  )
}

// A bill of lading for the load, in a new window, printed from there.
function printBol(e) {
  const w = window.open('', '_blank', 'width=760,height=900')
  if (!w) return
  const s = e.loadSheet
  const rows = [
    ['Order no.', e.pickupNumber || '—'],
    ['Customer', e.customerPickupFor || '—'],
    ['Carrier', e.truckName || '—'],
    ['Trailer', e.trailerNumber || '—'],
    ['Driver', e.truckerNameIn || '—'],
    ['Dock', e.dockDoor ? `Dock ${e.dockDoor}` : '—'],
    ['Product', s?.products?.length ? `${s.kind}: ${s.products.map((p) => p.name).join(', ')}` : '—'],
    ['Cases', s?.products?.length ? String(s.products.reduce((n, p) => n + p.cases, 0)) : '—'],
    ['Pallets', e.loadingInspection?.palletsLoaded || s?.pallets || '—'],
    ['Set point', s ? `${s.setPoint} °F` : '—'],
    ['Seal no.', e.loadingInspection?.sealApplied || '—'],
  ]
  const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  w.document.write(`<!doctype html><title>BOL ${esc(e.pickupNumber || e.trailerNumber)}</title>
<style>body{font:15px/1.5 system-ui,sans-serif;margin:40px;color:#0F1E3A}h1{font-size:22px;margin:0 0 4px}table{border-collapse:collapse;width:100%;margin:18px 0}td{border:1px solid #ccd;padding:6px 10px}td:first-child{width:160px;font-weight:600}.sig{display:flex;gap:40px;margin-top:48px}.sig div{flex:1;border-top:1px solid #0F1E3A;padding-top:4px;font-size:13px}</style>
<h1>Bill of lading</h1><div>Printed ${esc(new Date().toLocaleString())}</div>
<table>${rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>
<div class="sig"><div>Shipper signature</div><div>Driver signature</div><div>Date</div></div>`)
  w.document.close()
  w.focus()
  w.print()
}

// Selected booking: a booking whose truck hasn't arrived yet: what is booked and when. No checklist or actions until
// the guard checks the truck in.
export function BookingPanel({ booking: a, now, onClose }) {
  const closeRef = useRef(null)
  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (ev) => ev.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [a.id, onClose])
  const drop = a.type === 'Drop Trailer'
  const past = Math.round((now - a.ms) / 60000)
  const late = past > 15
  const carrier = a.carrier === 'Pickup' ? `${a.customer} (own truck)` : a.carrier
  return (
    <aside role="dialog" aria-labelledby="p8-title" className="no-print fixed top-[var(--header-h,116px)] right-0 bottom-0 z-30 flex w-[min(460px,100vw)] animate-fade flex-col border-l border-hair bg-panel shadow-overlay">
      <div className="grid gap-1 border-b border-hair bg-signal-tint px-5 pt-3 pb-4">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-bold tracking-wide text-muted">Selected booking</span>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close the load panel" className="-mr-2 grid size-11 cursor-pointer place-items-center rounded-lg text-muted hover:bg-panel hover:text-ink">
            <Icon name="close" />
          </button>
        </div>
        <h2 id="p8-title" className="font-display text-[22px] leading-tight font-bold">
          {drop ? 'Drop trailer' : 'Pickup'} · <span className="code">{a.orderNo}</span>
        </h2>
        <p className="text-[14px] text-muted">
          {carrier} · for {a.customer}
        </p>
        <span className={'mt-1 w-fit rounded-full px-2.5 py-0.5 text-[13px] font-bold ' + (late ? pill.amber : 'bg-panel text-ink')}>{late ? `Not arrived · ${duration(past * 60000)} late` : 'Not arrived yet'}</span>
      </div>
      <div className="grid flex-1 content-start gap-5 overflow-y-auto px-5 py-4">
        <div className="grid grid-cols-2 gap-2">
          <Fact label="Appointment" note={late ? null : past >= -15 ? 'Due now' : `In ${duration(-past * 60000)}`} tone={late ? 'amber' : null}>
            {clock12(a.time)}
          </Fact>
          <Fact label="Gate in" note="The guard hasn’t checked it in">—</Fact>
          <Fact label="Booked load" note={a.kind ? `${a.kind}` : null}>
            {a.pallets ? `${a.pallets} pallets` : '—'}
          </Fact>
          <Fact label="Order" tone={a.staged ? null : 'amber'} note={a.staged ? 'Staged at the dock' : 'Not staged yet'}>
            {a.staged ? 'Staged' : 'Not staged'}
          </Fact>
        </div>
        <p className="rounded-lg bg-signal-tint px-3 py-2.5 text-[14px] leading-snug">The truck hasn’t arrived. The release checklist and actions show here once the guard checks it in.</p>
      </div>
    </aside>
  )
}

export function LoadPanel({ entry: e, entries, now, schedule, onClose, onAssignDock, onDelayReason, onBol }) {
  const closeRef = useRef(null)
  const [moving, setMoving] = useState(false)
  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (ev) => ev.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [e.id, onClose])

  const drop = isDrop(e)
  const st = loadStatus(e, now, schedule)
  const ft = freeTime(e, now)
  const s = e.loadSheet
  const tc = e.trailerCheck
  const insp = e.loadingInspection
  const sheetSet = s?.setPoint
  const trailerSet = tc?.setPoint != null && tc.setPoint !== '' ? Number(tc.setPoint) : null
  const setMatches = trailerSet != null && sheetSet != null && trailerSet === Number(sheetSet)
  const cases = s?.products?.reduce((n, p) => n + p.cases, 0)
  const pickupAt = drop ? dropPickupMs(e, schedule) : null
  const busy = occupiedDocks(entries)
  const freeDocks = DOCKS.filter((d) => !busy.has(dockKey(d)))

  const checks = [
    { label: 'Trailer inspected', done: tc?.result === 'Pass', detail: tc ? `${tc.result === 'Pass' ? 'Passed' : 'Failed'} · ${tc.inspector || 'inspector'}` : 'Not checked yet' },
    { label: 'Set point matches', done: setMatches, detail: trailerSet == null ? 'No set point from the trailer check yet' : `Trailer ${trailerSet} °F · load sheet ${sheetSet} °F` },
    { label: 'Product temperature recorded', done: s?.boxTemp != null, detail: s?.boxTemp != null ? `Box at ${s.boxTemp} °F${s.boxTemp > TEMP_MAX_F ? `, above ${TEMP_MAX_F} °F` : ''}` : 'Read when loading finishes' },
    { label: 'QA sign-off', done: insp?.result === 'Pass', detail: insp ? `${insp.result === 'Pass' ? 'Passed' : 'Failed, waiting for a re-check'} · ${insp.inspector || 'inspector'}` : 'Waiting for the inspection' },
    { label: 'Seal number recorded', done: !!insp?.sealApplied, detail: insp?.sealApplied ? `Seal ${insp.sealApplied}` : 'The inspector records it at the inspection' },
    { label: 'BOL printed and signed', done: !!e.bol?.signed, bol: true },
  ]
  const done = checks.filter((c) => c.done).length

  return (
    <aside
      role="dialog"
      aria-labelledby="p8-title"
      className="no-print fixed top-[var(--header-h,116px)] right-0 bottom-0 z-30 flex w-[min(460px,100vw)] animate-fade flex-col border-l border-hair bg-panel shadow-overlay"
    >
      {/* Top: what the load is, where, and its status. */}
      <div className="grid gap-1 border-b border-hair bg-signal-tint px-5 pt-3 pb-4">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-bold tracking-wide text-muted">Selected load</span>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close the load panel" className="-mr-2 grid size-11 cursor-pointer place-items-center rounded-lg text-muted hover:bg-panel hover:text-ink">
            <Icon name="close" />
          </button>
        </div>
        <h2 id="p8-title" className="font-display text-[22px] leading-tight font-bold">
          {drop ? 'Drop trailer' : 'Pickup'} · <span className="code">{e.pickupNumber || '—'}</span> · {e.timeOut ? 'Shipped' : e.dockDoor ? `Dock ${e.dockDoor}` : 'No dock'}
        </h2>
        <p className="text-[14px] text-muted">
          {e.truckName || '—'} · TRL&nbsp;{e.trailerNumber} · driver {e.truckerNameIn || '—'}
        </p>
        <span className={'mt-1 w-fit rounded-full px-2.5 py-0.5 text-[13px] font-bold ' + (pill[st.tone] ?? 'bg-panel text-ink')}>{st.text}</span>
      </div>

      <div className="grid flex-1 content-start gap-5 overflow-y-auto px-5 py-4">
        {/* Four facts. */}
        <div className="grid grid-cols-2 gap-2">
          <Fact label="Appointment" note={e.appointmentTime ? null : 'Came without a booking'}>
            {e.appointmentTime ? clock12(e.appointmentTime) : 'No booking'}
          </Fact>
          <Fact label="Gate in" note={e.guardOnDuty ? `Guard ${e.guardOnDuty}` : null}>
            {e.timeIn ? clock12(e.timeIn) : '—'}
          </Fact>
          {drop ? (
            <Fact label="Pickup time" note={pickupAt ? 'Booked pickup for the loaded trailer' : null}>
              {pickupAt ? clockTime(pickupAt) : 'Not booked yet'}
            </Fact>
          ) : (
            <Fact label="Free time left" tone={st.detention ? 'red' : st.atRisk ? 'amber' : null} note={ft?.counts ? 'Live · 2 free hours from arrival or booked time' : 'Arrived over 15 min late'}>
              {!ft?.counts ? 'Doesn’t apply' : ft.left > 0 ? `${Math.ceil(ft.left / 60000)} min` : `${duration(-ft.left)} over`}
            </Fact>
          )}
          <Fact label="Reefer set point vs load sheet" tone={trailerSet != null && !setMatches ? 'red' : null} note={trailerSet == null ? 'Set at the trailer check' : setMatches ? 'They match' : 'They don’t match'}>
            {trailerSet != null ? `${trailerSet} °F` : '—'} · {sheetSet != null ? `${sheetSet} °F` : '—'}
          </Fact>
        </div>

        {/* The load, on one line (no per-product lines). */}
        <section aria-labelledby="p8-load" className="grid gap-1.5">
          <h3 id="p8-load" className="text-[15px] font-bold">
            Load
          </h3>
          <div className="relative overflow-x-auto rounded-lg border border-hair">
            <table className="w-full min-w-[380px] border-collapse text-[13.5px]">
              <thead>
                <tr className="bg-field text-left text-[12px] text-muted">
                  <th className="px-3 py-1.5 font-semibold">Product</th>
                  <th className="px-3 py-1.5 text-right font-semibold">Cases</th>
                  <th className="px-3 py-1.5 text-right font-semibold">Pallets</th>
                  <th className="px-3 py-1.5 text-right font-semibold">Box °F</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-hair">
                  <td className="px-3 py-2">{s?.products?.length ? `${s.kind}: ${s.products.map((p) => p.name).join(', ')}` : e.customerPickupFor ? `For ${e.customerPickupFor}` : '—'}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{cases ? cases.toLocaleString() : '—'}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{insp?.palletsLoaded || s?.pallets || '—'}</td>
                  <td className={'px-3 py-2 text-right tabular-nums ' + (s?.boxTemp > TEMP_MAX_F ? 'font-bold text-danger' : '')}>{s?.boxTemp ?? '—'}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Release checklist: what the release needs, as it stands now. */}
        <section aria-labelledby="p8-release" className="grid gap-1">
          <div className="flex items-baseline justify-between">
            <h3 id="p8-release" className="text-[15px] font-bold">
              Release checklist
            </h3>
            <span className={'text-[13px] font-semibold ' + (done === checks.length ? 'text-ok' : 'text-muted')}>
              {done} of {checks.length} done
            </span>
          </div>
          <ul className="divide-y divide-hair">
            {checks.map((c) => (
              <Check key={c.label} done={c.done} label={c.label} detail={c.detail}>
                {c.bol && (
                  <label className="mt-1 inline-flex min-h-11 cursor-pointer items-center gap-2 text-[14px]">
                    <input type="checkbox" checked={!!e.bol?.signed} onChange={(ev) => onBol(e.id, ev.target.checked)} className="size-5 cursor-pointer accent-[var(--color-signal)]" />
                    {e.bol?.signed ? `Ticked by ${e.bol.by} at ${clockTime(e.bol.at)}` : 'Tick when the BOL is printed and the driver has signed it'}
                  </label>
                )}
              </Check>
            ))}
          </ul>
          <p className={'mt-1 rounded-lg px-3 py-2 text-[13px] leading-snug ' + (e.release?.releasedAt ? 'bg-ok-soft text-ok' : 'bg-field text-muted')}>
            {e.release?.releasedAt
              ? `Released to the gate at ${clockTime(e.release.releasedAt)} by ${e.release.releasedBy || 'the inspector'}. The guard checks it out.`
              : done === checks.length
                ? 'Every item is done. The inspector releases it to the gate from Loading & Inspection.'
                : 'Release to gate: the inspector releases it from Loading & Inspection once every item is done.'}
          </p>
        </section>
      </div>

      {/* Actions. */}
      <div className="flex flex-wrap items-center gap-2 border-t border-hair px-5 py-3">
        <button type="button" onClick={() => printBol(e)} className={ui.btnSmall}>
          <Icon name="print" size={16} />
          Print BOL
        </button>
        {!e.timeOut && !e.release?.releasedAt &&
          (moving ? (
            <>
              <label htmlFor="p8-dock" className="sr-only">
                Move to dock
              </label>
              <select
                id="p8-dock"
                autoFocus
                value=""
                onChange={(ev) => {
                  if (!ev.target.value) return
                  setMoving(false)
                  onAssignDock(e.id, ev.target.value)
                }}
                onBlur={() => setMoving(false)}
                className="min-h-11 cursor-pointer rounded-[10px] border-[1.5px] border-signal bg-panel px-2.5 text-[14px] font-semibold"
              >
                <option value="" disabled>
                  {freeDocks.length ? 'Move to…' : 'No dock free'}
                </option>
                {freeDocks.map((d) => (
                  <option key={d} value={d}>
                    Dock {d}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <button type="button" onClick={() => setMoving(true)} className={ui.btnSmall}>
              <Icon name="dock" size={16} />
              Change dock
            </button>
          ))}
        <LogReason
          alert={{ type: 'detention', e, line: [drop ? 'Drop trailer' : 'Pickup', e.pickupNumber || e.trailerNumber] }}
          now={now}
          onDelayReason={onDelayReason}
          id={`p8-issue-${e.id}`}
          label="Report issue"
        />
      </div>
    </aside>
  )
}
