import { dayKey } from '../../time'
import { NO_SHOW_MIN } from '../../schedule'
import { bookedPallets } from '../../loadSheet'

// A summary of Shipping's whole day, shown in Today in brief (trucks today, and the Today's load row).
// Trucks that already left, trucks on site and booked trucks still to come (no-shows left out); their
// orders split into fresh and frozen; pallets for every order; cases only for orders with a load sheet
// ("so far").

const MIN = 60000

export function daySummary(entries, schedule, now) {
  const today = dayKey(new Date(now))
  const here = entries.filter((e) => e.dateIn === today || !e.timeOut)
  const toCome = schedule.filter((a) => !a.entryId && now - a.ms <= NO_SHOW_MIN * MIN)
  const kinds = [...here.map((e) => e.loadSheet?.kind), ...toCome.map((a) => a.kind)]
  const orders = new Set([...here.map((e) => e.pickupNumber || e.id), ...toCome.map((a) => a.orderNo)])
  return {
    day: new Date(now).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }),
    trucks: here.length + toCome.length,
    left: here.filter((e) => e.timeOut).length,
    onSite: here.filter((e) => !e.timeOut).length,
    toCome: toCome.length,
    orders: orders.size,
    fresh: kinds.filter((k) => k === 'Fresh').length,
    frozen: kinds.filter((k) => k === 'Frozen').length,
    unknown: kinds.filter((k) => !k).length,
    pallets:
      here.reduce((sum, e) => sum + (Number(e.loadingInspection?.palletsLoaded) || bookedPallets(e)), 0) + toCome.reduce((sum, a) => sum + (a.pallets || 0), 0),
    cases: here.reduce((sum, e) => sum + (e.loadSheet?.products ?? []).reduce((c, p) => c + p.cases, 0), 0),
  }
}
