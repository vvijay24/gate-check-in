// One row per truck visit for the waiting-charges Overview (overview/waiting/engine.js).
// Built with the app's own calculations (truckRows, currentStage), so the numbers match every other page:
// $75 for every hour a pickup stays past its 2 free hours (DETENTION in turnaround/targets.js).
import { truckRows } from '../../turnaround/discovery'
import { currentStage } from '../../stages'

const r1 = (v) => (v == null || !Number.isFinite(v) ? null : Math.round(v * 10) / 10)
// Names and numbers typed at the gate end up inside the page's HTML; < and > never belong in them.
const clean = (v, fallback) => {
  const s = v == null ? '' : String(v).replace(/[<>]/g, '').trim()
  return s || fallback
}

export function buildRows(entries, now = Date.now()) {
  return truckRows(entries, now).map((r) => {
    const e = r.e
    let stage = null
    if (!r.done) {
      try { stage = currentStage(e)?.key ?? null } catch { stage = null }
    }
    return {
      id: String(r.id),
      day: r.day,
      arrived: r.arrived,
      left: r.left ?? null,
      appt: r.appt ?? null,
      carrier: clean(r.carrier, 'No carrier'),
      customer: clean(r.customer, 'No customer'),
      type: r.type,
      dock: e.dockDoor ? clean(e.dockDoor, null) : null,
      trailer: clean(e.trailerNumber, '—'),
      order: e.pickupNumber ? clean(e.pickupNumber, null) : null,
      done: r.done,
      stage,
      turn: r1(r.turn),
      orderWait: r1(r.orderWait),
      dockWait: r1(r.dockWait),
      preload: r1(r.preload),
      load: r1(r.load),
      inspect: r1(r.inspect),
      paperwork: r1(r.paperwork),
      detH: r1(r.detentionHours) ?? 0,
      arrival: r.arrival,
      lateMin: r.lateMin == null ? null : Math.round(r.lateMin),
      firstPass: r.firstPass ?? null,
      reason: r.reason ?? null,
      dockAssignedAt: e.dockAssignedAt ?? null,
      loadStartedAt: e.loadStartedAt ?? null,
      loadFinishedAt: e.loadFinishedAt ?? null,
    }
  }).filter((r) => r.day && Number.isFinite(r.arrived))
}
