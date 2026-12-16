// Overview: carrier waiting charges.
// First generated from the approved HTML mockup, which no longer exists: edit this file directly. 8 pages in
// a navy menu, charts as plain SVG, filters, chips, drill-downs, expand, Auto tour, Night mode and Black &
// white. WaitingOverview.jsx builds the rows and mounts it.
// Text from the gate log is escaped (esc) or stripped of < and > in rows.js before it reaches the HTML.
/* eslint-disable */
import './waiting.css'
import { DOCKS } from '../../yard'

const MARKUP = "<div class=\"wo\"><svg width=\"0\" height=\"0\" style=\"position:absolute\" aria-hidden=\"true\">\n  <defs>\n    <pattern id=\"hatch\" width=\"6\" height=\"6\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><rect width=\"6\" height=\"6\" fill=\"#fff\"/><rect width=\"3\" height=\"6\" fill=\"#000\"/></pattern>\n    <pattern id=\"hatch-light\" width=\"6\" height=\"6\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(135)\"><rect width=\"6\" height=\"6\" fill=\"#ddd\"/><rect width=\"1.6\" height=\"6\" fill=\"#444\"/></pattern>\n    <pattern id=\"stripe-gold\" width=\"7\" height=\"7\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><rect width=\"7\" height=\"7\" class=\"pt-gold-soft\"/><rect width=\"2.6\" height=\"7\" class=\"pt-gold\"/></pattern>\n    <pattern id=\"hatch-grey\" width=\"5\" height=\"5\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(135)\"><rect width=\"5\" height=\"5\" class=\"pt-grey-soft\"/><rect width=\"1.4\" height=\"5\" class=\"pt-grey\"/></pattern>\n    <pattern id=\"dots\" width=\"5\" height=\"5\" patternUnits=\"userSpaceOnUse\"><rect width=\"5\" height=\"5\" fill=\"#ccc\"/><circle cx=\"2.5\" cy=\"2.5\" r=\"1.2\" fill=\"#333\"/></pattern>\n  </defs>\n</svg>\n\n<div class=\"app\">\n<nav class=\"rail\" aria-label=\"Dashboard menu\">\n  <div class=\"rail-brand\"><div class=\"brand-chip\"><svg width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M22 8.35V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.35A2 2 0 0 1 3.26 6.5l8-3.2a2 2 0 0 1 1.48 0l8 3.2A2 2 0 0 1 22 8.35Z\"/><path d=\"M6 18h12\"/><path d=\"M6 14h12\"/><rect width=\"12\" height=\"12\" x=\"6\" y=\"10\"/></svg></div><div><b>Gate &amp; Yard</b><small>Poultry plant</small></div></div>\n  <p class=\"rail-h\">Pages</p>\n  <div class=\"tabs\" role=\"tablist\" id=\"tabs\" aria-label=\"Dashboard pages\" aria-orientation=\"vertical\"></div>\n  <div class=\"rail-sec\">\n    <button class=\"rbtn\" id=\"tourBtn\"><svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"currentColor\"><polygon points=\"6 3 20 12 6 21 6 3\"/></svg>Auto tour</button>\n    <button class=\"rbtn\" id=\"bwBtn\" aria-pressed=\"false\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 18a6 6 0 0 0 0-12v12z\" fill=\"currentColor\"/></svg>Black &amp; white</button>\n    <div class=\"rbtn night\"><span>Night mode</span><button class=\"toggle\" id=\"themeBtn\" role=\"switch\" aria-checked=\"false\" aria-label=\"Night mode\"><i id=\"themeIco\"></i></button></div>\n  </div>\n  <div class=\"health\" id=\"health\" aria-label=\"Data checks\"></div>\n</nav>\n<div class=\"maincol\">\n<div class=\"side-edge\" id=\"edge\" aria-hidden=\"true\"></div>\n<aside class=\"side\" id=\"side\" aria-label=\"Filters\">\n  <div class=\"side-in\">\n    <div class=\"side-h\">\n      <h2>Filters</h2>\n      <button class=\"ibtn\" id=\"pin\" aria-pressed=\"false\" title=\"Keep the filters open\" aria-label=\"Keep the filters open\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><line x1=\"12\" x2=\"12\" y1=\"17\" y2=\"22\"/><path d=\"M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z\"/></svg></button>\n      <button class=\"ibtn\" id=\"sideClose\" aria-label=\"Close filters\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"><path d=\"M18 6 6 18\"/><path d=\"m6 6 12 12\"/></svg></button>\n    </div>\n    <p class=\"side-note\">Changes apply right away. The panel hides itself when you move away. Tap the pin to keep it open.</p>\n    <div class=\"side-scope\" id=\"sideScope\"></div>\n    <section id=\"fDates\">\n      <h4>Dates</h4>\n      <div class=\"presets\" id=\"presets\"></div>\n      <label class=\"monthsel\">Month<select id=\"month\"></select></label>\n      <div class=\"dates\">\n        <label>From<input type=\"date\" id=\"from\"></label>\n        <label>To<input type=\"date\" id=\"to\"></label>\n      </div>\n    </section>\n    <div id=\"fDyn\"></div>\n    <button class=\"ghostbtn\" id=\"clearAll\">Clear all filters</button>\n  </div>\n  <button class=\"side-handle\" id=\"handle\" aria-controls=\"side\" aria-expanded=\"false\"><span>Filters</span><b class=\"n\" id=\"handleN\" hidden>0</b></button>\n</aside>\n\n<main class=\"wrap\">\n  <div class=\"top\">\n    <div class=\"ttl\"><span class=\"bigchip\"><svg width=\"28\" height=\"28\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2\"/><path d=\"M15 18H9\"/><path d=\"M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14\"/><circle cx=\"17\" cy=\"18\" r=\"2\"/><circle cx=\"7\" cy=\"18\" r=\"2\"/></svg></span>\n      <div><h1>Poultry plant overview</h1><p class=\"crumb\" id=\"crumb\"></p></div></div>\n    <span class=\"asof\"><span class=\"swatch-live\"></span><span id=\"asof\"></span></span>\n  </div>\n  <div class=\"chipbar\" id=\"chips\" aria-live=\"polite\"></div>\n  <div class=\"rstrip\" id=\"rstrip\" hidden></div>\n  <section id=\"panel\" role=\"tabpanel\"></section>\n</main>\n</div>\n</div>\n\n<aside class=\"drawer\" id=\"drawer\" role=\"dialog\" aria-modal=\"false\" aria-labelledby=\"drawerTitle\">\n  <div class=\"drawer-h\"><div style=\"flex:1\"><span class=\"qtag\" id=\"drawerTag\">Truck</span><h2 id=\"drawerTitle\"></h2></div><button class=\"ibtn\" id=\"drawerClose\" aria-label=\"Close\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"><path d=\"M18 6 6 18\"/><path d=\"m6 6 12 12\"/></svg></button></div>\n  <div class=\"drawer-b\" id=\"drawerBody\"></div>\n</aside>\n\n<dialog id=\"big\" aria-labelledby=\"bigTitle\"><div class=\"dlg-in\" id=\"bigIn\"></div></dialog>\n<div id=\"tip\" role=\"tooltip\"></div>\n<div id=\"ring\"></div>\n<div id=\"bubble\" role=\"dialog\" aria-live=\"polite\" aria-labelledby=\"bubbleTitle\"></div></div>"

/**
 * Mounts the Overview into host.
 * data: { now, rows }  (rows from buildRows in rows.js)
 * opts: { sampleCount, onRemoveSample }
 * Returns { update(data, opts), destroy() }.
 */
export function mountWaitingOverview(host, data, opts = {}) {
  host.innerHTML = MARKUP
  const wo = host.firstElementChild
  const offs = []
  const listen = (t, type, fn, o) => { t.addEventListener(type, fn, o); offs.push(() => t.removeEventListener(type, fn, o)) }
  // Any tap or key from the user brings the animations back (they're off for the minute-by-minute refresh).
  ;['click', 'change', 'keydown'].forEach((ty) => listen(wo, ty, () => wo.classList.remove('quiet'), true))

  let RAW = data, NOW = RAW.now
  // No money targets on the headline cards (only the step time limits). PER_PICKUP_TARGET still marks a costly carrier or customer in their charts.
  const RATE = 75, FREE = 120, PER_PICKUP_TARGET = 15, CUST_OVER_TARGET = 0.25, ORDER_TARGET = 15, DOCK_WAIT_TARGET = 15;
  const DOCK_BAND = [45, 85];
  const REASONS = {
    dock: { label: 'No dock free', owner: 'Shipping', side: 'us', fix: 'Spread bookings out of the busiest hours and hold one dock for trucks close to 2 hours.' },
    assign: { label: 'Slow dock assignment', owner: 'Shipping', side: 'us', fix: 'A dock stood free while these trucks waited: assign it as soon as the order is ready.' },
    paperwork: { label: 'Paperwork / release', owner: 'Shipping', side: 'us', fix: 'Print the bill of lading when inspection passes, so the truck reaches the gate within 5 minutes.' },
    order: { label: 'Order not ready', owner: 'Shipping', side: 'us', fix: 'Stage each order before its booked time; check tomorrow’s list at 3 PM.' },
    crew: { label: 'Slow loading / short crew', owner: 'Dock crew', side: 'us', fix: 'Add a loader for the busiest two hours.' },
    temp: { label: 'Product temperature', owner: 'Production', side: 'us', fix: 'Move product to the cooler at the dock 30 minutes before loading.' },
    qa: { label: 'Waiting for QA / USDA', owner: 'QA', side: 'us', fix: 'Book QA for the first and busiest slots.' },
    inspection: { label: 'Failed load inspection', owner: 'Dock crew', side: 'us', fix: 'Walk the load checklist with the crew before inspection.' },
    precool: { label: 'Trailer not pre-cooled', owner: 'Carrier', side: 'carrier', fix: 'Dispute the charge; send the carrier the timestamps.' },
    trailer: { label: 'Trailer failed check', owner: 'Carrier', side: 'carrier', fix: 'Dispute the charge; send the carrier the timestamps.' },
    driverwait: { label: 'Driver not at the truck', owner: 'Carrier', side: 'carrier', fix: 'Dispute the charge; send the carrier the timestamps.' },
    equipment: { label: 'Dock equipment down', owner: 'Maintenance', side: 'us', fix: 'Check dock levelers and forklifts before the first shift, and keep a spare forklift charged.' },
    gate: { label: 'Slow gate check-in', owner: 'Gate', side: 'us', fix: 'Check paperwork while the driver is still in the line, and open a second lane in the busiest hour.' },
    other: { label: 'Other', owner: '—', side: 'none' },
    none: { label: 'No reason given', owner: '—', side: 'none', fix: 'Ask Shipping to pick a reason for every truck past 90 minutes.' },
  }
  const SIDE_LABEL = { us: 'Our side', carrier: "Carrier's side", none: 'No reason given' }
  const sideOf = (id) => (REASONS[id] || REASONS.none).side
  // The delays Shipping runs itself: the order, the dock and release & check-out. Every other reason on our
  // side needs another team, so Shipping escalates it.
  const SHIP = new Set(['order', 'dock', 'assign', 'paperwork'])
  const teamOf = (id) => (SHIP.has(id) ? 'ship' : sideOf(id) === 'us' ? 'other' : sideOf(id))
  const TEAM_LABEL = { ship: 'Shipping can fix', other: 'Needs another team', carrier: "Carrier's side", none: 'No reason given' }
  const STEPS = [
    { key: 'gate', label: 'Gate check-in', max: 7 },
    { key: 'orderWait', label: 'Waiting for order', max: 15 },
    { key: 'dockWait', label: 'Waiting for a dock', max: 15 },
    { key: 'preload', label: 'Getting ready', max: 10 },
    { key: 'load', label: 'Loading', max: 60 },
    { key: 'inspect', label: 'Inspection', max: 15 },
    { key: 'paperwork', label: 'Release & check-out', max: 5 },
  ]
  const STAGE_NAMES = { orderWait: 'Waiting for order', dock: 'Waiting for a dock', preload: 'Getting ready', load: 'Loading', inspect: 'Inspection', checkout: 'Release & check-out', yard: 'Drop trailer in the yard' }
  
  // ---------- who pays for which minutes ----------
  // Every step is ours (gate check-in included), except getting ready when the trailer failed its check or
  // wasn't pre-cooled. A charge is split by the minutes each side
  // ran past the top of its step's target. If no step ran over, the whole charge is ours.
  const STEP_REASON = { gate: 'gate', orderWait: 'order', dockWait: 'dock', preload: 'crew', load: 'crew', inspect: 'qa', paperwork: 'paperwork' }
  const CARRIER_STEP = { precool: 'preload', trailer: 'preload', driverwait: 'preload' }
  function gateMin(r) {
    const o = [r.orderWait, r.dockWait, r.preload, r.load, r.inspect, r.paperwork]
    return r.turn != null && o.every((v) => v != null) ? Math.max(0, r.turn - o.reduce((t, v) => t + v, 0)) : null
  }
  const STEP_OF = { order: ['orderWait'], dock: ['dockWait'], assign: ['dockWait'], crew: ['preload', 'load'], equipment: ['load'], temp: ['load'], qa: ['inspect'], inspection: ['inspect'], paperwork: ['paperwork'], gate: ['gate'] }
  // Our part of a charge by reason id. A step that ran over takes the reason Shipping gave when it belongs to
  // that step, otherwise the step's usual reason. "No reason given" and "Other" are not split.
  function ourParts(ours, given, over, cStep) {
    if (!ours) return {}
    if (!given || sideOf(given) === 'none') return { [given || 'none']: ours }
    const mine = sideOf(given) === 'us' ? given : null
    const keys = Object.keys(over).filter((k) => k !== cStep && over[k] > 0)
    const tot = keys.reduce((t, k) => t + over[k], 0)
    if (!tot) return { [mine || 'other']: ours }
    const p = {}
    keys.forEach((k) => { const id = mine && STEP_OF[mine] && STEP_OF[mine].includes(k) ? mine : STEP_REASON[k]; p[id] = (p[id] || 0) + (ours * over[k]) / tot })
    return p
  }
  function splitCharge(r, gate) {
    const s = splitCore(r, gate)
    s.parts = ourParts(s.ours, r.detH > 0 ? (r.reason || 'none') : r.reason, s.over, s.cStep)
    return s
  }
  function splitCore(r, gate) {
    const charge = r.detH * RATE, given = r.detH > 0 ? (r.reason || 'none') : r.reason
    const over = {}
    STEPS.forEach((s) => { const v = s.key === 'gate' ? gate : r[s.key]; over[s.key] = v == null ? 0 : Math.max(0, v - s.max) })
    const cStep = charge && sideOf(given) === 'carrier' ? CARRIER_STEP[given] || null : null
    const ourKeys = Object.keys(over).filter((k) => k !== cStep && over[k] > 0)
    const ourRs = () => { const k = ourKeys.slice().sort((a, b) => over[b] - over[a])[0]; return k ? STEP_REASON[k] : 'other' }
    if (!charge || !cStep) return { ours: charge, theirs: 0, rs: given, crs: null, over, cStep: null }
    const cMin = over[cStep], oMin = ourKeys.reduce((t, k) => t + over[k], 0)
    if (!cMin) return { ours: charge, theirs: 0, rs: ourRs(), crs: null, over, cStep: null }
    const theirs = Math.round(((charge * cMin) / (cMin + oMin)) * 100) / 100
    return { ours: charge - theirs, theirs, rs: theirs < charge ? ourRs() : null, crs: given, over, cStep }
  }
  
  // ---------- data ----------
  const pad2 = (n) => String(n).padStart(2, '0')
  const kOf = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
  const addDays = (k, n) => { const d = new Date(k + 'T12:00'); d.setDate(d.getDate() + n); return kOf(d) }
  const dayCount = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5) + 1
  let ROWS, DAYS, FIRST, LAST, CARRIERS, CUSTOMERS
  function derive() {
    NOW = RAW.now
    ROWS = RAW.rows.map((r) => {
      if (r.reason === 'driver') r = { ...r, reason: 'gate' }
      const a = new Date(r.arrived)
      const gate = gateMin(r), sp = splitCharge(r, gate), rs = sp.rs
      return { ...r, gate, cost: sp.ours, disp: sp.theirs, parts: sp.parts, crs: sp.crs, cStep: sp.cStep, over: sp.over, cg: r.carrier.endsWith('(own truck)') ? "Customer's own truck" : r.carrier, hour: a.getHours() + a.getMinutes() / 60, hr: a.getHours(), dow: a.getDay(), pickup: r.type === 'Pickup', rs, onsite: r.done ? r.turn : (NOW - r.arrived) / 60000 }
    })
    // A dock wait past target counts as "Slow dock assignment" when a dock stood free for 10 minutes or more of it.
    ;(() => {
      const byDock = {}
      ROWS.forEach((o) => { if (o.dock && o.dockAssignedAt && o.loadFinishedAt) (byDock[o.dock] = byDock[o.dock] || []).push([o.dockAssignedAt, o.loadFinishedAt + (o.inspect || 0) * 60000]) })
      const docks = Object.keys(byDock), freeAt = (t) => docks.some((d) => !byDock[d].some(([a, b]) => a <= t && t < b))
      ROWS.forEach((r) => {
        if (!r.over || !(r.over.dockWait > 0) || !r.dockAssignedAt || r.dockWait == null) return
        let free = 0
        for (let t = r.dockAssignedAt - r.dockWait * 60000; t < r.dockAssignedAt; t += 300000) if (freeAt(t)) free += 5
        r.dockFree = free
        if (free < 10) return
        if (r.parts.dock) { r.parts.assign = (r.parts.assign || 0) + r.parts.dock; delete r.parts.dock }
        if (r.rs === 'dock') r.rs = 'assign'
      })
    })()
    DAYS = [...new Set(ROWS.map((r) => r.day))].sort()
    FIRST = DAYS[0]; LAST = DAYS[DAYS.length - 1]
    CARRIERS = [...new Set(ROWS.map((r) => r.cg))].sort((a, b) => (a.startsWith('Customer') ? 1 : b.startsWith('Customer') ? -1 : a.localeCompare(b)))
    CUSTOMERS = [...new Set(ROWS.map((r) => r.customer))].sort()
  }
  derive()
  
  const S = { from: FIRST > addDays(LAST, -13) ? FIRST : addDays(LAST, -13), to: LAST, carriers: new Set(), customers: new Set(), docks: new Set(), reasons: new Set(), arrivals: new Set(), dows: new Set(), sides: new Set(), owners: new Set(), tab: 'today' }
  let DEFAULT_FROM = S.from
  const DOW_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const ownerOf = (r) => { const o = (REASONS[r.rs] || REASONS.none).owner; return o === '—' ? 'No reason given' : o }
  // Every filter the dashboard knows. val(r) is the row's value for it.
  const FDEF = {
    carrier: { set: S.carriers, label: 'Carrier', plural: 'carriers', val: (r) => r.cg },
    customer: { set: S.customers, label: 'Customer', plural: 'customers', val: (r) => r.customer },
    dock: { set: S.docks, label: 'Dock', plural: 'docks', val: (r) => String(r.dock), show: (v) => 'Dock ' + v },
    dow: { set: S.dows, label: 'Weekday', plural: 'weekdays', val: (r) => String(r.dow), show: (v) => DOW_NAMES[+v] },
    arrival: { set: S.arrivals, label: 'Arrived', plural: 'arrival groups', val: (r) => r.arrival },
    side: { set: S.sides, label: 'Whose side', plural: 'sides', val: (r) => sideOf(r.rs), show: (v) => SIDE_LABEL[v], has: (r, v) => Object.keys(r.parts).some((k) => r.parts[k] > 0 && sideOf(k) === v) },
    reason: { set: S.reasons, label: 'Reason', plural: 'reasons', val: (r) => r.rs || 'none', show: (v) => (REASONS[v] || REASONS.none).label, has: (r, v) => r.parts[v] > 0 },
    owner: { set: S.owners, label: 'Owner', plural: 'teams', val: ownerOf, has: (r, v) => Object.keys(r.parts).some((k) => r.parts[k] > 0 && PVAL.owner(k) === v) },
  }
  const showVal = (k, v) => (FDEF[k].show ? FDEF[k].show(v) : v)
  // Which filters each page uses. Carrier and customer only narrow the data where the page's question is about
  // them; on Yard and Customer Satisfaction they are compared with the rest (focus) instead. Anywhere else they
  // are kept but paused, and tapping a name opens its scorecard.
  const SCOPE = {
    today: { f: [], why: 'This page shows today and the trucks on site right now, so no filter applies.' },
    yardmap: { f: [], why: 'The yard map shows every truck on site, or a day you replay, so no filter applies.' },
    where: { f: ['date', 'arrival', 'dock', 'dow'], focus: 'carrier', why: 'Trucks wait at the same gate and docks whoever sent them, so a picked carrier is compared with the rest, not filtered.' },
    cost: { f: ['date', 'carrier', 'customer', 'arrival', 'side', 'reason'], why: 'Carriers send the bills; customer and arrival narrow the trucks behind them.' },
    why: { f: ['date', 'carrier', 'customer', 'side', 'reason', 'owner'], why: 'Pick a reason, a side or a team to see only its part of the charges.' },
    cc: { f: ['date'], focus: 'customer', why: 'Every chart here compares carriers or customers with each other, so a picked customer is highlighted, not filtered. Tap a carrier for its scorecard.' },
    next: { f: ['date', 'owner'], why: 'Pick an owner team to see only its actions.' },
  }
  let CTXO = null
  const ctx = () => CTXO || S.tab
  const scopeOf = (t = ctx()) => SCOPE[t] || SCOPE.today
  const applies = (k, t) => scopeOf(t).f.includes(k)
  // Reason, whose side and owner pick a part of each truck's money; the trucks themselves stay, so pickups
  // remain the base for every share and per-pickup figure.
  const PART_F = ['reason', 'side', 'owner']
  const PVAL = { reason: (k) => k, side: (k) => sideOf(k), owner: (k) => { const o = (REASONS[k] || REASONS.none).owner; return o === '—' ? 'No reason given' : o } }
  const partKs = (skip) => scopeOf().f.filter((f) => PART_F.includes(f) && f !== skip && FDEF[f].set.size)
  const partActive = (skip) => partKs(skip).length > 0
  const partsOf = (r, skip) => { const ks = partKs(skip); return Object.entries(r.parts).filter(([k, v]) => v > 0 && ks.every((f) => FDEF[f].set.has(PVAL[f](k)))) }
  const partRows = (rows, skip) => (partActive(skip) ? rows.map((r) => ({ ...r, cost: partsOf(r, skip).reduce((t, [, v]) => t + v, 0), full: r.cost })) : rows)
  function passes(r, { date = true, skip } = {}) {
    if (date && (r.day < S.from || r.day > S.to)) return false
    for (const k of scopeOf().f) {
      if (k === 'date' || k === skip || PART_F.includes(k)) continue
      const F = FDEF[k]
      if (F.set.size && !F.set.has(F.val(r))) return false
    }
    return true
  }
  const cur = (o = {}) => partRows(ROWS.filter((r) => passes(r, o)), o.skip)
  // The carriers or customers this page compares with the rest (null when none are picked).
  const possOf = (n) => n + (/s$/i.test(n) ? '’' : '’s')
  function pickFocus(t = ctx()) {
    const sc = scopeOf(t)
    const k = sc.focus || (sc.f.includes('carrier') ? 'carrier' : null)
    if (!k || !FDEF[k].set.size) return null
    const names = [...FDEF[k].set], one = names.length === 1, kinds = k === 'carrier' ? 'carriers' : 'customers'
    const raw = one ? names[0] : `the ${names.length} picked ${kinds}`
    return { k, set: FDEF[k].set, names, one, raw, label: esc(raw), poss: esc(one ? possOf(names[0]) : raw + '’'), all: 'all ' + kinds, filtered: sc.f.includes(k), test: (r) => FDEF[k].set.has(FDEF[k].val(r)) }
  }
  // A mark is greyed when its page picks some values of k and this isn't one of them.
  function isDim(k, v) {
    const F = FDEF[k], sc = scopeOf()
    if (!F.set.size || !(sc.f.includes(k) || sc.focus === k)) return false
    return !F.set.has(v)
  }
  function prevRange() { const n = dayCount(S.from, S.to); const to = addDays(S.from, -1); const from = addDays(S.from, -n); return from < FIRST ? null : { from, to, n } }
  const sum = (a, f) => a.reduce((t, x) => t + (typeof f === 'function' ? f(x) : x[f]) , 0)
  const avg = (a) => { const v = a.filter((x) => x != null && Number.isFinite(x)); return v.length ? v.reduce((t, x) => t + x, 0) / v.length : null }
  function stats(rs, nDays) {
    const pk = rs.filter((r) => r.pickup && r.done)
    const ch = rs.filter((r) => r.cost > 0)
    const total = sum(ch, 'cost'), none = sum(ch.filter((r) => sideOf(r.rs) === 'none'), 'cost'), disp = sum(rs, 'disp')
    const over = pk.filter((r) => (r.full !== undefined ? r.cost > 0 : r.detH > 0)).length, long = pk.filter((r) => r.turn > FREE).length
    return { total, perDay: nDays ? total / nDays : 0, pick: pk.length, over, share: pk.length ? over / pk.length : null, long, none, noneShare: total ? none / total : null, disp, turn: avg(pk.map((r) => r.turn)) }
  }
  
  function rFocus() {
    const ks = partKs(); if (!ks.length) return null
    const vals = ks.flatMap((f) => [...FDEF[f].set].map((v) => [f, v]))
    const one = vals.length === 1 && vals[0][0] === 'reason' ? vals[0][1] : null
    const keys = one && STEP_OF[one], st = keys ? STEPS.find((s) => s.key === keys[keys.length - 1]) : null
    return { one, st, R: one ? REASONS[one] : null, label: vals.map(([f, v]) => showVal(f, v)).join(' + ') }
  }
  
  // ---------- format ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  const money = (v) => '$' + Math.round(v).toLocaleString('en-US')
  const pct = (v) => (v == null ? '—' : Math.round(v * 100) + '%')
  const dur = (m) => { if (m == null) return '—'; m = Math.round(m); return m >= 60 ? `${Math.floor(m / 60)}h ${pad2(m % 60)}m` : `${m} min` }
  const fmtDay = (k) => new Date(k + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  const fmtDow = (k) => new Date(k + 'T12:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
  const clock = (ms) => new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  const hourLabel = (h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`
  const rangeText = () => (S.from === S.to ? fmtDow(S.from) : `${fmtDay(S.from)} – ${fmtDay(S.to)}`)
  const tipAttr = (title, lines, hint) => `data-tip="${esc(`<b>${title}</b>${lines.join('<br>')}${hint ? `<span class='hint'>${hint}</span>` : ''}`)}"`
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  
  // ---------- svg helpers ----------
  function niceStep(raw) { const p = 10 ** Math.floor(Math.log10(raw || 1)); const m = raw / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p }
  function niceTop(max, n = 4) { const st = niceStep((max || 1) / n); return { top: Math.ceil((max || 1) / st) * st, step: st } }
  function barV(x, y, w, h, r = 4) { if (h <= 0) return ''; r = Math.min(r, h, w / 2); return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z` }
  function barH(x, y, w, h, r = 4) { if (w <= 0) return ''; r = Math.min(r, w, h / 2); return `M${x},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x}Z` }
  function yGrid(f, top, step, fmt, title) {
    let s = ''
    for (let v = 0; v <= top + 1e-9; v += step) { const y = f.y(v); s += `<line class="grid-l" x1="${f.l}" x2="${f.W - f.r}" y1="${y}" y2="${y}"/><text class="tick" x="${f.l - 8}" y="${y + 4}" text-anchor="end">${fmt(v)}</text>` }
    if (title) s += `<text class="axis-t" x="0" y="${f.t - 14}">${title}</text>`
    return s
  }
  function xGrid(f, top, step, fmt, title) {
    let s = ''
    for (let v = 0; v <= top + 1e-9; v += step) { const x = f.x(v); s += `<line class="grid-l" x1="${x}" x2="${x}" y1="${f.t}" y2="${f.H - f.b}"/><text class="tick" x="${x}" y="${f.H - f.b + 16}" text-anchor="middle">${fmt(v)}</text>` }
    if (title) s += `<text class="axis-t" x="${f.W - f.r}" y="${f.H - f.b + 34}" text-anchor="end">${title}</text>`
    return s
  }
  const hrs = (v) => (v === 0 ? '0' : v % 60 === 0 ? v / 60 + 'h' : dur(v))
  const svgWrap = (W, H, inner, label) => `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(label)}">${inner}</svg>`
  const act = (a, label) => `data-act="${esc(a)}" tabindex="0" role="button" aria-label="${esc(label)}"`
  const LG = {
    sq: (cls) => `<svg width="14" height="14"><rect width="14" height="14" rx="3" class="${cls}"/></svg>`,
    dot: (cls) => `<svg width="12" height="12"><circle cx="6" cy="6" r="5" class="${cls}"/></svg>`,
    line: (cls) => `<svg width="22" height="10"><line x1="1" x2="21" y1="5" y2="5" class="line ${cls}"/></svg>`,
    ring: () => `<svg width="14" height="14"><rect x="1.5" y="1.5" width="11" height="11" rx="2" fill="none" class="cell-bad"/></svg>`,
    band: () => `<svg width="18" height="12"><rect width="18" height="12" class="band" style="opacity:.3"/></svg>`,
  }
  const legend = (items) => items.map(([kind, cls, label]) => `<span class="lg">${LG[kind](cls)}${label}</span>`).join('')
  
  // ---------- charts ----------
  const CHARTS = {}
  function def(id, o) { CHARTS[id] = { id, ...o } }
  
  def('trend', {
    tab: 'cost', span: 's7', q: 'Are our waiting charges going down, day by day?',
    qd() { const rf = partActive() && rFocus(); return rf ? `Is ${rf.label} getting better, day by day?` : null },
    sd() { return partActive() ? 'The solid line is the picked part of our waiting charges each day; the grey line is all our waiting charges. The dashed grey line is the same part in the days just before.' : null },
    sub: 'Each point is one day: $75 for every hour a pickup stayed past its 2 free hours, when the wait was on our side or has no reason yet. The dashed grey line is the same number of days just before. A red dot is a day that cost more than the same day before.',
    spec: { type: 'Line with an area fill and the previous period as a dashed ghost line', why: 'A line shows direction over time best; the ghost line answers "better than before?" without a second chart.', x: '<code>day</code> (each day in the date filter)', y: 'Sum of <code>detH</code> × $75 (waiting charges, dollars)', group: 'The page’s carrier, whose-side and reason filters apply. Days that cost more than the same day in the period before turn red.', action: 'If the line is flat or rising, open Why it happens for the reason behind the red days and fix the top Shipping reason first.' },
    draw(W, big) {
      const days = []; for (let k = S.from; k <= S.to; k = addDays(k, 1)) days.push(k)
      const rs = cur(); const by = {}; rs.forEach((r) => (by[r.day] = (by[r.day] || 0) + r.cost))
      const vals = days.map((d) => by[d] || 0)
      const pr = prevRange(); let prev = null
      if (pr) { const pb = {}; partRows(ROWS.filter((r) => r.day >= pr.from && r.day <= pr.to && passes(r, { date: false }))).forEach((r) => (pb[r.day] = (pb[r.day] || 0) + r.cost)); prev = days.map((_, i) => pb[addDays(pr.from, i)] || 0) }
      const pa = partActive(), fby = {}; if (pa) rs.forEach((r) => (fby[r.day] = (fby[r.day] || 0) + r.full)); const fvals = pa ? days.map((d) => fby[d] || 0) : null
      const H = big ? 440 : 260, f = { W, H, l: 56, r: 18, t: 30, b: 34 }
      const { top, step } = niceTop(Math.max(1, ...vals, ...(prev || [0]), ...(fvals || [0])))
      f.y = (v) => f.t + (f.H - f.t - f.b) * (1 - v / top)
      const n = days.length, iw = W - f.l - f.r
      const x = (i) => f.l + (n === 1 ? iw / 2 : (i * iw) / (n - 1))
      let s = yGrid(f, top, step, (v) => money(v), 'Waiting charges per day')
      const every = Math.ceil(n / (W / 70))
      days.forEach((d, i) => { if (i % every === 0 || i === n - 1) s += `<text class="tick" x="${x(i)}" y="${H - f.b + 18}" text-anchor="middle">${fmtDay(d)}</text>` })
      const line = vals.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${f.y(v)}`).join('')
      if (n > 1) s += `<path class="area g-fade" d="${line}L${x(n - 1)},${f.y(0)}L${x(0)},${f.y(0)}Z"/>`
      if (prev && n > 1) s += `<path class="line s-ghost dash g-fade" style="--d:300ms" d="${prev.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${f.y(v)}`).join('')}"/>`
      if (pa && n > 1) s += `<path class="line s-ghost g-fade" d="${fvals.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${f.y(v)}`).join('')}"/>`
      if (n > 1) s += `<path class="line s-blue g-draw" pathLength="1" d="${line}"/>`
      const colW = n > 1 ? iw / (n - 1) : iw
      days.forEach((d, i) => {
        const v = vals[i], bad = !pa && prev != null && v > prev[i] + 0.5, over = rs.filter((r) => r.day === d && r.cost > 0).length
        const tip = tipAttr(fmtDow(d), [`Waiting charges: <span class='${bad ? 'tb' : ''}'>${money(v)}</span>`, pa ? `All our charges: ${money(fvals[i])}` : '', `${over} pickup${over === 1 ? '' : 's'} ${pa ? 'charged for it' : 'past 2 hours'}`, prev ? `Same day before: ${money(prev[i])}` : ''].filter(Boolean), 'Tap to look at this day only')
        s += `<rect class="hit" x="${x(i) - colW / 2}" y="${f.t}" width="${colW}" height="${H - f.t - f.b}" ${tip} ${act('day:' + d, `${fmtDay(d)}: ${money(v)}`)}/><line class="vguide" x1="${x(i)}" x2="${x(i)}" y1="${f.t}" y2="${H - f.b}"/>`
        s += `<circle class="${bad ? 'm-bad' : 'm-blue'} ring g-pop" style="--d:${400 + i * 25}ms;pointer-events:none" cx="${x(i)}" cy="${f.y(v)}" r="${bad ? 5.5 : 4}"/>`
      })
      const tot = sum(vals, (v) => v), ptot = prev ? sum(prev, (v) => v) : null
      const chg = ptot ? (tot - ptot) / ptot : null
      return {
        svg: svgWrap(W, H, s, 'Waiting charges per day'),
        legend: pa ? legend([['line', 's-blue', esc(rFocus().label)], ['line', 's-ghost', 'All our charges'], ...(prev ? [['line', 's-ghost dash', 'The days before']] : [])]) : legend([['line', 's-blue', 'These days'], ...(prev ? [['line', 's-ghost dash', 'The days before'], ['dot', 'm-bad', 'Costlier than the same day before']] : [])]),
        flag: pa ? { bad: tot > 0, text: `${money(tot)} of ${money(sum(fvals, (v) => v))} in these days` } : chg == null ? { bad: false, info: true, text: `${money(tot)} in these days` } : { bad: chg > 0.005, text: `${money(tot)} in these days · ${chg > 0.005 ? '▲ up' : chg < -0.005 ? '▼ down' : 'the same,'} ${chg > 0.005 || chg < -0.005 ? pct(Math.abs(chg)) : ''} on the ${n} days before (${money(ptot)})` },
        table: { head: ['Day', 'Waiting charges', ...(prev ? ['Same day before'] : [])], rows: days.map((d, i) => [fmtDow(d), money(vals[i]), ...(prev ? [money(prev[i])] : [])]) },
      }
    },
  })
  
  
  def('topvisits', {
    tab: 'cost', span: 's12', kind: 'table', q: 'Which visits cost us the most?',
    sub: 'The 8 most expensive pickups in these days. Tap a trailer for its visit, or a row for that carrier’s scorecard.',
    spec: { type: 'Ranked table', why: 'People need the trailer number and the reason to follow up; a table gives both in one line per truck.', x: '—', y: '—', group: 'Columns: <code>trailer</code>, <code>day</code>, <code>carrier</code>, <code>customer</code>, <code>turn</code>, <code>detH</code> × $75, <code>reason</code>. Sorted by charge, most expensive first.', action: 'Call the owner of each top reason; dispute the lines on the carrier’s side with the timestamps.' },
    qd() { const rf = partActive() && rFocus(); return rf ? `Which visits cost us the most for ${rf.label}?` : null },
    draw() {
      const rf = rFocus(), st = rf && rf.st
      const rs = cur().filter((r) => r.cost > 0).sort((a, b) => b.cost - a.cost).slice(0, 8)
      if (!rs.length) return { html: '<p class="sub" style="padding:8px 4px">No charges in these days. Pick a wider date range.</p>' }
      const html = `<div style="overflow-x:auto"><table><thead><tr><th>Trailer</th><th>Day</th><th>Carrier</th><th>Customer</th><th class="num">On site</th><th class="num">${rf ? 'Charge for it' : 'Charge'}</th>${st ? `<th class="num">${st.label}</th>` : ''}<th>Main reason</th><th>Whose side</th></tr></thead><tbody>${rs.map((r) => { const R = REASONS[r.rs] || REASONS.none; return `<tr class="click" data-act="carrier:${esc(r.cg)}" title="Tap for ${esc(r.cg)}’s scorecard"><td><button class="linkbtn" data-act="truck:${r.id}">${esc(r.trailer)}</button></td><td>${fmtDay(r.day)}</td><td>${esc(r.cg)}</td><td><button class="linkbtn" data-act="customer:${esc(r.customer)}">${esc(r.customer)}</button></td><td class="num">${dur(r.turn)}</td><td class="num t-bad">${money(r.cost)}${rf ? ` <small class="sub">of ${money(r.full)}</small>` : ''}</td>${st ? `<td class="num">${dur(r[st.key])} <small class="sub">(${dur(r.over[st.key])} over)</small></td>` : ''}<td>${esc(R.label)}</td><td><span class="pill ${R.side}">${SIDE_LABEL[R.side]}</span></td></tr>` }).join('')}</tbody></table></div>`
      return { html, flag: { bad: false, info: true, text: `These 8 cost ${money(sum(rs, 'cost'))}` } }
    },
  })
  
  def('clock', {
    tab: 'rt', span: 's7', live: true, q: 'Which trucks on site right now are about to cost us money?',
    sub: 'Each bar is a truck on site now, with time since it arrived. Red has passed 2 hours and costs $75 more every hour; gold has less than 30 minutes left.',
    spec: { type: 'Horizontal bar "countdown", sorted longest first', why: 'One bar per truck against a fixed 2-hour line makes "who is next" obvious at a glance.', x: 'Minutes since <code>arrived</code> (to now)', y: 'Each truck on site (<code>done</code> = no): <code>trailer</code> · <code>carrier</code>', group: 'Colour by time on site; drop trailers in grey (no charge). No filter applies: this is every truck on site now.', action: 'Shipping moves the red and gold trucks to the front: assign a dock or release them now.' },
    draw(W, big) {
      const rs = ROWS.filter((r) => !r.done && passes(r, { date: false })).sort((a, b) => b.onsite - a.onsite)
      if (!rs.length) return { svg: '<p class="sub">No trucks on site that match the filters.</p>' }
      const bh = big ? 24 : 20, gap = big ? 14 : 10, H = 40 + rs.length * (bh + gap) + 26
      const f = { W, H: H + 14, l: big ? 230 : 190, r: 170, t: 20, b: 40 }
      const top = Math.ceil(Math.max(180, ...rs.map((r) => r.onsite)) / 60) * 60
      f.x = (v) => f.l + (v / top) * (W - f.l - f.r)
      let s = xGrid(f, top, 60, hrs, 'Time on site')
      s += `<line class="s-bad line dash" stroke-width="1.5" x1="${f.x(FREE)}" x2="${f.x(FREE)}" y1="${f.t - 8}" y2="${H - f.b}"/><text class="lab-bad" x="${f.x(FREE)}" y="${f.t - 10}" text-anchor="middle">2 free hours</text>`
      rs.forEach((r, i) => {
        const y = f.t + 8 + i * (bh + gap), m = r.onsite
        const cls = !r.pickup ? 'm-ghost' : m > FREE ? 'm-bad' : m > 90 ? 'm-gold' : 'm-blue'
        const stage = STAGE_NAMES[r.stage || 'yard']
        const accr = r.pickup ? Math.max(0, m - FREE) / 60 * RATE : 0
        s += `<text class="${m > FREE && r.pickup ? 'lab-bad' : 'lab'}" x="${f.l - 10}" y="${y + bh / 2 + 4}" text-anchor="end">${esc(`Trailer ${r.trailer} · ${r.cg.replace("Customer's own truck", 'Own truck')}`)}</text>`
        s += `<path class="${cls} mk g-right" style="--d:${i * 60}ms" d="${barH(f.l, y, f.x(m) - f.l, bh)}" ${tipAttr(`Trailer ${r.trailer}`, [`${r.cg} · ${r.customer}`, `${r.type} · ${stage}${r.dock ? ' · Dock ' + r.dock : ''}`, `On site ${dur(m)}`, r.pickup ? (m > FREE ? `<span class='tb'>${money(accr)} so far, +$75 an hour</span>` : `${dur(FREE - m)} of free time left`) : 'Drop trailer: no charge'], 'Tap for this truck')} data-act="truck:${r.id}"/>`
        s += `<text class="${m > FREE && r.pickup ? 'lab-bad' : 'lab-m'}" x="${f.x(m) + 8}" y="${y + bh / 2 + 4}">${dur(m)}${r.pickup && m > FREE ? ' · ' + money(accr) : ''} · ${stage}</text>`
      })
      const red = rs.filter((r) => r.pickup && r.onsite > FREE), gold = rs.filter((r) => r.pickup && r.onsite > 90 && r.onsite <= FREE)
      return {
        svg: svgWrap(W, H + 14, s, 'Trucks on site now'),
        legend: legend([['sq', 'm-blue', 'Under 90 minutes'], ['sq', 'm-gold', '90 minutes to 2 hours'], ['sq', 'm-bad', 'Past 2 hours'], ['sq', 'm-ghost', 'Drop trailer (no charge)']]),
        flag: red.length ? { bad: true, text: (() => { const late = red.filter((r) => r.lateMin != null && r.lateMin > 15).length, charged = red.filter((r) => !(r.lateMin != null && r.lateMin > 15) && (NOW - Math.max(r.arrived, r.appt || r.arrived)) / 60000 > FREE).length, early = red.length - late - charged; return `${red.length} on site over 2 hours: ${charged} charged${late ? `, ${late} arrived late (no charge)` : ''}${early ? `, ${early} came early (free time starts at the booking)` : ''} · ${gold.length} more within 30 minutes` })() } : { bad: false, text: gold.length ? `${gold.length} within 30 minutes of 2 hours` : 'No truck close to 2 hours' },
        table: { head: ['Trailer', 'Carrier', 'Type', 'Step', 'On site'], rows: rs.map((r) => [r.trailer, r.cg, r.type, STAGE_NAMES[r.stage || 'yard'], dur(r.onsite)]) },
      }
    },
  })
  
  def('stages', {
    tab: 'rt', span: 's5', live: true, q: 'Where are the trucks on site stuck right now?',
    sub: 'Pickups on site now, counted by the step they are in. Red is pickups already on site more than 90 minutes. Drop trailers are left out: they are never charged.',
    spec: { type: 'Stacked column, one column per step in visit order', why: 'Columns in the order a truck moves show the bottleneck as the tallest red column.', x: 'Current step, from <code>stage</code>', y: 'Number of trucks', group: 'Stacked by time on site: under 90 minutes, or more. No filter applies: this is every truck on site now.', action: 'A red column at "Waiting for a dock" means free a dock now; at "Release & check-out" means the paperwork is holding trucks.' },
    draw(W, big) {
      const rs = ROWS.filter((r) => !r.done && r.pickup && passes(r, { date: false }))
      const keys = ['orderWait', 'dock', 'preload', 'load', 'inspect', 'checkout']
      const data = keys.map((k) => { const t = rs.filter((r) => (r.stage || 'yard') === k); return { k, t, late: t.filter((r) => r.onsite > 90).length, n: t.length } })
      const H = big ? 420 : 260, f = { W, H, l: 40, r: 10, t: 30, b: 50 }
      const { top, step } = niceTop(Math.max(3, ...data.map((d) => d.n)), 3)
      f.y = (v) => f.t + (H - f.t - f.b) * (1 - v / top)
      let s = yGrid(f, top, Math.max(1, step), (v) => v, 'Trucks')
      const band = (W - f.l - f.r) / keys.length, bw = Math.min(big ? 40 : 24, band * 0.6)
      data.forEach((d, i) => {
        const cx = f.l + band * i + band / 2, x = cx - bw / 2
        const ok = d.n - d.late
        const yOk = f.y(ok)
        if (ok) s += `<path class="m-blue g-up" style="--d:${i * 70}ms" d="${barV(x, yOk, bw, f.y(0) - yOk, d.late ? 0 : 4)}"/>`
        if (d.late) { const y2 = f.y(d.n); s += `<path class="m-bad g-up" style="--d:${i * 70 + 150}ms" d="${barV(x, y2, bw, yOk - y2 - (ok ? 2 : 0))}"/>` }
        if (d.n) s += `<text class="${d.late ? 'lab-bad' : 'lab'}" x="${cx}" y="${f.y(d.n) - 6}" text-anchor="middle">${d.n}</text>`
        const words = STAGE_NAMES[d.k].replace('Drop trailer in the yard', 'Drop trailer parked').replace('Release & check-out', 'Release & check-out').split(' ')
        const half = Math.ceil(words.length / 2)
        s += `<text class="tick" x="${cx}" y="${H - f.b + 16}" text-anchor="middle">${esc(words.slice(0, half).join(' '))}</text><text class="tick" x="${cx}" y="${H - f.b + 30}" text-anchor="middle">${esc(words.slice(half).join(' '))}</text>`
        s += `<rect class="hit" x="${cx - band / 2}" y="${f.t}" width="${band}" height="${H - f.t - f.b}" ${tipAttr(STAGE_NAMES[d.k], [`${d.n} truck${d.n === 1 ? '' : 's'}`, d.late ? `<span class='tb'>${d.late} on site over 90 minutes</span>` : 'None over 90 minutes', ...d.t.slice(0, 4).map((r) => `Trailer ${r.trailer} · ${dur(r.onsite)}`)], d.n ? 'Tap to list these trucks' : '')} ${act('stage:' + d.k, STAGE_NAMES[d.k])}/>`
      })
      const worst = data.slice().sort((a, b) => b.late - a.late)[0]
      return {
        svg: svgWrap(W, H, s, 'Trucks on site by step'),
        legend: legend([['sq', 'm-blue', 'On site under 90 minutes'], ['sq', 'm-bad', 'On site over 90 minutes']]),
        flag: worst.late ? { bad: true, text: `${STAGE_NAMES[worst.k]} is holding ${worst.late} long-stay truck${worst.late > 1 ? 's' : ''}` } : { bad: false, text: 'No step is holding a long-stay truck' },
        table: { head: ['Step', 'Trucks', 'Over 90 minutes'], rows: data.map((d) => [STAGE_NAMES[d.k], d.n, d.late]) },
      }
    },
  })
  
  
  def('hist', {
    tab: 'yard', span: 's5', q: 'How many pickups stay close to, or past, the 2-hour line?',
    sub: 'Pickups counted by time on site, in 15-minute steps. Red is the part that was charged. A tall pile just past 2 hours means a small time saving would remove many charges.',
    spec: { type: 'Histogram (columns of 15-minute bins)', why: 'Shows the shape: whether charges come from a few very long stays or many trucks just over the line.', x: 'Time on site, <code>turn</code>, in 15-minute bins', y: 'Number of pickups', group: 'Pickups only. Bins from 2 hours up turn red. All sidebar filters apply.', action: 'Many trucks just past 2 hours: shave 15 minutes off a step (release, dock wait). A long tail: chase the few worst visits one by one.' },
    draw(W, big) {
      const rs = cur().filter((r) => r.pickup && r.done)
      const bins = []; for (let a = 30; a < 300; a += 15) bins.push({ a, b: a + 15, t: [] }); bins.push({ a: 300, b: Infinity, t: [] })
      rs.forEach((r) => { const b = bins.find((x) => r.turn < x.b) || bins[bins.length - 1]; if (r.turn >= 30) b.t.push(r); else bins[0].t.push(r) })
      const H = big ? 420 : 260, f = { W, H, l: 40, r: 10, t: 30, b: 36 }
      const { top, step } = niceTop(Math.max(4, ...bins.map((b) => b.t.length)), 4)
      f.y = (v) => f.t + (H - f.t - f.b) * (1 - v / top)
      let s = yGrid(f, top, step, (v) => v, 'Pickups')
      const band = (W - f.l - f.r) / bins.length, bw = Math.min(24, band - 2)
      bins.forEach((b, i) => {
        const x = f.l + band * i + (band - bw) / 2, n = b.t.length, nc = b.t.filter((r) => r.cost > 0).length, no = n - nc
        const tp = tipAttr(b.b === Infinity ? '5 hours or more' : `${dur(b.a)} to ${dur(b.b)}`, [`${n} pickup${n === 1 ? '' : 's'}`, nc ? `<span class='tb'>${nc} charged: ${money(sum(b.t, 'cost'))}</span>` : 'None charged', no && b.a >= FREE ? `${no} not charged (arrived late)` : ''].filter(Boolean), 'Tap to list these trucks')
        if (no) { const y = f.y(no); s += `<path class="m-blue mk g-up" style="--d:${i * 35}ms" d="${barV(x, y, bw, f.y(0) - y, nc ? 0 : 4)}" ${tp} ${act('bin:' + i, `${dur(b.a)}: ${n} pickups`)}/>` }
        if (nc) { const y0 = f.y(no), y = f.y(n); s += `<path class="m-bad mk g-up" style="--d:${i * 35 + 120}ms" d="${barV(x, y, bw, y0 - y - (no ? 2 : 0))}" ${tp} ${act('bin:' + i, `${dur(b.a)}: ${n} pickups`)}/>` }
        if (b.a % 60 === 0) s += `<text class="tick" x="${x + bw / 2}" y="${H - f.b + 16}" text-anchor="middle">${b.a / 60}h</text>`
      })
      const xl = f.l + band * bins.findIndex((b) => b.a === FREE) - 1
      s += `<line class="line s-bad dash" stroke-width="1.5" x1="${xl}" x2="${xl}" y1="${f.t - 6}" y2="${H - f.b}"/><text class="lab-bad" x="${xl + 6}" y="${f.t - 8}">Charges start</text>`
      s += `<text class="axis-t" x="${W - f.r}" y="${H - 2}" text-anchor="end">Time on site</text>`
      HIST_BINS = bins
      const near = rs.filter((r) => r.turn >= 105 && r.turn < FREE).length, justOver = rs.filter((r) => r.cost > 0 && r.detH <= 0.5).length
      return {
        svg: svgWrap(W, H, s, 'Pickups by time on site'),
        legend: legend([['sq', 'm-blue', 'Not charged'], ['sq', 'm-bad', 'Charged']]),
        flag: { bad: justOver > 0, text: `${justOver} pickups were charged for under 30 extra minutes · ${near} more left with 15 minutes or less to spare` },
        table: { head: ['Time on site', 'Pickups', 'Charges'], rows: bins.map((b) => [b.b === Infinity ? '5h or more' : `${dur(b.a)}–${dur(b.b)}`, b.t.length, money(sum(b.t, 'cost'))]) },
      }
    },
  })
  let HIST_BINS = []
  
  def('heat', {
    tab: 'dock', span: 's7', q: 'When do trucks wait longest before they get a dock?',
    sub: 'Average minutes from "order ready" to "dock assigned", by weekday and arrival hour. Darker is longer; a red outline is over the 15-minute target.',
    spec: { type: 'Heat map (weekday × hour)', why: 'Two time dimensions at once; the eye finds the dark, outlined cells, which are the hours to re-book.', x: 'Hour of arrival, from <code>arrived</code>', y: 'Weekday, from <code>day</code>', group: 'Colour: average <code>dockWait</code>. All trucks (pickups and drops). Sidebar filters apply.', action: 'Stop booking extra trucks into the red-outlined hours, or plan a sixth crew for them.' },
    draw(W, big) {
      const rs = cur().filter((r) => r.dockWait != null)
      const hours = []; for (let h = 5; h <= 19; h++) hours.push(h)
      const dows = [1, 2, 3, 4, 5, 6, 0], names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      const cells = dows.map((d) => hours.map((h) => { const t = rs.filter((r) => r.dow === d && r.hr === h); return { d, h, t, v: avg(t.map((r) => r.dockWait)) } }))
      const max = Math.max(20, ...cells.flat().map((c) => c.v || 0))
      const f = { W, l: 44, r: 8, t: 8, b: 26 }
      const cw = (W - f.l - f.r) / hours.length, ch = Math.min(big ? 46 : 32, cw * 0.95), H = f.t + ch * dows.length + f.b
      let s = ''
      cells.forEach((row, ri) => {
        s += `<text class="tick" x="${f.l - 8}" y="${f.t + ri * ch + ch / 2 + 4}" text-anchor="end">${names[ri]}</text>`
        row.forEach((c, ci) => {
          const x = f.l + ci * cw, y = f.t + ri * ch
          if (!c.t.length) { s += `<rect x="${x + 1.5}" y="${y + 1.5}" width="${cw - 3}" height="${ch - 3}" rx="5" fill="var(--field)"/>`; return }
          const tt = Math.min(1, c.v / max), bad = c.v > DOCK_WAIT_TARGET
          s += `<rect class="m-blue cellrect mk g-fade ${bad ? 'cell-bad' : ''}" style="--d:${(ri + ci) * 25}ms;fill-opacity:${(0.12 + 0.88 * tt).toFixed(2)}" x="${x + 1.5}" y="${y + 1.5}" width="${cw - 3}" height="${ch - 3}" rx="5" ${tipAttr(`${names[ri]}, ${hourLabel(c.h)}–${hourLabel(c.h + 1)}`, [`${c.t.length} truck${c.t.length === 1 ? '' : 's'} arrived`, `${bad ? "<span class='tb'>" : ''}Waited ${dur(c.v)} for a dock on average${bad ? '</span>' : ''}`, `Charges: ${money(sum(c.t, 'cost'))}`], 'Tap to list these trucks')} ${act(`cell:${c.d}:${c.h}`, `${names[ri]} ${hourLabel(c.h)}`)}/>`
          if (big && cw > 40) s += `<text class="lab" x="${x + cw / 2}" y="${y + ch / 2 + 4}" text-anchor="middle" style="fill:${tt > 0.55 ? '#fff' : 'var(--ink)'};pointer-events:none">${Math.round(c.v)}</text>`
        })
      })
      hours.forEach((h, ci) => { if (ci % (cw < 34 ? 2 : 1) === 0) s += `<text class="tick" x="${f.l + ci * cw + cw / 2}" y="${H - 8}" text-anchor="middle">${h % 12 || 12}${h < 12 ? 'a' : 'p'}</text>` })
      const flat = cells.flat().filter((c) => c.t.length >= 3).sort((a, b) => b.v - a.v)
      const worst = flat[0]
      const badN = cells.flat().filter((c) => c.t.length && c.v > DOCK_WAIT_TARGET).length
      const scale = `<span class="lg"><svg width="90" height="12"><defs><linearGradient id="hg"><stop offset="0" stop-color="var(--blue)" stop-opacity=".12"/><stop offset="1" stop-color="var(--blue)"/></linearGradient></defs><rect width="90" height="12" rx="3" fill="url(#hg)"/></svg>0 to ${Math.round(max)} min</span>`
      return {
        svg: svgWrap(W, H, s, 'Average wait for a dock by weekday and hour'),
        legend: scale + legend([['ring', '', 'Over the 15-minute target']]),
        flag: worst ? { bad: worst.v > DOCK_WAIT_TARGET, text: `${badN} hour slots where the wait for a dock is over target · worst: ${names[dows.indexOf(worst.d)]} ${hourLabel(worst.h)}, ${dur(worst.v)}` } : { bad: false, text: 'Not enough trucks to compare hours' },
        table: { head: ['Weekday', 'Hour', 'Trucks', 'Average wait for a dock'], rows: cells.flat().filter((c) => c.t.length).map((c) => [names[dows.indexOf(c.d)], hourLabel(c.h), c.t.length, dur(c.v)]) },
      }
    },
  })
  
  def('docks', {
    tab: 'dock', span: 's5', q: 'Once a truck is at a dock, does any dock hold it too long?',
    sub: 'Average minutes a truck spends at each dock: getting ready, loading and inspection. The green band is the 45–85 minute target; red is over it.',
    spec: { type: 'Column chart with a target band', why: 'The docks compare side by side; the band shows which are inside the target at a glance.', x: 'Dock, <code>dock</code>', y: 'Average of <code>preload</code> + <code>load</code> + <code>inspect</code>, minutes', group: 'All trucks with a dock. Tap a column to filter the page to that dock; the other docks stay, greyed.', action: 'Look at the crew and equipment on the red docks; move the next pickups to the fastest dock.' },
    draw(W, big) {
      const rs = cur({ skip: 'dock' }).filter((r) => r.dock && r.preload != null && r.load != null && r.inspect != null)
      const docks = DOCKS.map((d) => { const t = rs.filter((r) => String(r.dock) === d); return { d, n: t.length, v: avg(t.map((r) => r.preload + r.load + r.inspect)) } })
      const H = big ? 420 : 260, f = { W, H, l: 60, r: 10, t: 30, b: 44 }
      const { top, step } = niceTop(Math.max(100, ...docks.map((d) => d.v || 0)), 4)
      f.y = (v) => f.t + (H - f.t - f.b) * (1 - v / top)
      let s = `<rect class="band" x="${f.l}" width="${W - f.l - f.r}" y="${f.y(DOCK_BAND[1])}" height="${f.y(DOCK_BAND[0]) - f.y(DOCK_BAND[1])}"/>` + yGrid(f, top, step, (v) => v + ' min', 'Minutes at the dock')
      s += `<text class="lab-m" x="${W - f.r - 4}" y="${f.y(DOCK_BAND[1]) - 5}" text-anchor="end">Target 45–85 min</text>`
      const band = (W - f.l - f.r) / docks.length, bw = Math.min(big ? 44 : 24, band * 0.55)
      docks.forEach((d, i) => {
        const cx = f.l + band * i + band / 2, bad = d.v > DOCK_BAND[1], y = f.y(d.v || 0), sel = S.docks.has(d.d), dimOn = isDim('dock', d.d)
        if (d.v != null) s += `<path class="${bad ? 'm-bad' : 'm-blue'} mk g-up" style="--d:${i * 70}ms${sel ? ';stroke:var(--ink);stroke-width:2' : dimOn ? ';opacity:.28' : ''}" d="${barV(cx - bw / 2, y, bw, f.y(0) - y)}" ${tipAttr(`Dock ${d.d}`, [`${bad ? "<span class='tb'>" : ''}${dur(d.v)} per truck on average${bad ? '</span>' : ''}`, `${d.n} loads`], sel ? 'Tap to remove this filter' : 'Tap to look at this dock only')} ${act('dock:' + d.d, `Dock ${d.d}: ${dur(d.v)}`)}/>`
        s += `<text class="${bad ? 'lab-bad' : 'lab'}" x="${cx}" y="${y - 6}" text-anchor="middle">${Math.round(d.v || 0)}</text>`
        s += `<text class="lab" x="${cx}" y="${H - f.b + 17}" text-anchor="middle">Dock ${d.d}</text><text class="tick" x="${cx}" y="${H - f.b + 32}" text-anchor="middle">${d.n} loads</text>`
      })
      const bad = docks.filter((d) => d.v > DOCK_BAND[1])
      return {
        svg: svgWrap(W, H, s, 'Average minutes at each dock'),
        legend: legend([['sq', 'm-blue', 'Inside target'], ['sq', 'm-bad', 'Over 85 minutes'], ['band', '', 'Target band']]),
        flag: bad.length ? { bad: true, text: `Dock ${bad.map((d) => d.d).join(', ')} over target` } : { bad: false, text: 'Time at every dock is inside target (waiting for a dock is a separate chart)' },
        table: { head: ['Dock', 'Loads', 'Average minutes at the dock'], rows: docks.map((d) => ['Dock ' + d.d, d.n, dur(d.v)]) },
      }
    },
  })
  
  def('pareto', {
    tab: 'cost', span: 's6', q: 'What causes our waiting charges?',
    sub: 'Our waiting charges by reason, biggest first. A truck that ran over in two of our steps is shared between them by the extra minutes in each. Solid blue reasons are ours to fix; grey hatching has no reason yet. Charges on the carrier’s side are not counted here: they are in “What can we send back to carriers?”. The running share is on the right.',
    spec: { type: 'Ranked horizontal bars (Pareto) with a running share', why: 'Ranking shows the 1–2 reasons worth most of the money; colour splits what we fix from what we dispute.', x: 'Sum of <code>detH</code> × $75', y: 'Delay reason, <code>reason</code>', group: 'Colour by whose side the reason is on. Tap a bar to filter the page to that reason; the other reasons stay, greyed.', action: 'Give the top blue reason to its owner with a target; ask Shipping to pick a reason for the grey part.' },
    draw(W, big) {
      const rs = cur({ skip: 'reason' }).filter((r) => r.cost > 0)
      const by = {}; rs.forEach((r) => partsOf(r, 'reason').forEach(([k, v]) => { by[k] = by[k] || { k, v: 0, n: 0 }; by[k].v += v; by[k].n++ }))
      const data = Object.values(by).sort((a, b) => b.v - a.v)
      if (!data.length) return { svg: '<p class="sub">No charges in these days.</p>' }
      const total = sum(data, 'v'); let cum = 0
      const rh = big ? 44 : 34, H = 20 + data.length * rh + 30
      const f = { W, H, l: big ? 210 : 170, r: 120, t: 10, b: 24 }
      const { top, step } = niceTop(data[0].v, 4)
      f.x = (v) => f.l + (v / top) * (W - f.l - f.r)
      let s = xGrid(f, top, step, (v) => (v >= 1000 ? '$' + v / 1000 + 'k' : money(v)), '')
      data.forEach((d, i) => {
        const R = REASONS[d.k] || REASONS.none; cum += d.v
        const y = f.t + 6 + i * rh, bh = Math.min(24, rh - 10), cls = R.side === 'us' ? 'm-blue' : R.side === 'carrier' ? 'm-carrier' : 'm-none', sel = S.reasons.has(d.k), dimOn = isDim('reason', d.k)
        const big1 = R.side === 'us' && d.v / total >= 0.25
        s += `<text class="${big1 ? 'lab-bad' : 'lab'}" x="${f.l - 10}" y="${y + bh / 2 + 4}" text-anchor="end">${esc(R.label)}</text>`
        s += `<path class="${cls} mk g-right" style="--d:${i * 80}ms${sel ? ';stroke:var(--ink);stroke-width:2' : dimOn ? ';opacity:.28' : ''}" d="${barH(f.l, y, f.x(d.v) - f.l, bh)}" ${tipAttr(R.label, [`${money(d.v)} · ${d.n} truck${d.n === 1 ? '' : 's'}`, `${SIDE_LABEL[R.side]} · owner: ${R.owner}`, `${pct(d.v / total)} of our charges`], sel ? 'Tap to remove this filter' : 'Tap to filter by this reason')} ${act('reason:' + d.k, R.label)}/>`
        s += `<text class="${big1 ? 'lab-bad' : 'lab'}" x="${f.x(d.v) + 8}" y="${y + bh / 2 + 4}">${money(d.v)}</text>`
        s += `<text class="lab-m" x="${W - 4}" y="${y + bh / 2 + 4}" text-anchor="end">${pct(cum / total)} so far</text>`
      })
      // Red only when one of our reasons is 1 in 4 or more of our charges, or over 10% has no reason.
      const us = sum(data.filter((d) => sideOf(d.k) === 'us'), 'v'), noneShare = (total - us) / total
      const topUs = data.find((d) => sideOf(d.k) === 'us'), topShare = topUs ? topUs.v / total : 0
      const reasonTxt = noneShare > 0.005 ? `${pct(noneShare)} has no reason yet` : 'every charge has a reason'
      const pFlag = topShare >= 0.25
        ? `Top: ${REASONS[topUs.k].label}, ${money(topUs.v)}, ${pct(topShare)} of our charges · ${reasonTxt}`
        : `No single reason is more than 1 in 4 of our charges · ${reasonTxt}`
      return {
        svg: svgWrap(W, H, s, 'Waiting charges by reason'),
        legend: legend([['sq', 'm-blue', 'Our side, to fix'], ['sq', 'm-none', 'No reason given']]),
        flag: { bad: topShare >= 0.25 || noneShare > 0.1, text: pFlag },
        table: { head: ['Reason', 'Whose side', 'Trucks', 'Charges', 'Share'], rows: data.map((d) => { const R = REASONS[d.k] || REASONS.none; return [R.label, SIDE_LABEL[R.side], d.n, money(d.v), pct(d.v / total)] }) },
      }
    },
  })
  
  def('carriers', {
    tab: 'cost', span: 's6', q: 'Which carriers do our delays cost us the most with?',
    qd() { const rf = partActive() && rFocus(); return rf && !pickFocus() ? `Which carriers does ${rf.label} cost us the most with?` : null },
    sub: 'Our waiting charges per carrier: solid blue has a reason on our side, grey hatching has no reason yet. Charges on the carrier’s side are left out; they are in “What can we send back to carriers?”. Red labels are carriers costing more than $15 for every pickup (to confirm).',
    spec: { type: 'Stacked horizontal bars, sorted by total', why: 'Total and split read in one bar; sorting puts the biggest bill on top.', x: 'Sum of <code>detH</code> × $75', y: 'Carrier, <code>carrier</code> (customers’ own trucks grouped)', group: 'Our side and no reason given, stacked; the carrier’s side is not counted. Tap a bar for that carrier’s scorecard. A carrier picked in the filters is highlighted and the rest greyed.', action: 'For the top carrier, give its trucks earlier bookings or a held dock.' },
    draw(W, big) {
      const rs = cur({ skip: 'carrier' })
      const data = CARRIERS.map((c) => { const t = rs.filter((r) => r.cg === c); const ch = t.filter((r) => r.cost > 0); return { c, pick: t.filter((r) => r.pickup).length, us: sum(ch.filter((r) => sideOf(r.rs) === 'us'), 'cost'), ca: sum(t, 'disp'), full: sum(t, (r) => r.full ?? r.cost), no: sum(ch.filter((r) => sideOf(r.rs) === 'none'), 'cost') } }).map((d) => ({ ...d, v: d.us + d.no })).filter((d) => d.pick).sort((a, b) => b.v - a.v)
      const rh = big ? 44 : 34, H = 20 + data.length * rh + 30
      const f = { W, H, l: big ? 200 : 160, r: 160, t: 10, b: 24 }
      const pa = partActive()
      const { top, step } = niceTop(Math.max(100, ...data.map((d) => d.full)), 4)
      f.x = (v) => f.l + (v / top) * (W - f.l - f.r)
      let s = xGrid(f, top, step, (v) => (v >= 1000 ? '$' + v / 1000 + 'k' : money(v)), '')
      data.forEach((d, i) => {
        const y = f.t + 6 + i * rh, bh = Math.min(24, rh - 10), per = d.pick ? d.v / d.pick : 0, bad = per > PER_PICKUP_TARGET, sel = S.carriers.has(d.c), dimOn = isDim('carrier', d.c)
        s += `<text class="${dimOn ? 'lab-m' : bad ? 'lab-bad' : 'lab'}" x="${f.l - 10}" y="${y + bh / 2 + 4}" text-anchor="end">${esc(d.c)}</text>`
        if (pa && d.full > d.v) s += `<path class="m-ghost" style="opacity:.45;pointer-events:none" d="${barH(f.l, y, Math.max(1, f.x(d.full) - f.l - 2), bh)}"/>`
        let x = f.l
        ;[['us', 'm-blue'], ['no', 'm-none']].forEach(([k, cls], j) => {
          if (!d[k]) return
          const w = f.x(d[k]) - f.l
          s += `<path class="${cls} mk g-right" style="--d:${i * 70 + j * 120}ms${sel ? ';stroke:var(--ink);stroke-width:2' : dimOn ? ';opacity:.28' : ''}" d="${barH(x, y, Math.max(1, w - 2), bh, j === 1 || !d.no ? 4 : 0)}" ${tipAttr(d.c, [...(pa ? [`All our charges: ${money(d.full)}`] : []), `Our side: ${money(d.us)}`, d.no ? `No reason given: ${money(d.no)}` : '', d.ca ? `Not counted: ${money(d.ca)} on the carrier’s side, to dispute` : '', `${d.pick} pickups · ${bad ? "<span class='tb'>" : ''}${money(per)} per pickup${bad ? '</span>' : ''}`].filter(Boolean), 'Tap for this carrier’s scorecard')} ${act('carrier:' + d.c, d.c)}/>`
          x += w
        })
        s += `<text class="${bad ? 'lab-bad' : 'lab'}" x="${f.x(pa ? d.full : d.v) + 8}" y="${y + bh / 2 + 4}">${money(d.v)}${pa ? ` <tspan class="lab-m">of ${money(d.full)}</tspan>` : ''}${bad ? ' ▲' : ''}</text><text class="lab-m" x="${W - 4}" y="${y + bh / 2 + 4}" text-anchor="end">${money(per)} a pickup</text>`
      })
      const ca = sum(data.filter((d) => !S.carriers.size || S.carriers.has(d.c)), 'ca')
      return {
        svg: svgWrap(W, H, s, 'Our waiting charges by carrier'),
        legend: legend([['sq', 'm-blue', 'Our side'], ['sq', 'm-none', 'No reason given'], ...(pa ? [['sq', 'm-ghost', 'All our charges (faded)']] : [])]),
        flag: data.length && data[0].v ? { bad: data[0].pick && data[0].v / data[0].pick > PER_PICKUP_TARGET, text: `Top: ${data[0].c}, ${money(data[0].v)} on our side${ca && !pa ? ` · ${money(ca)} on the carrier’s side not counted` : ''}` } : { bad: false, text: 'No charges on our side in these days' },
        table: { head: ['Carrier', 'Pickups', 'Our side', 'No reason', 'Our total', 'Per pickup', 'Carrier’s side (not counted)'], rows: data.map((d) => [d.c, d.pick, money(d.us), money(d.no), money(d.v), money(d.pick ? d.v / d.pick : 0), money(d.ca)]) },
      }
    },
  })
  
  const perPickup = (rows) => (rows.length ? sum(rows, 'cost') / rows.length : 0)
  def('weeks', {
    tab: 'cost', wide: true, q: 'Are we paying less for every pickup, week by week?',
    sub: 'Waiting charges divided by pickups, one column per week. A red column is a week that cost more per pickup than the one before.',
    spec: { type: 'Column chart, one column per week', why: 'Per-pickup cost removes the effect of busy and quiet weeks, so every column is fair to compare.', x: 'Week, from <code>day</code>', y: 'Sum of <code>detH</code> × $75 ÷ number of pickups', group: 'Every pickup in the plant. The date filter doesn’t change this chart: it always shows every week. Tap a week to set the dates to it.', action: 'If a week turns red, set the dates to it and look at which reason and step ran over that week.' },
    draw(W, big) {
      const dw = digitalWeeks().map((w) => { const t = w.rows.filter((r) => r.pickup); return { label: w.label, sub: `${fmtDay(w.from)} – ${fmtDay(w.to)}`, v: perPickup(t), n: t.length, from: w.from, to: w.to, rows: t } })
      if (!dw.length) return { svg: '<p class="sub">No weeks to show yet.</p>' }
      const items = dw.map((w, i) => {
        const prev = i > 0 ? dw[i - 1].v : null, worse = prev != null && w.v > prev + 0.5
        return { label: w.label, v: Math.max(w.v, 0.01), cls: worse ? 'm-bad' : 'm-teal', bad: worse, txt: money(w.v), tip: [`Week of ${w.label}`, w.sub, `${money(w.v)} per pickup`, `${w.n} pickups`], act: `range:${w.from}:${w.to}`, hint: 'Tap to set the dates to this week' }
      })
      const last4 = dw.slice(-4), prev4 = dw.slice(-8, -4), s4 = perPickup(last4.flatMap((w) => w.rows)), p4 = prev4.length ? perPickup(prev4.flatMap((w) => w.rows)) : null
      const up = dw.filter((w, i) => i && w.v > dw[i - 1].v + 0.5).length
      return {
        svg: colChart(W, big, { items, fmt: (v) => '$' + Math.round(v), title: 'Charges per pickup', tickW: 56, aria: 'Charges per pickup by week' }),
        legend: legend([['sq', 'm-teal', 'Week'], ['sq', 'm-bad', 'Costlier than the week before']]),
        flag: { bad: p4 != null && s4 > p4 + 0.5, text: `Last ${last4.length} weeks ${money(s4)} a pickup${p4 != null ? `, against ${money(p4)} the ${prev4.length} weeks before` : ''} · ${up} of ${dw.length} weeks costlier than the week before` },
        table: { head: ['Week', 'Pickups', 'Charges per pickup'], rows: dw.map((w) => ['Week of ' + w.label + ' (' + w.sub + ')', w.n, money(w.v)]) },
      }
    },
  })

  def('custorder', {
    tab: 'cs', span: 's6', q: 'Is each customer’s order ready when their truck arrives?',
    sub: 'Average minutes from check-in until Shipping marks the order ready. Over 15 minutes (red) means the driver sat waiting for us, not the dock.',
    spec: { type: 'Column chart with a target line', why: 'Seven customers compare easily as columns; one target line shows who is over.', x: 'Customer, <code>customer</code>', y: 'Average <code>orderWait</code>, minutes', group: 'All trucks with an order-ready time. Tap a column for that customer’s scorecard. A picked customer is highlighted and the rest greyed.', action: 'Stage red customers’ orders before the booked time; ask Production to run their product first.' },
    draw(W, big) {
      const rs = cur().filter((r) => r.orderWait != null)
      const data = CUSTOMERS.map((c) => { const t = rs.filter((r) => r.customer === c); return { c, n: t.length, v: avg(t.map((r) => r.orderWait)) } }).filter((d) => d.n).sort((a, b) => b.v - a.v)
      const H = big ? 420 : 270, f = { W, H, l: 60, r: 10, t: 30, b: 50 }
      const { top, step } = niceTop(Math.max(ORDER_TARGET * 1.6, ...data.map((d) => d.v)), 4)
      f.y = (v) => f.t + (H - f.t - f.b) * (1 - v / top)
      let s = yGrid(f, top, step, (v) => v + ' min', 'Waiting for the order')
      s += `<line class="line s-bad dash" stroke-width="1.5" x1="${f.l}" x2="${W - f.r}" y1="${f.y(ORDER_TARGET)}" y2="${f.y(ORDER_TARGET)}"/><text class="lab-bad" x="${W - f.r}" y="${f.y(ORDER_TARGET) - 6}" text-anchor="end">Target 15 min</text>`
      const band = (W - f.l - f.r) / data.length, bw = Math.min(big ? 44 : 24, band * 0.5)
      data.forEach((d, i) => {
        const cx = f.l + band * i + band / 2, y = f.y(d.v), bad = d.v > ORDER_TARGET, dimOn = isDim('customer', d.c)
        s += `<path class="${bad ? 'm-bad' : 'm-blue'} mk g-up" style="--d:${i * 70}ms${dimOn ? ';opacity:.28' : ''}" d="${barV(cx - bw / 2, y, bw, f.y(0) - y)}" ${tipAttr(d.c, [`${bad ? "<span class='tb'>" : ''}${dur(d.v)} waiting for the order${bad ? '</span>' : ''}`, `${d.n} trucks`], 'Tap for this customer’s scorecard')} ${act('customer:' + d.c, d.c)}/>`
        s += `<text class="${bad ? 'lab-bad' : 'lab'}" x="${cx}" y="${y - 6}" text-anchor="middle">${Math.round(d.v)}</text>`
        const w = d.c.split(' ')
        s += `<text class="tick" x="${cx}" y="${H - f.b + 16}" text-anchor="middle">${esc(w[0])}</text><text class="tick" x="${cx}" y="${H - f.b + 30}" text-anchor="middle">${esc(w.slice(1).join(' '))}</text>`
      })
      const bad = data.filter((d) => d.v > ORDER_TARGET)
      return {
        svg: svgWrap(W, H, s, 'Minutes waiting for the order by customer'),
        legend: legend([['sq', 'm-blue', 'Within 15 minutes'], ['sq', 'm-bad', 'Over 15 minutes']]),
        flag: bad.length ? { bad: true, text: `Orders late for ${bad.map((d) => d.c).join(', ')}` } : { bad: false, text: 'Orders ready on time for every customer' },
        table: { head: ['Customer', 'Trucks', 'Average wait for the order'], rows: data.map((d) => [d.c, d.n, dur(d.v)]) },
      }
    },
  })
  
  // ---------- shared chart builders (more charts) ----------
  const LISTS = {}
  const listAct = (key, title, tag, rows, extra) => { LISTS[key] = { title, tag, rows, extra }; return 'list:' + key }
  const RAMP = [0.22, 0.35, 0.48, 0.6, 0.73, 0.86, 1]
  const rampLg = (labels, ops) => labels.map((l, i) => `<span class="lg"><svg width="14" height="14"><rect width="14" height="14" rx="3" class="m-blue" style="fill-opacity:${ops[i]}"/></svg>${l}</span>`).join('')
  const pctl = (arr, p) => { const a = arr.filter(Number.isFinite).sort((x, y) => x - y); if (!a.length) return null; const i = (a.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return a[lo] + (a[hi] - a[lo]) * (i - lo) }
  const kfmt = (v) => (v >= 1000 ? '$' + (Math.round(v / 100) / 10) + 'k' : money(v))
  const segTot = (d) => (d.segs ? sum(d.segs, 'v') : d.v || 0)
  const tipOf = (d, hint) => (d.tip ? tipAttr(d.tip[0], d.tip.slice(1).filter(Boolean), d.hint ?? hint ?? (d.act ? 'Tap for more' : '')) : '')
  const SHORT_STAGE = (r) => (r.type === 'Drop trailer' ? 'Drop trailer' : STAGE_NAMES[r.stage || 'yard'])
  
  // Columns (optionally stacked). items: {label, label2, v | segs:[{v, cls, style}], cls, bad, txt, tip:[title, ...lines], act}
  function colChart(W, big, o) {
    const H = o.H || (big ? 420 : 270), f = { W, H, l: o.l || 54, r: 12, t: 30, b: o.b || 46 }
    const nt = o.top ? { top: o.top, step: o.step } : niceTop(Math.max(o.minTop || 0, o.target ? o.target.v * 1.25 : 0, ...o.items.map(segTot)), 4)
    f.y = (v) => f.t + (H - f.t - f.b) * (1 - Math.min(v, nt.top) / nt.top)
    let s = yGrid(f, nt.top, nt.step, o.fmt, o.title)
    const n = o.items.length, band = (W - f.l - f.r) / n, bw = Math.min(big ? 48 : 28, band * 0.62)
    const every = Math.max(1, Math.ceil(n / ((W - f.l) / (o.tickW || 46))))
    o.items.forEach((d, i) => {
      const cx = f.l + band * i + band / 2, x = cx - bw / 2, t = segTot(d)
      s += `<rect class="hit" x="${cx - band / 2}" y="${f.t}" width="${band}" height="${H - f.t - f.b}" ${tipOf(d)} ${d.act ? act(d.act, `${d.label} ${d.label2 || ''}: ${d.txt ?? o.fmt(t)}`) : ''}/>`
      const segs = (d.segs || [{ v: d.v, cls: d.cls }]).filter((g) => g.v > 0)
      let base = 0
      segs.forEach((g, j) => { const y0 = f.y(base), y1 = f.y(base + g.v); s += `<path class="${g.cls} g-up" style="--d:${i * 45 + j * 110}ms;pointer-events:none;${g.style || ''}${d.dim ? ';opacity:.28' : ''}" d="${barV(x, y1, bw, Math.max(1, y0 - y1 - (j ? 2 : 0)), j === segs.length - 1 ? 4 : 0)}"/>`; base += g.v })
      if (o.labels !== false && t > 0) s += `<text class="${d.dim ? 'lab-m' : d.bad ? 'lab-bad' : 'lab'}" x="${cx}" y="${f.y(t) - 6}" text-anchor="middle" style="pointer-events:none">${d.txt ?? o.fmt(t)}${d.bad ? ' ▲' : ''}</text>`
      if (i % every === 0) s += `<text class="tick" x="${cx}" y="${H - f.b + 16}" text-anchor="middle">${esc(d.label)}</text>${d.label2 ? `<text class="tick" x="${cx}" y="${H - f.b + 30}" text-anchor="middle">${esc(d.label2)}</text>` : ''}`
    })
    if (o.target) s += `<line class="line s-bad dash" stroke-width="1.5" x1="${f.l}" x2="${W - f.r}" y1="${f.y(o.target.v)}" y2="${f.y(o.target.v)}" style="pointer-events:none"/><text class="lab-bad" x="${W - f.r}" y="${f.t - 14}" text-anchor="end">- - ${o.target.label}</text>`
    if (o.extra) s += o.extra(f, band)
    return svgWrap(W, H, s, o.aria)
  }
  
  // Horizontal bars, one row each (optionally stacked). items: {label, v | segs, cls, bad, txt, right, tip, act}
  function barList(W, big, o) {
    const rh = o.rh || (big ? 44 : 34), H = 14 + o.items.length * rh + 26
    const f = { W, H, l: o.left || (big ? 200 : 160), r: o.right ?? 120, t: 8, b: 24 }
    const nt = o.top ? { top: o.top, step: o.step } : niceTop(Math.max(o.minTop || 0, o.target ? o.target.v * 1.15 : 0, ...o.items.map(segTot)), 4)
    f.x = (v) => f.l + (Math.min(v, nt.top) / nt.top) * (W - f.l - f.r)
    let s = ''
    if (o.band) s += `<rect class="band" x="${f.x(o.band[0])}" width="${f.x(o.band[1]) - f.x(o.band[0])}" y="${f.t}" height="${H - f.t - f.b}"/>`
    s += xGrid(f, nt.top, nt.step, o.fmt, '')
    o.items.forEach((d, i) => {
      const y = f.t + 6 + i * rh, bh = Math.min(22, rh - 12), t = segTot(d), cy = y + bh / 2 + 4
      s += `<rect class="hit" x="0" y="${y - (rh - bh) / 2}" width="${W}" height="${rh}" ${tipOf(d)} ${d.act ? act(d.act, `${d.label}: ${d.txt ?? o.fmt(t)}`) : ''}/>`
      s += `<text class="${d.dim ? 'lab-m' : d.bad ? 'lab-bad' : 'lab'}" x="${f.l - 10}" y="${cy}" text-anchor="end" style="pointer-events:none">${esc(d.label)}</text>`
      const segs = (d.segs || [{ v: d.v, cls: d.cls }]).filter((g) => g.v > 0)
      let base = 0
      segs.forEach((g, j) => { const x0 = f.x(base), x1 = f.x(base + g.v), last = j === segs.length - 1; s += `<path class="${g.cls} g-right" style="--d:${i * 60 + j * 110}ms;pointer-events:none;${g.style || ''}${d.dim ? ';opacity:.28' : ''}" d="${barH(x0, y, Math.max(1, x1 - x0 - (last ? 0 : 2)), bh, last ? 4 : 0)}"/>`; base += g.v })
      const txt = d.txt ?? (t > 0 ? o.fmt(t) : '')
      if (txt) s += `<text class="${d.dim ? 'lab-m' : d.bad ? 'lab-bad' : 'lab'}" x="${f.x(Math.min(t, nt.top)) + 8}" y="${cy}" style="pointer-events:none">${txt}${d.bad && d.mark !== false ? ' ▲' : ''}</text>`
      if (d.right) s += `<text class="${d.badRight ? 'lab-bad' : 'lab-m'}" x="${W - 4}" y="${cy}" text-anchor="end" style="pointer-events:none">${esc(d.right)}</text>`
    })
    if (o.target) s += `<line class="line s-bad dash" stroke-width="1.5" x1="${f.x(o.target.v)}" x2="${f.x(o.target.v)}" y1="${f.t}" y2="${H - f.b}" style="pointer-events:none"/><text class="lab-bad" x="${f.x(o.target.v) + 5}" y="${H - f.b - 4}">${o.target.label}</text>`
    return svgWrap(W, H, s, o.aria)
  }
  
  // Line with dots. pts: {label, label2, v (null = no data), cls, bad, tip, act, show}
  function lineChart(W, big, o) {
    const H = big ? 420 : 270, f = { W, H, l: o.l || 54, r: 18, t: 30, b: 46 }
    const vals = o.pts.map((p) => p.v).filter((v) => v != null)
    const nt = o.top ? { top: o.top, step: o.step } : niceTop(Math.max(o.minTop || 0, o.target ? o.target.v * 1.25 : 0, ...vals, ...(o.ghost || []).filter((v) => v != null)), 4)
    f.y = (v) => f.t + (H - f.t - f.b) * (1 - Math.min(v, nt.top) / nt.top)
    const n = o.pts.length, band = (W - f.l - f.r) / n, x = (i) => f.l + band * i + band / 2
    let s = yGrid(f, nt.top, nt.step, o.fmt, o.title)
    if (o.target) s += `<line class="line s-bad dash" stroke-width="1.5" x1="${f.l}" x2="${W - f.r}" y1="${f.y(o.target.v)}" y2="${f.y(o.target.v)}"/><text class="lab-bad" x="${W - f.r}" y="${f.t - 14}" text-anchor="end">- - ${o.target.label}</text>`
    const path = (arr) => { let d = '', on = false; arr.forEach((v, i) => { if (v == null) { on = false; return } d += `${on ? 'L' : 'M'}${x(i).toFixed(1)},${f.y(v).toFixed(1)}`; on = true }); return d }
    if (o.ghost) s += `<path class="line s-ghost dash g-fade" style="--d:250ms" d="${path(o.ghost)}"/>`
    const main = o.pts.map((p) => p.v)
    const known = main.map((v, i) => (v == null ? -1 : i)).filter((i) => i >= 0)
    if (o.area && known.length > 1) s += `<path class="area g-fade" d="${path(main)}L${x(known[known.length - 1])},${f.y(0)}L${x(known[0])},${f.y(0)}Z"/>`
    s += `<path class="line ${o.stroke || 's-blue'} g-draw" pathLength="1" d="${path(main)}"/>`
    const every = Math.max(1, Math.ceil(n / ((W - f.l) / (o.tickW || 46))))
    o.pts.forEach((p, i) => {
      s += `<rect class="hit" x="${x(i) - band / 2}" y="${f.t}" width="${band}" height="${H - f.t - f.b}" ${tipOf(p)} ${p.act ? act(p.act, `${p.label}: ${p.v == null ? '—' : o.fmt(p.v)}`) : ''}/><line class="vguide" x1="${x(i)}" x2="${x(i)}" y1="${f.t}" y2="${H - f.b}"/>`
      if (p.v != null && (o.dots !== false || p.show)) s += `<circle class="${p.cls || (p.bad ? 'm-bad' : 'm-blue')} ring g-pop" style="--d:${400 + i * 30}ms;pointer-events:none" cx="${x(i)}" cy="${f.y(p.v)}" r="${p.bad || p.show ? 6 : 4.5}"/>`
      if (p.v != null && p.show) s += `<text class="${p.bad ? 'lab-bad' : 'lab'}" x="${x(i)}" y="${f.y(p.v) - 11}" text-anchor="middle" style="pointer-events:none">${p.txt ?? o.fmt(p.v)}</text>`
      if (i % every === 0) s += `<text class="tick" x="${x(i)}" y="${H - f.b + 16}" text-anchor="middle">${esc(p.label)}</text>${p.label2 ? `<text class="tick" x="${x(i)}" y="${H - f.b + 30}" text-anchor="middle">${esc(p.label2)}</text>` : ''}`
    })
    if (o.extra) s += o.extra(f, x)
    return svgWrap(W, H, s, o.aria)
  }
  
  // Weeks of the sample (digital), 3+ days each
  function digitalWeeks() {
    const out = []
    for (let k = FIRST; k <= LAST; k = addDays(k, 7)) {
      const to = addDays(k, 6) > LAST ? LAST : addDays(k, 6)
      if (dayCount(k, to) < 3) continue
      out.push({ from: k, to, label: fmtDay(k), rows: ROWS.filter((r) => r.day >= k && r.day <= to && passes(r, { date: false })) })
    }
    return out
  }
  const daysInRange = () => { const d = []; for (let k = S.from; k <= S.to; k = addDays(k, 1)) d.push(k); return d }
  const dayStart = (k) => new Date(k + 'T00:00').getTime()
  // Money a pickup had run up by time T (ms)
  function accrued(r, T) {
    if (!r.pickup) return 0
    if (r.disp) return 0
    if (r.done) { if (!r.detH) return 0; const a0 = r.left - r.detH * 3600000; return (Math.max(0, Math.min(T, r.left) - a0) / 3600000) * RATE }
    if (r.lateMin != null && r.lateMin > 15) return 0
    const a0 = Math.max(r.arrived, r.appt || r.arrived) + FREE * 60000
    return (Math.max(0, Math.min(T, NOW) - a0) / 3600000) * RATE
  }
  const dockEnd = (r) => (r.loadFinishedAt ? r.loadFinishedAt + (r.inspect || 0) * 60000 : r.left || NOW)
  
  // ================= Real-time =================
  def('rtdocks', {
    tab: 'rt', live: true, q: 'Is any dock free while a truck waits for one?',
    sub: 'Each bar is one dock now, showing how long the truck there has held it. A dock with no bar is free. A red “Free” means a truck is waiting while that dock stands empty.',
    spec: { type: 'Horizontal bars, one per dock, over the 45–85 minute target band', why: 'Every dock fits in one glance; an empty row while a truck waits is the problem to spot.', x: 'Minutes since <code>dockAssignedAt</code>, up to now', y: 'Dock, <code>dock</code>, for trucks still on site (<code>done</code> = no)', group: 'Colour by time at the dock against the target band. Every truck on site counts: a dock is free or busy for everyone, so the carrier and customer filters don’t apply.', action: 'If a dock is free while a truck waits, Shipping assigns it now. A red bar is a dock running long: send help to that crew.' },
    draw(W, big) {
      const on = ROWS.filter((r) => !r.done)
      const waiting = on.filter((r) => r.pickup && !r.dock && r.stage === 'dock')
      const free = []
      const items = DOCKS.map((d) => {
        const t = on.filter((r) => String(r.dock) === d).sort((a, b) => (a.dockAssignedAt || a.arrived) - (b.dockAssignedAt || b.arrived))[0]
        if (!t) { free.push(d); return { label: 'Dock ' + d, v: 0, txt: 'Free', bad: waiting.length > 0, mark: false, right: waiting.length ? `${waiting.length} truck${waiting.length > 1 ? 's' : ''} waiting` : '', badRight: waiting.length > 0, tip: [`Dock ${d}`, 'Free now', waiting.length ? `<span class='tb'>${waiting.length} truck${waiting.length > 1 ? 's' : ''} waiting for a dock</span>` : 'No truck is waiting for a dock'], hint: '' } }
        const m = (NOW - (t.dockAssignedAt || t.arrived)) / 60000, bad = m > DOCK_BAND[1]
        return { label: 'Dock ' + d, v: m, cls: bad ? 'm-bad' : 'm-blue', bad, txt: dur(m), right: `${t.trailer} · ${SHORT_STAGE(t)}`, tip: [`Dock ${d} · Trailer ${t.trailer}`, `${t.cg} · ${t.customer}`, `${SHORT_STAGE(t)}`, `${bad ? "<span class='tb'>" : ''}Held for ${dur(m)}${bad ? '</span>' : ''}`, 'Target: 45 to 85 minutes'], act: 'truck:' + t.id, hint: 'Tap for this truck' }
      })
      const long = items.filter((d) => d.v > DOCK_BAND[1])
      return {
        svg: barList(W, big, { items, fmt: hrs, left: big ? 120 : 90, right: big ? 230 : 190, minTop: 120, top: Math.ceil(Math.max(120, ...items.map((d) => d.v)) / 60) * 60, step: 60, band: DOCK_BAND, aria: 'Time each dock has been held' }),
        legend: legend([['sq', 'm-blue', 'Inside the 85-minute target'], ['sq', 'm-bad', 'Over 85 minutes'], ['band', '', 'Target 45–85 minutes']]),
        flag: waiting.length && free.length ? { bad: true, text: `${waiting.length} truck${waiting.length > 1 ? 's' : ''} waiting for a dock while Dock ${free.join(', ')} ${free.length > 1 ? 'are' : 'is'} free` } : long.length ? { bad: true, text: `No dock free while a truck waits · ${long.map((d) => d.label).join(', ')} held over 85 minutes` } : { bad: false, text: 'No dock free while a truck waits' },
        table: { head: ['Dock', 'Truck', 'Step', 'Held for'], rows: items.map((d) => [d.label, d.v ? d.right.split(' · ')[0] : 'Free', d.v ? d.right.split(' · ')[1] : '—', d.v ? dur(d.v) : '—']) },
      }
    },
  })
  
  
  def('rttoday', {
    tab: 'rt', live: true, q: 'Are today’s waiting charges climbing faster than a normal day?',
    sub: 'Running total of waiting charges today, hour by hour (blue), against the average of the same weekday in the weeks before (dashed). Blue above dashed means today is worse.',
    spec: { type: 'Running-total line against a dashed “normal day” line', why: 'A running total shows when in the day the money starts to go; the dashed line says whether that is normal.', x: 'Hour of the day', y: 'Waiting charges so far: $75 for each hour past the 2 free hours, worked out from <code>arrived</code>, <code>appt</code>, <code>left</code> and <code>detH</code>', group: 'Pickups only. Normal day = up to 4 earlier days on the same weekday. No filter applies: this is every pickup today.', action: 'If blue pulls away before noon, hold a dock for trucks near 2 hours and push releases now, before the afternoon rush.' },
    draw(W, big) {
      const today = LAST, dow = new Date(today + 'T12:00').getDay()
      const rows = (k) => ROWS.filter((r) => r.day === k && r.pickup && passes(r, { date: false }))
      const prior = DAYS.filter((k) => k < today && new Date(k + 'T12:00').getDay() === dow).slice(-4)
      const hours = []; for (let h = 5; h <= 22; h++) hours.push(h)
      const tr = rows(today), ds = dayStart(today)
      const cum = (rs, k, h) => sum(rs, (r) => accrued(r, dayStart(k) + h * 3600000))
      const pr = prior.map((k) => ({ k, rs: rows(k) }))
      const ghost = hours.map((h) => (pr.length ? sum(pr, (p) => cum(p.rs, p.k, h)) / pr.length : null))
      const nowH = (NOW - ds) / 3600000
      const pts = hours.map((h, i) => { const v = h <= nowH + 0.999 ? cum(tr, today, Math.min(h, nowH)) : null; return { label: hourLabel(h).replace(' ', ''), v, bad: v != null && ghost[i] != null && v > ghost[i] + 1, tip: [`By ${h > nowH ? 'now' : hourLabel(h)}`, v == null ? 'Later today' : `Today: ${money(v)}`, ghost[i] != null ? `Normal ${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dow]}: ${money(ghost[i])}` : ''] } })
      const lastI = pts.map((p) => p.v != null).lastIndexOf(true)
      if (lastI >= 0) pts[lastI].show = true
      const v = pts[lastI]?.v || 0, g = ghost[lastI] || 0
      return {
        svg: lineChart(W, big, { pts, ghost, fmt: (x) => kfmt(x), title: 'Waiting charges so far today', minTop: 200, area: true, dots: false, tickW: 40, aria: 'Running total of waiting charges today' }),
        legend: legend([['line', 's-blue', 'Today'], ['line', 's-ghost dash', `Normal day (${prior.length} earlier days)`]]),
        flag: { bad: v > g, text: `Today ${money(v)} so far · a normal day is ${money(g)} by this time` },
        table: { head: ['Hour', 'Today', 'Normal day'], rows: hours.map((h, i) => [hourLabel(h), pts[i].v == null ? '—' : money(pts[i].v), ghost[i] == null ? '—' : money(ghost[i])]) },
      }
    },
  })
  
  // ================= Yard =================
  def('yardday', {
    tab: 'yard', q: 'Is time on site creeping up, and which step grew?',
    sub: 'Average minutes in each step for pickups, one column per day, in visit order from the bottom. A column above the dashed 2-hour line means the average pickup was charged that day.',
    spec: { type: 'Stacked columns, one per day, steps shaded light to dark', why: 'The steps are in order, so one colour from light to dark keeps them readable; the column height is the whole visit.', x: 'Day, <code>day</code>', y: 'Average minutes: <code>orderWait</code>, <code>dockWait</code>, <code>preload</code>, <code>load</code>, <code>inspect</code>, <code>paperwork</code>', group: 'Finished pickups only. All sidebar filters apply. Tap a day to look at it alone.', action: 'When the columns grow, find the segment that grew and give it to its owner: dock wait to Shipping bookings, release to the gate and paperwork.' },
    draw(W, big) {
      const rs = cur().filter((r) => r.pickup && r.done)
      const items = daysInRange().map((k) => {
        const t = rs.filter((r) => r.day === k)
        const segs = STEPS.map((st, j) => ({ v: avg(t.map((r) => r[st.key])) || 0, cls: 'm-blue', style: `fill-opacity:${RAMP[j]}` }))
        const tot = sum(segs, 'v')
        return { label: fmtDay(k), segs, bad: tot > FREE, txt: '', tip: [fmtDow(k), `${t.length} pickups`, ...STEPS.map((st, j) => `${st.label}: ${dur(segs[j].v)}`), `<b>Total ${dur(tot)}</b>`], act: 'day:' + k, hint: 'Tap to look at this day only' }
      })
      const bad = items.filter((d) => d.bad)
      const half = Math.floor(items.length / 2)
      const a = avg(items.slice(0, half).map(segTot)), b = avg(items.slice(half).map(segTot))
      return {
        svg: colChart(W, big, { items, fmt: hrs, title: 'Average minutes on site', minTop: 150, top: 180, step: 60, labels: false, target: { v: FREE, label: '2 free hours' }, tickW: 54, aria: 'Average minutes per step by day' }),
        legend: rampLg(STEPS.map((s) => s.label), RAMP),
        flag: bad.length ? { bad: true, text: `${bad.length} day${bad.length > 1 ? 's' : ''} where the average pickup went past 2 hours` } : { bad: b > a + 5, text: b > a + 5 ? `Second half of the range is ${Math.round(b - a)} minutes slower` : 'Average pickup stays under 2 hours every day' },
        table: { head: ['Day', ...STEPS.map((s) => s.label), 'Total'], rows: items.map((d) => [d.label, ...d.segs.map((g) => dur(g.v)), dur(segTot(d))]) },
      }
    },
  })
  
  def('yardlate', {
    tab: 'yard', q: 'Who gets charged more: trucks that come early, on time or late?',
    sub: 'Share of pickups past 2 free hours, by how they arrived against their booking. Red is the part we were charged for; grey went past 2 hours but is not ours to pay: the truck arrived over 15 minutes late, or the wait was on the carrier’s side.',
    spec: { type: 'Stacked columns, one per arrival group', why: 'Three groups and one share each: columns on a 0–100% scale compare them fairly whatever the group sizes.', x: 'Arrival against booking, <code>arrival</code> (Early, On time, Late)', y: 'Share of pickups with time on site over 2 hours (<code>turn</code>), split by charged (<code>detH</code> > 0)', group: 'Finished pickups only. All sidebar filters apply. Tap a column to list those trucks.', action: 'If on-time trucks are charged most, the delay is ours: fix the steps. If early trucks are, they wait for their slot: offer earlier slots when docks are free.' },
    draw(W, big) {
      const rs = cur().filter((r) => r.pickup && r.done)
      const items = ['Early', 'On time', 'Late'].map((g) => {
        const t = rs.filter((r) => r.arrival === g), n = t.length || 1
        const ch = t.filter((r) => r.cost > 0), ov = t.filter((r) => r.cost === 0 && r.turn > FREE)
        const v = (ch.length + ov.length) / n
        return { label: g, label2: `${t.length} pickups`, segs: [{ v: ch.length / n, cls: 'm-bad' }, { v: ov.length / n, cls: 'm-ghost' }], bad: ch.length / n > 0.15, txt: pct(v), tip: [`${g} · ${t.length} pickups`, `<span class='tb'>${ch.length} charged (${pct(ch.length / n)}): ${money(sum(ch, 'cost'))}</span>`, ov.length ? `${ov.length} over 2 hours, not ours to pay` : '', `Average on site ${dur(avg(t.map((r) => r.turn)))}`], act: listAct('arr-' + g, `${g} arrivals past 2 hours`, 'Pickups', t.filter((r) => r.turn > FREE).sort((a, b) => b.turn - a.turn)) }
      })
      const worst = items.slice().sort((a, b) => b.segs[0].v - a.segs[0].v)[0]
      return {
        svg: colChart(W, big, { items, fmt: (v) => Math.round(v * 100) + '%', title: 'Share of pickups past 2 hours', top: 1, step: 0.25, target: { v: 0.15, label: 'Target under 15% charged (to confirm)' }, aria: 'Share past 2 hours by arrival' }),
        legend: legend([['sq', 'm-bad', 'Charged'], ['sq', 'm-ghost', 'Over 2 hours, not ours to pay']]),
        flag: worst.segs[0].v > 0 ? { bad: worst.bad, text: `${worst.label} arrivals are charged most: ${pct(worst.segs[0].v)} of them` } : { bad: false, text: 'No pickup in these groups was charged' },
        table: { head: ['Arrival', 'Pickups', 'Charged to us', 'Over 2 hours, not ours to pay'], rows: items.map((d) => [d.label, d.label2, pct(d.segs[0].v), pct(d.segs[1].v)]) },
      }
    },
  })
  
  def('yardfp', {
    tab: 'yard', q: 'Do loads that fail inspection end up charged?',
    sub: 'Pickups that passed load inspection the first time against those that had to be re-checked: the share that were charged. The average time on site is on the right.',
    spec: { type: 'Two horizontal bars on a 0–100% scale', why: 'One comparison, two groups: bars make the gap obvious without extra decoration.', x: 'Share of pickups with <code>detH</code> > 0', y: 'Inspection result, <code>firstPass</code> (yes or re-checked)', group: 'Finished pickups with an inspection result. All sidebar filters apply. Tap a bar to list those trucks.', action: 'If re-checked loads are charged far more often, walk the checklist with the crew before inspection and fix the most common fail item.' },
    draw(W, big) {
      const rs = cur().filter((r) => r.pickup && r.done && r.firstPass != null)
      const items = [[true, 'Passed first time'], [false, 'Re-checked']].map(([k, label]) => {
        const t = rs.filter((r) => r.firstPass === k), ch = t.filter((r) => r.cost > 0), v = t.length ? ch.length / t.length : 0
        return { label, v, cls: k ? 'm-blue' : 'm-bad', bad: !k && v > 0.15, txt: `${pct(v)} charged`, mark: false, right: `${t.length} pickups · ${dur(avg(t.map((r) => r.turn)))} on site`, tip: [label, `${t.length} pickups`, `${ch.length} charged: ${money(sum(ch, 'cost'))}`, `Inspection took ${dur(avg(t.map((r) => r.inspect)))} on average`], act: listAct('fp-' + k, label, 'Pickups, most expensive first', t.slice().sort((a, b) => b.cost - a.cost || b.turn - a.turn)) }
      })
      const [a, b] = items
      return {
        svg: barList(W, big, { items, fmt: (v) => Math.round(v * 100) + '%', top: 1, step: 0.25, left: big ? 170 : 140, right: big ? 230 : 200, rh: big ? 64 : 52, aria: 'Share charged by inspection result' }),
        legend: legend([['sq', 'm-blue', 'Passed first time'], ['sq', 'm-bad', 'Re-checked']]),
        flag: { bad: b.v > a.v, text: b.v > a.v ? `Re-checked loads are charged ${b.v && a.v ? (b.v / a.v).toFixed(1) + ' times' : 'far'} as often` : 'Re-checks don’t add charges' },
        table: { head: ['Inspection', 'Share charged', 'Detail'], rows: items.map((d) => [d.label, pct(d.v), d.right]) },
      }
    },
  })
  
  // ================= Dock =================
  def('dockbusy', {
    tab: 'dock', q: `Are all ${DOCKS.length} docks full when trucks are waiting?`,
    sub: 'Columns: docks in use at each hour, on average. Red dots: trucks waiting for a dock at that hour. A red dot over a short column means trucks waited while docks stood free.',
    spec: { type: 'Columns with dots on the same scale (both count trucks)', why: 'Docks in use and trucks waiting are both numbers of trucks, so one axis is honest; the gap between them tells capacity from scheduling.', x: 'Hour of the day', y: 'Average trucks: at a dock (<code>dockAssignedAt</code> to <code>loadFinishedAt</code> + <code>inspect</code>) and waiting (order ready, from <code>arrived</code> + <code>orderWait</code>, until <code>dockAssignedAt</code>)', group: 'Averaged over the days in the date filter. All sidebar filters apply. Tap an hour to list the trucks that waited.', action: 'Dots over full columns: we need more dock time then (crew or hours). Dots over short columns: assign docks faster; it is a Shipping step, not capacity.' },
    draw(W, big) {
      const days = daysInRange(), rs = cur()
      const byDay = {}; rs.forEach((r) => (byDay[r.day] = byDay[r.day] || []).push(r))
      const items = []
      for (let h = 5; h <= 21; h++) {
        let busy = 0, wait = 0, n = 0; const who = []
        days.forEach((k) => {
          const T = dayStart(k) + (h + 0.5) * 3600000; if (T > NOW) return; n++
          ;(byDay[k] || []).forEach((r) => {
            if (r.dockAssignedAt && r.dockAssignedAt <= T && T < dockEnd(r)) busy++
            if (r.pickup && r.orderWait != null && r.arrived + r.orderWait * 60000 <= T && (r.dockAssignedAt ? r.dockAssignedAt > T : !r.done)) { wait++; who.push(r) }
          })
        })
        const b = n ? busy / n : 0, w = n ? wait / n : 0
        items.push({ h, label: (h % 12 || 12) + (h < 12 ? 'a' : 'p'), v: b, w, cls: 'm-blue', bad: w >= 0.3 && b <= DOCKS.length * 0.75, txt: '', tip: [`${hourLabel(h)}–${hourLabel(h + 1)}`, `Docks in use: ${b.toFixed(1)} of ${DOCKS.length} on average`, `${w >= 0.3 && b <= DOCKS.length * 0.75 ? "<span class='tb'>" : ''}Trucks waiting for a dock: ${w.toFixed(1)}${w >= 0.3 && b <= DOCKS.length * 0.75 ? '</span>' : ''}`], act: listAct('busy-' + h, `Waited for a dock at ${hourLabel(h)}`, 'Pickups waiting for a dock then', [...new Set(who)].sort((a, b2) => (b2.dockWait || 0) - (a.dockWait || 0)), (r) => `Waited ${dur(r.dockWait)} for a dock`), hint: 'Tap to list the trucks that waited' })
      }
      const extra = (f, band) => {
        let s = `<line class="s-ink" stroke-width="1.5" stroke-dasharray="3 4" x1="${f.l}" x2="${f.W - f.r}" y1="${f.y(DOCKS.length)}" y2="${f.y(DOCKS.length)}" opacity=".7"/><text class="lab-m" x="${f.l + 6}" y="${f.y(DOCKS.length) - 6}">${DOCKS.length} docks</text>`
        items.forEach((d, i) => { if (d.w > 0.05) s += `<circle class="m-bad ring g-pop" style="--d:${500 + i * 40}ms;pointer-events:none" cx="${f.l + band * i + band / 2}" cy="${f.y(d.w)}" r="${d.bad ? 6.5 : 5}"/>` })
        return s
      }
      const flagged = items.filter((d) => d.bad).sort((a, b) => b.w - a.w)
      return {
        svg: colChart(W, big, { items, fmt: (v) => v, title: 'Trucks (average)', top: DOCKS.length + 1, step: 1, labels: false, extra, tickW: 34, aria: 'Docks in use and trucks waiting by hour' }),
        legend: legend([['sq', 'm-blue', 'Docks in use'], ['dot', 'm-bad', 'Trucks waiting for a dock'], ['line', 's-ink dash', `All ${DOCKS.length} docks`]]),
        flag: flagged.length ? { bad: true, text: `Trucks waited with docks free at ${flagged.slice(0, 3).map((d) => hourLabel(d.h)).join(', ')}` } : { bad: false, text: 'Trucks only waited when the docks were full' },
        table: { head: ['Hour', 'Docks in use', 'Trucks waiting'], rows: items.map((d) => [hourLabel(d.h), d.v.toFixed(1), d.w.toFixed(1)]) },
      }
    },
  })
  
  def('docksteps', {
    tab: 'dock', q: 'At each dock, which part of the dock time runs long?',
    sub: 'Average minutes at each dock, split into getting ready, loading and inspection. The dashed line is the 85-minute top of the target; a red dock name is over it.',
    spec: { type: 'Stacked horizontal bars, steps shaded light to dark', why: 'The total and its parts read in one bar per dock, in the order the work happens.', x: 'Average minutes: <code>preload</code>, <code>load</code>, <code>inspect</code>', y: 'Dock, <code>dock</code>', group: 'All trucks with a dock. All sidebar filters apply. Tap a dock to filter the page to it; the other docks stay, greyed.', action: 'A long “Getting ready” means product isn’t at the dock in time; long “Loading” means crew or equipment; long “Inspection” means book QA earlier.' },
    draw(W, big) {
      const rs = cur({ skip: 'dock' }).filter((r) => r.dock && r.preload != null && r.load != null && r.inspect != null)
      const parts = [['preload', 'Getting ready'], ['load', 'Loading'], ['inspect', 'Inspection']], ops = [0.35, 0.65, 1]
      const items = DOCKS.map((d) => {
        const t = rs.filter((r) => String(r.dock) === d)
        const segs = parts.map(([k], j) => ({ v: avg(t.map((r) => r[k])) || 0, cls: 'm-blue', style: `fill-opacity:${ops[j]}` }))
        const tot = sum(segs, 'v')
        return { label: 'Dock ' + d, segs, bad: tot > DOCK_BAND[1], txt: dur(tot), right: `${t.length} loads`, tip: [`Dock ${d} · ${t.length} loads`, ...parts.map(([, l], j) => `${l}: ${dur(segs[j].v)}`), `<b>${tot > DOCK_BAND[1] ? "<span class='tb'>" : ''}Total ${dur(tot)}${tot > DOCK_BAND[1] ? '</span>' : ''}</b>`], act: 'dock:' + d, hint: S.docks.has(d) ? 'Tap to remove this filter' : 'Tap to look at this dock only', dim: isDim('dock', d) }
      })
      const bad = items.filter((d) => d.bad)
      return {
        svg: barList(W, big, { items, fmt: (v) => v + ' min', left: big ? 110 : 80, right: 80, minTop: 100, target: { v: DOCK_BAND[1], label: '85 min' }, aria: 'Minutes at each dock by part' }),
        legend: rampLg(parts.map((p) => p[1]), ops),
        flag: bad.length ? { bad: true, text: `${bad.map((d) => d.label).join(', ')} over 85 minutes` } : { bad: false, text: 'Every dock under 85 minutes' },
        table: { head: ['Dock', ...parts.map((p) => p[1]), 'Total'], rows: items.map((d) => [d.label, ...d.segs.map((g) => dur(g.v)), dur(segTot(d))]) },
      }
    },
  })
  
  def('dockcharge', {
    tab: 'dock', q: 'Which dock’s pickups run up the most waiting charges?',
    sub: 'Waiting charges of the pickups loaded at each dock. Red is a dock costing more than $15 for every pickup (to confirm).',
    spec: { type: 'Column chart', why: 'One number per dock: columns are the plainest comparison.', x: 'Dock, <code>dock</code>', y: 'Sum of <code>detH</code> × $75', group: 'Pickups only. Colour by charge per pickup against $15. All sidebar filters apply. Tap a column to filter the page to that dock; the other docks stay, greyed.', action: 'Look at the red dock’s crew, equipment and the customers booked there; move urgent pickups to the cheapest dock.' },
    draw(W, big) {
      const rs = cur({ skip: 'dock' }).filter((r) => r.pickup && r.dock)
      const items = DOCKS.map((d) => {
        const t = rs.filter((r) => String(r.dock) === d), v = sum(t, 'cost'), per = t.length ? v / t.length : 0, bad = per > PER_PICKUP_TARGET
        return { label: 'Dock ' + d, label2: `${money(per)} a pickup`, v, cls: bad ? 'm-bad' : 'm-blue', bad, txt: money(v), tip: [`Dock ${d}`, `${t.length} pickups`, `Charges: ${money(v)}`, `${bad ? "<span class='tb'>" : ''}${money(per)} a pickup${bad ? '</span>' : ''}`], act: 'dock:' + d, hint: S.docks.has(d) ? 'Tap to remove this filter' : 'Tap to look at this dock only', dim: isDim('dock', d) }
      })
      const bad = items.filter((d) => d.bad)
      return {
        svg: colChart(W, big, { items, fmt: kfmt, title: 'Waiting charges', minTop: 200, tickW: 80, aria: 'Waiting charges by dock' }),
        legend: legend([['sq', 'm-blue', '$15 a pickup or less'], ['sq', 'm-bad', 'Over $15 a pickup']]),
        flag: bad.length ? { bad: true, text: `${bad.map((d) => d.label).join(', ')} over $15 a pickup` } : { bad: false, text: 'Every dock at $15 a pickup or less' },
        table: { head: ['Dock', 'Charges', 'Per pickup'], rows: items.map((d) => [d.label, money(d.v), d.label2]) },
      }
    },
  })
  
  // ================= Cost =================
  def('costhour', {
    tab: 'cost', q: 'Which arrival hours run up the most charges?',
    qd() { const rf = partActive() && rFocus(); return rf ? `Which arrival hours run up the most ${rf.label} charges?` : null },
    sub: 'Waiting charges by the hour the pickup arrived. The three most expensive hours are red: those are the bookings to move.',
    spec: { type: 'Column chart, one column per hour', why: 'Hours are in order, so columns show the shape of the day and the peak at once.', x: 'Hour of arrival, from <code>arrived</code>', y: 'Sum of <code>detH</code> × $75', group: 'Pickups only. All sidebar filters apply. Tap an hour to list its charged trucks.', action: 'Move bookings out of the red hours, or put an extra loader on those hours.' },
    draw(W, big) {
      const rs = cur().filter((r) => r.pickup)
      const hrsList = []; for (let h = 4; h <= 20; h++) hrsList.push(h)
      const data = hrsList.map((h) => { const t = rs.filter((r) => r.hr === h), ch = t.filter((r) => r.cost > 0); return { h, t, ch, v: sum(ch, 'cost') } })
      const top3 = data.slice().sort((a, b) => b.v - a.v).slice(0, 3).filter((d) => d.v > 0).map((d) => d.h)
      const items = data.map((d) => ({ label: (d.h % 12 || 12) + (d.h < 12 ? 'a' : 'p'), v: d.v, cls: top3.includes(d.h) ? 'm-bad' : 'm-blue', bad: false, txt: top3.includes(d.h) ? kfmt(d.v) : '', tip: [`Arrived ${hourLabel(d.h)}–${hourLabel(d.h + 1)}`, `${d.t.length} pickups, ${d.ch.length} charged`, `Charges: ${money(d.v)}`], act: listAct('hour-' + d.h, `Arrived ${hourLabel(d.h)}–${hourLabel(d.h + 1)}`, 'Charged pickups, most expensive first', d.ch.sort((a, b) => b.cost - a.cost)), hint: 'Tap to list the charged trucks' }))
      const total = sum(data, 'v'), t3 = sum(data.filter((d) => top3.includes(d.h)), 'v')
      return {
        svg: colChart(W, big, { items, fmt: kfmt, title: 'Waiting charges', minTop: 200, tickW: 34, aria: 'Waiting charges by arrival hour' }),
        legend: legend([['sq', 'm-blue', 'Other hours'], ['sq', 'm-bad', 'Three most expensive hours']]),
        flag: { bad: total > 0, text: top3.length ? `${top3.map(hourLabel).join(', ')} make up ${pct(t3 / (total || 1))} of the charges` : 'No charges' },
        table: { head: ['Hour', 'Pickups', 'Charged', 'Charges'], rows: data.map((d) => [hourLabel(d.h), d.t.length, d.ch.length, money(d.v)]) },
      }
    },
  })
  
  def('costsize', {
    tab: 'cost', q: 'Is the bill made of a few very long visits, or many small overruns?',
    qd() { const rf = rFocus(); return rf && rf.st ? `How far past its ${rf.st.max}-minute target did ${rf.st.label.toLowerCase()} run?` : null },
    sd() { const rf = rFocus(); return rf && rf.st ? `The picked money grouped by how many minutes ${rf.st.label.toLowerCase()} ran past its ${rf.st.max}-minute target. Small overruns are fixed by a habit; long ones need a look at each truck. The biggest group is red.` : null },
    sub: 'Waiting charges grouped by how far past the 2 free hours each pickup stayed. Small overruns are fixed by a faster step; long ones need a call each. The biggest group is red.',
    spec: { type: 'Column chart of overrun groups', why: 'Groups in order of size show where the money sits; a count under each column keeps “few or many” honest.', x: 'Time past the 2 free hours, from <code>detH</code>: under 30 minutes, 30–60 minutes, 1–2 hours, 2–3 hours, over 3 hours', y: 'Sum of <code>detH</code> × $75', group: 'Charged pickups only. All sidebar filters apply. Tap a column to list those trucks.', action: 'Most money in the small groups: shave 15–30 minutes off release or dock wait. Most in the long groups: review each visit and dispute what was the carrier’s.' },
    draw(W, big) {
      const rf = rFocus()
      if (rf && rf.st) {
        const key = rf.st.key, ch = cur().filter((r) => r.cost > 0)
        const B = [[-1, 15, 'Up to 15 min'], [15, 30, '15–30 min'], [30, 60, '30–60 min'], [60, Infinity, 'Over 1 hour']]
        const data = B.map(([a, b, l]) => { const t = ch.filter((r) => (r.over[key] || 0) > a && (r.over[key] || 0) <= b); return { l, t, v: sum(t, 'cost') } })
        const mx = Math.max(...data.map((d) => d.v)), total = sum(data, 'v')
        const items = data.map((d, i) => ({ label: d.l, label2: `${d.t.length} pickups`, v: d.v, cls: d.v === mx && mx > 0 ? 'm-bad' : 'm-blue', txt: money(d.v), tip: [`${rf.st.label}: ${d.l} past target`, `${d.t.length} pickups`, `Charges: ${money(d.v)}`], act: listAct('ssize-' + i, `${rf.st.label}: ${d.l} past target`, 'Charged pickups', d.t.slice().sort((a, b) => b.cost - a.cost), (r) => `${rf.st.label.toLowerCase()} ${dur(r[key])}`), hint: 'Tap to list these trucks' }))
        return {
          svg: colChart(W, big, { items, fmt: kfmt, title: 'Waiting charges', minTop: 100, tickW: 90, aria: `Charges by how far ${rf.st.label.toLowerCase()} ran past target` }),
          legend: legend([['sq', 'm-blue', 'Charges'], ['sq', 'm-bad', 'Biggest group']]),
          flag: { bad: total > 0, text: `Overruns of up to 15 minutes are ${pct(data[0].v / (total || 1))} of this money (${money(data[0].v)})` },
          table: { head: ['Past the target', 'Pickups', 'Charges'], rows: data.map((d) => [d.l, d.t.length, money(d.v)]) },
        }
      }
      const ch = cur().filter((r) => r.cost > 0)
      const B = [[0, 0.5, 'Under 30 min'], [0.5, 1, '30–60 min'], [1, 2, '1–2 hours'], [2, 3, '2–3 hours'], [3, Infinity, 'Over 3 hours']]
      const data = B.map(([a, b, l]) => { const t = ch.filter((r) => r.detH > a && r.detH <= b); return { l, t, v: sum(t, 'cost') } })
      const mx = Math.max(...data.map((d) => d.v))
      const items = data.map((d, i) => ({ label: d.l, label2: `${d.t.length} pickups`, v: d.v, cls: d.v === mx && mx > 0 ? 'm-bad' : 'm-blue', txt: money(d.v), tip: [`${d.l} past free time`, `${d.t.length} pickups`, `Charges: ${money(d.v)}`], act: listAct('size-' + i, `${d.l} past free time`, 'Charged pickups', d.t.slice().sort((a, b) => b.cost - a.cost)), hint: 'Tap to list these trucks' }))
      const total = sum(data, 'v'), small = data[0].v + data[1].v
      return {
        svg: colChart(W, big, { items, fmt: kfmt, title: 'Waiting charges', minTop: 200, tickW: 90, aria: 'Waiting charges by size of overrun' }),
        legend: legend([['sq', 'm-blue', 'Charges'], ['sq', 'm-bad', 'Biggest group']]),
        flag: { bad: total > 0, text: `Overruns under 1 hour are ${pct(small / (total || 1))} of the bill (${money(small)})` },
        table: { head: ['Past free time', 'Pickups', 'Charges'], rows: data.map((d) => [d.l, d.t.length, money(d.v)]) },
      }
    },
  })
  
  function whereStep() {
    const rf = rFocus(); if (rf) return rf.st
    const by = {}; cur().forEach((r) => Object.entries(r.parts).forEach(([k, v]) => (by[k] = (by[k] || 0) + v)))
    const k = Object.entries(by).filter(([k]) => STEP_OF[k]).sort((a, b) => b[1] - a[1])[0]?.[0]
    return k ? STEPS.find((s) => s.key === STEP_OF[k][STEP_OF[k].length - 1]) : null
  }
  def('costwhere', {
    tab: 'cost', wide: true, q: 'Where is our slowest step slow?',
    qd() { const st = whereStep(); return st ? `Where is ${st.label.toLowerCase()} slow?` : null },
    sd() { const st = whereStep(); return st ? `Average minutes in ${st.label.toLowerCase()} for finished pickups, by hour of arrival, weekday${['gate', 'orderWait'].includes(st.key) ? '' : ' and dock'}. Red is over the ${st.max}-minute target. ${rFocus() ? 'It follows the reason you picked.' : 'With no reason picked, it shows the step behind our most expensive reason.'}` : null },
    sub: 'Average minutes in a step by hour of arrival, weekday and dock.',
    spec: { type: 'Ranked bar lists, side by side', why: 'The same step cut three ways shows whether one hour, day or dock is behind it.', x: 'Average minutes in the step', y: 'Hour of arrival (<code>arrived</code>), weekday, <code>dock</code>', group: 'Finished pickups with at least 3 in a group. Dates and carrier filters apply. Tap a bar to list the trucks, slowest first.', action: 'Send help to the hour, day or dock far above the rest before changing the whole process.' },
    draw(W, big) {
      const rf = rFocus()
      if (rf && !rf.st) return { svg: '<p class="sub" style="padding:8px 2px">Pick one reason that belongs to a step, such as Paperwork / release, to see where that step is slow.</p>' }
      const st = whereStep()
      if (!st) return { svg: '<p class="sub" style="padding:8px 2px">No charges in these days.</p>' }
      const rs = ROWS.filter((r) => passes(r) && r.pickup && r.done && r[st.key] != null)
      const group = (gid, keyOf, labelOf, order) => {
        const by = {}; rs.forEach((r) => { const k = keyOf(r); if (k != null) (by[k] = by[k] || []).push(r) })
        return order.filter((k) => by[k] && by[k].length >= 3).map((k) => {
          const t = by[k], v = avg(t.map((r) => r[st.key])), o = t.filter((r) => r.over[st.key] > 0).length
          return { label: labelOf(k), v, cls: v > st.max ? 'm-bad' : 'm-blue', bad: v > st.max, mark: false, txt: dur(v), right: `${t.length} pickups`, tip: [labelOf(k), `Average: ${dur(v)}`, `Target: under ${st.max} min`, `${o} of ${t.length} ran over`], act: listAct(`where-${gid}-${k}`, `${st.label}: ${labelOf(k)}`, 'Slowest first', t.slice().sort((a, b) => b[st.key] - a[st.key]), (r) => `${st.label.toLowerCase()} ${dur(r[st.key])}`), hint: 'Tap to list these trucks' }
        })
      }
      const cols = [['By hour of arrival', group('h', (r) => r.hr, hourLabel, Array.from({ length: 17 }, (_, i) => i + 4))], ['By weekday', group('d', (r) => r.dow, (d) => DOW_NAMES[d], [1, 2, 3, 4, 5, 6, 0])]]
      if (!['gate', 'orderWait'].includes(st.key)) cols.push(['By dock', group('k', (r) => r.dock, (d) => 'Dock ' + d, DOCKS)])
      const cw = W >= 840 ? Math.floor((W - 28 * (cols.length - 1)) / cols.length) : W
      const html = `<div class="where">${cols.map(([t, items]) => `<div><h4>${t}</h4>${items.length ? barList(cw, big, { items, fmt: (v) => Math.round(v) + 'm', left: 92, right: 84, rh: 30, minTop: st.max * 1.5, target: { v: st.max, label: 'Target' }, aria: `${st.label} ${t.toLowerCase()}` }) : '<p class="sub">Not enough trucks.</p>'}</div>`).join('')}</div>`
      const all = cols.flatMap(([t, items]) => items.map((d) => ({ ...d, g: t }))), worst = all.slice().sort((a, b) => b.v - a.v)[0]
      return {
        html,
        legend: legend([['sq', 'm-blue', `Under the ${st.max}-minute target`], ['sq', 'm-bad', 'Over the target']]),
        flag: worst ? { bad: worst.bad, text: `Slowest: ${worst.label}, ${dur(worst.v)} on average against ${st.max} minutes` } : null,
        table: { head: ['Group', 'Average', 'Pickups'], rows: all.map((d) => [`${d.g.replace('By ', '')}: ${d.label}`, dur(d.v), d.right]) },
      }
    },
  })
  
  // ---------- late arrivals (new) ----------
  def('yardlatecost', {
    tab: 'yard', q: 'How much free time do late trucks take from us?',
    sub: 'Pickups that arrive more than 15 minutes after their booking are never charged, but they still hold the yard and a dock. Each bar is the hours a carrier’s late trucks stayed past 2 hours on site. At $75 an hour that time is worth real money, and nobody pays it.',
    spec: { type: 'Ranked horizontal bars', why: 'Puts a number on lateness that the charge rule hides, carrier by carrier.', x: 'Hours past 2 hours on site, late pickups only (<code>lateMin</code> > 15, <code>turn</code> > 120)', y: 'Carrier', group: 'Finished pickups. Dates apply; the arrival filter is ignored here. A compared carrier stands out. Tap a bar to list the trucks.', action: 'Take the top carrier’s late share and hours to its account review; ask for on-time arrival or a re-booking rule.' },
    draw(W, big) {
      const rs = cur({ skip: 'arrival' }).filter((r) => r.pickup && r.done && r.turn != null)
      const data = CARRIERS.map((c) => { const t = rs.filter((r) => r.cg === c), late = t.filter((r) => r.lateMin > 15), lo = late.filter((r) => r.turn > FREE); return { c, n: t.length, late: late.length, lo, h: sum(lo, (r) => (r.turn - FREE) / 60), dockH: sum(late.filter((r) => r.preload != null && r.load != null && r.inspect != null), (r) => (r.preload + r.load + r.inspect) / 60) } }).filter((d) => d.n).sort((a, b) => b.h - a.h)
      if (!data.length) return { svg: '<p class="sub">No pickups in these days.</p>' }
      const fo = pickFocus()
      const items = data.map((d, i) => ({ label: d.c, v: d.h, cls: i === 0 && d.h > 0 ? 'm-bad' : 'm-blue', dim: fo && !fo.set.has(d.c), mark: false, txt: `${d.h.toFixed(1)} h`, right: `${d.late} of ${d.n} late`, tip: [d.c, `${d.late} of ${d.n} pickups arrived over 15 minutes late (${pct(d.late / d.n)})`, `${d.lo.length} of them stayed past 2 hours: ${d.h.toFixed(1)} hours`, `Worth ${money(d.h * RATE)} at $75 an hour, not charged`, `Dock time used by its late trucks: ${d.dockH.toFixed(1)} hours`], act: listAct('late-' + i, `${d.c}: late pickups past 2 hours`, 'Longest first', d.lo.slice().sort((a, b) => b.turn - a.turn), (r) => `${r.lateMin} min late · on site ${dur(r.turn)}`), hint: 'Tap to list these trucks' }))
      const tot = sum(data, 'h'), lateN = sum(data, 'late'), n = sum(data, 'n')
      return {
        svg: barList(W, big, { items, fmt: (v) => v + 'h', left: big ? 190 : 160, right: 110, minTop: 5, aria: 'Hours past 2 hours by late trucks, by carrier' }),
        legend: legend([['sq', 'm-bad', 'Most hours'], ['sq', 'm-blue', 'Other carriers']]),
        flag: tot ? { bad: true, text: `${lateN} of ${n} pickups arrived late and stayed ${Math.round(tot)} hours past 2 hours, worth ${money(tot * RATE)} nobody pays · most: ${data[0].c}` } : { bad: false, text: 'No late truck stayed past 2 hours' },
        table: { head: ['Carrier', 'Pickups', 'Late', 'Hours past 2 hours', 'Worth at $75', 'Dock hours used'], rows: data.map((d) => [d.c, d.n, d.late, d.h.toFixed(1), money(d.h * RATE), d.dockH.toFixed(1)]) },
      }
    },
  })
  
  // ---------- drop trailers (new) ----------
  const DROP_SIT_LIMIT = 240
  def('dropsit', {
    tab: 'yard', q: 'How long do loaded drop trailers wait for a driver?',
    sub: 'Drop trailers are loaded with no driver waiting, so they never run up a waiting charge. Each bar is a carrier’s average time from the trailer being ready to its driver hooking it. A long wait holds a yard spot and a loaded trailer; red is over 4 hours (to confirm).',
    spec: { type: 'Ranked horizontal bars', why: 'Shows which carriers leave loaded trailers in the yard longest.', x: 'Average minutes from ready (<code>loadFinishedAt</code> + <code>inspect</code>) to hooked (<code>left</code>)', y: 'Carrier', group: 'Finished drop trailers. Dates apply. Tap a bar to list the trailers, longest first.', action: 'Ask the top carriers for a pickup window; keep yard spots for trailers that are hooked the same day.' },
    draw(W, big) {
      const rs = cur().filter((r) => !r.pickup && r.done && r.left && r.loadFinishedAt)
      if (!rs.length) return { svg: '<p class="sub">No drop trailers in these days.</p>' }
      const sit = (r) => Math.max(0, (r.left - (r.loadFinishedAt + (r.inspect || 0) * 60000)) / 60000)
      const fo = pickFocus()
      const data = CARRIERS.map((c) => { const t = rs.filter((r) => r.cg === c); return { c, t, v: avg(t.map(sit)), night: t.filter((r) => sit(r) > 480).length } }).filter((d) => d.t.length).sort((a, b) => b.v - a.v)
      const items = data.map((d, i) => ({ label: d.c, v: d.v / 60, cls: d.v > DROP_SIT_LIMIT ? 'm-bad' : 'm-blue', bad: d.v > DROP_SIT_LIMIT, mark: false, dim: fo && !fo.set.has(d.c), txt: dur(d.v), right: `${d.t.length} trailer${d.t.length === 1 ? '' : 's'}`, tip: [d.c, `Average wait for the driver: ${dur(d.v)}`, `Longest: ${dur(Math.max(...d.t.map(sit)))}`, `${d.night} waited over 8 hours (overnight)`], act: listAct('dsit-' + i, `${d.c}: drop trailers`, 'Longest wait first', d.t.slice().sort((a, b) => sit(b) - sit(a)), (r) => `waited ${dur(sit(r))} for the driver`), hint: 'Tap to list these trailers' }))
      const all = avg(rs.map(sit)), night = rs.filter((r) => sit(r) > 480).length
      return {
        svg: barList(W, big, { items, fmt: (v) => v + 'h', left: big ? 190 : 160, right: 100, minTop: 8, target: { v: DROP_SIT_LIMIT / 60, label: '4 hours' }, aria: 'Hours loaded drop trailers wait for a driver, by carrier' }),
        legend: legend([['sq', 'm-blue', 'Under 4 hours'], ['sq', 'm-bad', 'Over 4 hours']]),
        flag: { bad: all > DROP_SIT_LIMIT, text: `${rs.length} drop trailers waited ${dur(all)} on average for a driver · ${night} overnight` },
        table: { head: ['Carrier', 'Trailers', 'Average wait', 'Over 8 hours'], rows: data.map((d) => [d.c, d.t.length, dur(d.v), d.night]) },
      }
    },
  })
  def('droplive', {
    tab: 'yard', q: 'Which carriers would cost us less as drop trailers?',
    sub: 'For each carrier, the bar is what its live pickups (driver waiting) cost us in waiting charges on our side; drop trailers cost nothing. On the right is how much of its work is already drop. Moving a carrier to drop would avoid roughly that money, if we have trailers and yard space (estimate).',
    spec: { type: 'Ranked horizontal bars', why: 'Ranks carriers by the money a switch to drop trailers would take off the bill.', x: 'Sum of our-side waiting charges on live pickups', y: 'Carrier, with its share of drop visits', group: 'Finished visits. Dates apply. Tap a bar for the carrier’s scorecard.', action: 'Start a drop trailer trial with the top carrier that already does some drops.' },
    draw(W, big) {
      const rs = cur().filter((r) => r.done)
      const fo = pickFocus()
      const data = CARRIERS.map((c) => { const t = rs.filter((r) => r.cg === c), live = t.filter((r) => r.pickup), drop = t.filter((r) => !r.pickup); return { c, live, drop, v: sum(live, 'cost'), share: t.length ? drop.length / t.length : 0, turnL: avg(live.map((r) => r.turn)) } }).filter((d) => d.live.length + d.drop.length).sort((a, b) => b.v - a.v)
      if (!data.length) return { svg: '<p class="sub">No visits in these days.</p>' }
      const items = data.map((d, i) => ({ label: d.c, v: d.v, cls: i === 0 && d.v > 0 ? 'm-bad' : 'm-blue', mark: false, dim: fo && !fo.set.has(d.c), txt: money(d.v), right: `${pct(d.share)} drop`, tip: [d.c, `${d.live.length} live pickups: ${money(d.v)} in waiting charges (${money(d.live.length ? d.v / d.live.length : 0)} each)`, `Average live visit: ${dur(d.turnL)}`, `${d.drop.length} drop trailers: no waiting charge`, `${pct(d.share)} of its visits are already drop`], act: 'carrier:' + d.c, hint: 'Tap for this carrier’s scorecard' }))
      const top = data[0]
      return {
        svg: barList(W, big, { items, fmt: kfmt, left: big ? 190 : 160, right: 90, minTop: 100, aria: 'Waiting charges on live pickups by carrier' }),
        legend: legend([['sq', 'm-bad', 'Most to gain'], ['sq', 'm-blue', 'Other carriers']]),
        flag: top.v ? { bad: true, text: `Moving ${top.c} to drop trailers would avoid about ${money(top.v)} in these days (estimate) · ${pct(top.share)} of its visits are drop now` } : { bad: false, text: 'No waiting charges on live pickups' },
        table: { head: ['Carrier', 'Live pickups', 'Drop trailers', 'Drop share', 'Charges on live pickups', 'Average live visit'], rows: data.map((d) => [d.c, d.live.length, d.drop.length, pct(d.share), money(d.v), dur(d.turnL)]) },
      }
    },
  })
  
  // ---------- carrier trend by week and month (new) ----------
  def('costweeks', {
    tab: 'cost', wide: true, q: 'Is each carrier’s bill going down, week by week?',
    sub: 'Our waiting charges for every pickup, by carrier, over all the weeks we have (not only the dates picked). The last columns compare calendar months. Red is over $15 a pickup (to confirm). A week marked “part” has fewer days.',
    spec: { type: 'Table with a small bar in each cell', why: 'Six carriers over several weeks read best as rows with numbers; the small bars show direction without a busy line chart.', x: 'Week (Monday to Sunday) and calendar month', y: 'Carrier: sum of our-side <code>cost</code> ÷ pickups', group: 'All weeks in the data. Carrier, customer, arrival, side and reason filters apply; the date filter does not. Tap a carrier for its scorecard.', action: 'Raise any carrier whose last weeks are rising at its next account review.' },
    draw(W, big) {
      const d0 = new Date(FIRST + 'T12:00'); let k = addDays(FIRST, -((d0.getDay() + 6) % 7)); const weeks = []
      while (k <= LAST) { weeks.push({ from: k, to: addDays(k, 6), part: k < FIRST || addDays(k, 6) > LAST }); k = addDays(k, 7) }
      const rows = partRows(ROWS.filter((r) => r.pickup && passes(r, { date: false })))
      const months = [...new Set(rows.map((r) => r.day.slice(0, 7)))].sort()
      const mName = (m) => new Date(m + '-15T12:00').toLocaleDateString('en-US', { month: 'short' }) + (m === LAST.slice(0, 7) ? ' (so far)' : '')
      const per = (t) => (t.length ? sum(t, 'cost') / t.length : null)
      const cs = CARRIERS.filter((c) => rows.some((r) => r.cg === c))
      if (!cs.length) return { svg: '<p class="sub">No pickups match the filters.</p>' }
      const grid = cs.map((c) => { const t = rows.filter((r) => r.cg === c); return { c, w: weeks.map((wk) => { const x = t.filter((r) => r.day >= wk.from && r.day <= wk.to); return { v: per(x), n: x.length } }), m: months.map((m) => per(t.filter((r) => r.day.startsWith(m)))) } })
      const mx = Math.max(PER_PICKUP_TARGET * 1.5, ...grid.flatMap((g) => [...g.w.map((x) => x.v || 0), ...g.m.map((v) => v || 0)]))
      const cell = (v, n) => (v == null ? '<td>—</td>' : `<td><span class="mb" aria-hidden="true"><i class="${v > PER_PICKUP_TARGET ? 'bad' : ''}" style="height:${Math.max(4, (v / mx) * 100)}%"></i></span><span class="${v > PER_PICKUP_TARGET ? 't-bad' : ''}">${money(v)}</span>${n != null ? `<small class="sub" style="margin:0 0 0 4px">${n}</small>` : ''}</td>`)
      const full = weeks.map((w, i) => (w.part ? -1 : i)).filter((i) => i >= 0)
      const trendOf = (g) => { const a = full.length ? g.w[full[0]].v : null, b = full.length ? g.w[full[full.length - 1]].v : null; return a == null || b == null || full.length < 2 ? null : b - a }
      const fo = pickFocus()
      const html = `<div style="overflow-x:auto"><table class="wk"><thead><tr><th>Carrier</th>${weeks.map((w) => `<th>Week of ${fmtDay(w.from)}${w.part ? ' (part)' : ''}</th>`).join('')}${months.map((m, i) => `<th class="${i ? '' : 'sep'}">${mName(m)}</th>`).join('')}<th class="sep">First to last full week</th></tr></thead><tbody>${grid.map((g) => { const d = trendOf(g); return `<tr class="click ${fo && !fo.set.has(g.c) ? 'dimrow' : ''}" data-act="carrier:${esc(g.c)}" title="Tap for ${esc(g.c)}’s scorecard"><td><b>${esc(g.c)}</b></td>${g.w.map((x) => cell(x.v, null)).join('')}${g.m.map((v, i) => cell(v, null).replace('<td>', `<td class="${i ? '' : 'sep'}">`)).join('')}<td class="sep ${d == null ? '' : d > 0.5 ? 't-bad' : d < -0.5 ? 't-good' : ''}">${d == null ? '—' : `${d > 0 ? '▲' : '▼'} ${money(Math.abs(d))}`}</td></tr>` }).join('')}</tbody></table></div><p class="sub" style="margin:8px 2px 0">Dollars are our waiting charges for every pickup that week, including pickups with no charge.</p>`
      const up = grid.filter((g) => (trendOf(g) || 0) > 0.5).map((g) => g.c), down = grid.filter((g) => (trendOf(g) || 0) < -0.5).map((g) => g.c)
      return {
        html,
        flag: { bad: up.length > 0, text: up.length ? `Getting worse: ${up.join(', ')}${down.length ? ` · better: ${down.join(', ')}` : ''}` : down.length ? `Every carrier steady or better · better: ${down.join(', ')}` : 'Every carrier about the same' },
        table: { head: ['Carrier', ...weeks.map((w) => 'Week of ' + fmtDay(w.from)), ...months.map(mName)], rows: grid.map((g) => [g.c, ...g.w.map((x) => (x.v == null ? '—' : money(x.v))), ...g.m.map((v) => (v == null ? '—' : money(v)))]) },
      }
    },
  })
  
  def('digreason', {
    tab: 'cost', q: 'Does every charge have a reason, so we can fix or dispute it?',
    sub: 'Share of charged pickups with a delay reason, week by week. Red is a week under 9 in 10. The flag looks at the last 4 weeks.',
    spec: { type: 'Column chart, one column per week', why: 'One share per week; columns against a target line show which weeks fell short.', x: 'Week, from <code>day</code>', y: 'Charged pickups with a <code>reason</code> ÷ all charged pickups', group: 'Every pickup in the plant; the date filter doesn’t change this chart. Tap a week to set the dates to it.', action: 'If a week falls under 9 in 10, remind Shipping to pick a reason for every truck past 90 minutes; without it, Finance can’t dispute.' },
    draw(W, big) {
      const wk = digitalWeeks().map((w) => { const ch = w.rows.filter((r) => r.cost > 0); const got = ch.filter((r) => r.reason && r.reason !== 'none'); return { ...w, n: ch.length, got: got.length, v: ch.length ? got.length / ch.length : 1 } })
      if (!wk.length) return { svg: '<p class="sub">No weeks to show yet.</p>' }
      const items = wk.map((w) => ({ label: w.label, v: w.v, cls: w.v < 0.9 ? 'm-bad' : 'm-teal', bad: w.v < 0.9, txt: pct(w.v), tip: [`Week of ${w.label}`, `${w.got} of ${w.n} charged pickups have a reason`, `${money(sum(w.rows.filter((r) => r.cost > 0 && (!r.reason || r.reason === 'none')), 'cost'))} without a reason`], act: `range:${w.from}:${w.to}`, hint: 'Tap to set the dates to this week' }))
      const recent = wk.slice(-4), bad = recent.filter((w) => w.v < 0.9)
      const got = sum(recent, 'got'), n = sum(recent, 'n'), share = n ? got / n : 1
      return {
        svg: colChart(W, big, { items, fmt: (v) => Math.round(v * 100) + '%', title: 'Charges with a reason', top: 1, step: 0.25, target: { v: 0.9, label: 'Target 9 in 10' }, tickW: 56, aria: 'Share of charges with a reason by week' }),
        legend: legend([['sq', 'm-teal', '9 in 10 or more'], ['sq', 'm-bad', 'Under 9 in 10']]),
        flag: bad.length ? { bad: true, text: `Last ${recent.length} weeks ${pct(share)} with a reason · ${bad.length} of them under 9 in 10, the latest the week of ${bad[bad.length - 1].label}` } : { bad: false, text: `Last ${recent.length} weeks ${pct(share)} with a reason · every one 9 in 10 or more` },
        table: { head: ['Week', 'Charged pickups', 'With a reason', 'Share'], rows: wk.map((w) => ['Week of ' + w.label, w.n, w.got, pct(w.v)]) },
      }
    },
  })

  // ================= Customers =================
  def('custcost', {
    tab: 'cs', q: 'Which customers’ pickups cost us the most in waiting charges?',
    sub: 'Our waiting charges for each customer’s pickups: solid blue has a reason on our side, grey hatching has no reason yet. Charges on the carrier’s side are not counted. Red names cost more than $15 for every pickup (to confirm).',
    spec: { type: 'Stacked horizontal bars, sorted by total', why: 'Total and split read in one bar; sorting puts the costliest customer on top.', x: 'Sum of <code>detH</code> × $75', y: 'Customer, <code>customer</code>', group: 'Stacked by whose side the <code>reason</code> is on. All sidebar filters apply. Tap a bar for that customer’s scorecard. A picked customer is highlighted and the rest greyed.', action: 'For the top customer, stage their orders before the booked time and book their trucks into quiet hours.' },
    draw(W, big) {
      const rs = cur()
      const items = CUSTOMERS.map((c) => { const t = rs.filter((r) => r.customer === c), ch = t.filter((r) => r.cost > 0), p = t.filter((r) => r.pickup).length; const us = sum(ch.filter((r) => sideOf(r.rs) === 'us'), 'cost'), no = sum(ch.filter((r) => sideOf(r.rs) === 'none'), 'cost'); const v = us + no, per = p ? v / p : 0; return { label: c, p, segs: [{ v: us, cls: 'm-blue' }, { v: no, cls: 'm-none' }], bad: per > PER_PICKUP_TARGET, txt: money(v), right: `${money(per)} a pickup`, badRight: per > PER_PICKUP_TARGET, tip: [c, `Our side: ${money(us)}`, no ? `No reason given: ${money(no)}` : '', `${p} pickups · ${money(per)} a pickup`], act: 'customer:' + c, hint: 'Tap for this customer’s scorecard', dim: isDim('customer', c) } }).filter((d) => d.p).sort((a, b) => segTot(b) - segTot(a))
      const bad = items.filter((d) => d.bad)
      return {
        svg: barList(W, big, { items, fmt: kfmt, left: big ? 170 : 130, right: 110, minTop: 100, aria: 'Waiting charges by customer' }),
        legend: legend([['sq', 'm-blue', 'Our side'], ['sq', 'm-none', 'No reason given']]),
        flag: bad.length ? { bad: true, text: `${bad.length} customer${bad.length > 1 ? 's' : ''} over $15 a pickup · top: ${items[0].label}, ${items[0].txt}` } : { bad: false, text: 'Every customer at $15 a pickup or less' },
        table: { head: ['Customer', 'Pickups', 'Our side', 'No reason', 'Per pickup'], rows: items.map((d) => [d.label, d.p, money(d.segs[0].v), money(d.segs[1].v), d.right]) },
      }
    },
  })
  
  
  def('custontime', {
    tab: 'cs', q: 'Do each customer’s trucks arrive when they are booked?',
    sub: 'Each customer’s pickups split into early, on time (within 15 minutes) and late. Early trucks wait for their slot; late ones break the plan for everyone. Red names are on time less than half the time.',
    spec: { type: '100% stacked horizontal bars', why: 'Each bar is one customer’s whole set of pickups, so shares compare fairly however many trucks they send.', x: 'Share of pickups', y: 'Customer, <code>customer</code>', group: 'Stacked by <code>arrival</code>: Early, On time, Late. Finished pickups. All sidebar filters apply. Tap a bar for that customer’s scorecard. A picked customer is highlighted and the rest greyed.', action: 'Customers with many early trucks: offer earlier slots on quiet days. Many late: agree new booked times with their carriers.' },
    draw(W, big) {
      const rs = cur().filter((r) => r.pickup && r.done)
      const items = CUSTOMERS.map((c) => { const t = rs.filter((r) => r.customer === c), n = t.length || 1; const e = t.filter((r) => r.arrival === 'Early').length, o = t.filter((r) => r.arrival === 'On time').length, l = t.filter((r) => r.arrival === 'Late').length; return { label: c, n: t.length, segs: [{ v: e / n, cls: 'm-gold' }, { v: o / n, cls: 'm-blue' }, { v: l / n, cls: 'm-ghost' }], bad: o / n < 0.5, mark: false, txt: '', right: `${pct(o / n)} on time`, badRight: o / n < 0.5, tip: [c, `${t.length} pickups`, `Early: ${e} (${pct(e / n)})`, `On time: ${o} (${pct(o / n)})`, `Late: ${l} (${pct(l / n)})`], act: 'customer:' + c, hint: 'Tap for this customer’s scorecard', dim: isDim('customer', c) } }).filter((d) => d.n).sort((a, b) => a.segs[1].v - b.segs[1].v)
      const bad = items.filter((d) => d.bad)
      return {
        svg: barList(W, big, { items, fmt: (v) => Math.round(v * 100) + '%', top: 1, step: 0.25, left: big ? 170 : 130, right: 100, aria: 'Arrival against booking by customer' }),
        legend: legend([['sq', 'm-gold', 'Early'], ['sq', 'm-blue', 'On time'], ['sq', 'm-ghost', 'Late (over 15 minutes)']]),
        flag: bad.length ? { bad: true, text: `${bad.length} customer${bad.length > 1 ? 's' : ''} on time less than half the time: ${bad.slice(0, 3).map((d) => d.label).join(', ')}` } : { bad: false, text: 'Every customer on time at least half the time' },
        table: { head: ['Customer', 'Pickups', 'Early', 'On time', 'Late'], rows: items.map((d) => [d.label, d.n, pct(d.segs[0].v), pct(d.segs[1].v), pct(d.segs[2].v)]) },
      }
    },
  })
  
  // ================= What to do next =================
  function buildActs() {
    const rs = cur(), ch = rs.filter((r) => r.cost > 0), total = sum(ch, 'cost')
    const acts = []
    const by = {}; ch.forEach((r) => partsOf(r).forEach(([k, v]) => (by[k] = (by[k] || 0) + v)))
    // Shipping's own two biggest reasons first, then the two biggest that need another team.
    Object.entries(by).filter(([k]) => SHIP.has(k)).sort((a, b) => b[1] - a[1]).slice(0, 2).forEach(([k, v]) => { const R = REASONS[k]; acts.push({ team: 'ship', short: `Fix: ${R.label}`, title: R.fix, why: `“${R.label}” caused ${money(v)} of our waiting charges, ${pct(v / total)} of them. Shipping runs this step.`, owner: 'Shipping', v, goto: 'fixship' }) })
    Object.entries(by).filter(([k]) => teamOf(k) === 'other').sort((a, b) => b[1] - a[1]).slice(0, 2).forEach(([k, v]) => { const R = REASONS[k]; acts.push({ team: 'esc', short: `Escalate: ${R.label}`, title: `Ask ${R.owner}: ${R.fix.charAt(0).toLowerCase() + R.fix.slice(1)}`, why: `“${R.label}” caused ${money(v)} of our waiting charges, ${pct(v / total)} of them. ${R.owner} owns this step, so Shipping brings it to them with the trucks behind it.`, owner: R.owner, v, goto: 'fixother' }) })
    const ca = rs.filter((r) => r.disp > 0)
    if (ca.length) { const byc = {}; ca.forEach((r) => (byc[r.cg] = (byc[r.cg] || 0) + r.disp)); const [c1, v1] = Object.entries(byc).sort((a, b) => b[1] - a[1])[0]; acts.push({ team: 'esc', short: 'Dispute carrier-side charges', title: `Send Finance ${ca.length} charge lines that were on the carrier’s side`, why: `Driver or trailer problems, not ours. ${c1} has the most: ${money(v1)}. Send the gate and dock timestamps with the dispute.`, owner: 'Finance and carrier manager', v: sum(ca, 'disp'), goto: 'nxdispute' }) }
    const cells = {}; rs.filter((r) => r.dockWait != null).forEach((r) => { const k = r.dow + ':' + r.hr; cells[k] = cells[k] || { d: r.dow, h: r.hr, t: [] }; cells[k].t.push(r) })
    const worst = Object.values(cells).filter((c) => c.t.length >= 3).map((c) => ({ ...c, v: avg(c.t.map((r) => r.dockWait)), cost: sum(c.t, 'cost') })).sort((a, b) => b.cost - a.cost)[0]
    const dn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    if (worst && worst.cost) acts.push({ team: 'ship', short: `Re-book ${dn[worst.d].slice(0, 3)} ${hourLabel(worst.h)}`, title: `Book fewer trucks on ${dn[worst.d]}s at ${hourLabel(worst.h)}`, why: `Trucks arriving then waited ${dur(worst.v)} on average for a dock and ran up ${money(worst.cost)} in charges.`, owner: 'Shipping (bookings)', v: worst.cost, goto: 'nxbook' })
    const none = by.none || 0
    if (none) acts.push({ team: 'ship', short: 'Pick missing reasons', title: 'Pick a reason for every truck past 90 minutes', why: `${money(none)} of charges have no reason, so we can’t tell whether to fix them or dispute them.`, owner: 'Shipping', v: none, goto: 'digreason' })
    acts.sort((a, b) => b.v - a.v)
    const live = ROWS.filter((r) => !r.done && r.pickup && r.onsite > 90 && passes(r, { date: false })).sort((a, b) => b.onsite - a.onsite)
    if (live.length) acts.unshift({ now: true, team: 'ship', short: 'Move trucks on site now', title: `Right now: move ${live.length} truck${live.length > 1 ? 's' : ''} close to or past 2 hours to the front`, why: live.slice(0, 3).map((r) => `Trailer ${r.trailer} (${r.cg}), ${dur(r.onsite)}, ${STAGE_NAMES[r.stage || 'yard'].toLowerCase()}`).join(' · '), owner: 'Shipping and Dock', v: sum(live, (r) => (Math.max(0, r.onsite - FREE) / 60) * RATE), goto: 'rtdeadline' })
    return { acts, total, live }
  }
  
  // ---------- Shipping's own delays, other teams', and the huddle ----------
  const stepAvg = (rows, key) => avg(rows.filter((r) => r.pickup && r.done && r[key] != null).map((r) => r[key]))
  // The step that runs furthest past its time limit on average (finished pickups).
  function worstStep(rows) {
    return STEPS.map((st) => ({ ...st, v: stepAvg(rows, st.key) })).filter((s) => s.v != null).map((s) => ({ ...s, past: s.v - s.max })).sort((a, b) => b.past - a.past)[0] || null
  }
  // Our charges by team: Shipping, another team, no reason given. The carrier's side is kept apart.
  function teamSplit(rows) {
    const t = { ship: 0, other: 0, none: 0, carrier: sum(rows, 'disp'), by: {} }
    rows.forEach((r) => partsOf(r).forEach(([k, v]) => { const tm = teamOf(k); t[tm === 'carrier' ? 'none' : tm] += v; t.by[k] = (t.by[k] || 0) + v }))
    t.ours = t.ship + t.other + t.none
    return t
  }

  def('huddle', {
    tab: 'today', live: true, wide: true, q: 'What do we tell the team at the huddle?',
    sub: 'Yesterday’s numbers, today so far, and the one Shipping delay to work on first. This card counts every pickup, so the filters don’t change it.',
    spec: { type: 'Summary figures', why: 'A huddle needs a few numbers that can be read out loud, not a chart.', x: '—', y: '—', group: 'Every pickup yesterday and today. The date filter and the other filters don’t apply.', action: 'Read it out at the start of the shift and give the “work on first” item an owner for the day.' },
    draw() {
      const today = LAST, yk = [...DAYS].reverse().find((k) => k < today)
      const yr = yk ? ROWS.filter((r) => r.day === yk) : [], ypk = yr.filter((r) => r.pickup)
      const yt = teamSplit(yr), ys = worstStep(yr), ylong = ypk.filter((r) => r.done && r.turn > FREE).length, ych = ypk.filter((r) => r.cost > 0).length
      const tr = ROWS.filter((r) => r.day === today && r.pickup), sofar = sum(tr, (r) => accrued(r, NOW))
      const on = ROWS.filter((r) => !r.done && r.pickup), near = on.filter((r) => r.onsite >= 90 && r.onsite < FREE).length, past = on.filter((r) => r.onsite >= FREE).length
      // Work on first: the Shipping reason with the most money over the last 7 days.
      const wk = ROWS.filter((r) => r.day > addDays(today, -7) && r.day <= today), wt = teamSplit(wk)
      const topK = Object.entries(wt.by).filter(([k]) => SHIP.has(k)).sort((a, b) => b[1] - a[1])[0]
      const fig = (label, val, note, bad) => `<div class="hd-fig${bad ? ' bad' : ''}"><span>${label}</span><b>${val}</b><small>${note}</small></div>`
      const html = `<div class="huddle">
        <section><h4>Yesterday${yk ? ', ' + fmtDow(yk) : ''}</h4><div class="hd-row">
          ${fig('Waiting charges', money(yt.ours), `From ${ypk.length} pickup${ypk.length === 1 ? '' : 's'}, about ${money(ypk.length ? yt.ours / ypk.length : 0)} each`, false)}
          ${fig('Shipping can fix', money(yt.ship), yt.ours ? `${pct(yt.ship / yt.ours)} of the charges came from steps Shipping runs` : 'No charges', false)}
          ${fig('Pickups over 2 hours', `${ylong}`, `${ych} of them ${ych === 1 ? 'was' : 'were'} charged`, ylong > 0)}
          ${fig('Furthest over its limit', ys ? esc(ys.label) : '—', ys ? `${dur(ys.v)} on average. The limit is ${ys.max} minutes.` : '', ys && ys.past > 0)}
        </div></section>
        <section><h4>Today, as of ${clock(NOW)}</h4><div class="hd-row">
          ${fig('Waiting charges so far', money(sofar), `From ${tr.length} pickup${tr.length === 1 ? '' : 's'} today`, false)}
          ${fig('Pickups on site now', `${on.length}`, 'At the gate, in the yard or at a dock', false)}
          ${fig('About to be charged', `${near}`, 'On site 90 minutes to 2 hours. Move them up.', near > 0)}
          ${fig('Being charged now', `${past}`, 'Past 2 hours, $75 an hour each', past > 0)}
        </div></section>
        ${topK ? `<section class="hd-first"><h4>Work on first</h4><p><b>${esc(REASONS[topK[0]].label)}</b>: ${money(topK[1])} in the last 7 days. ${esc(REASONS[topK[0]].fix)}</p></section>` : ''}
      </div>`
      return {
        html,
        flag: { bad: false, info: true, text: past ? `${past} pickup${past === 1 ? '' : 's'} on site already charged · move ${past === 1 ? 'it' : 'them'} to the front` : 'No pickup on site is charged right now' },
        table: { head: ['', 'Figure'], rows: [['Yesterday’s waiting charges', money(yt.ours)], ['Shipping can fix', money(yt.ship)], ['Pickups over 2 hours yesterday', ylong], ['Furthest over its limit yesterday', ys ? `${ys.label}, ${dur(ys.v)} (limit ${ys.max} min)` : '—'], ['Waiting charges so far today', money(sofar)], ['Pickups on site now', on.length], ['About to be charged (90 minutes to 2 hours)', near], ['Being charged now (past 2 hours)', past]] },
      }
    },
  })

  def('fixship', {
    tab: 'why', q: 'Which of Shipping’s own delays cost us the most?',
    sub: 'Waiting charges from the steps Shipping runs: getting the order ready, giving the truck a dock, and release & check-out. On the right is that step’s average time against its limit; red is past the limit. Hover over a bar for the step, and tap it to look at that reason only.',
    spec: { type: 'Ranked horizontal bars', why: 'Ranking puts the delay worth the most money first, so the team knows where to start.', x: 'Our part of <code>detH</code> × $75, shared between the steps that ran past their limit', y: 'Shipping reason, <code>reason</code>', group: 'Release & check-out counts as Shipping’s. All page filters apply. Tap a bar to filter the page to that reason.', action: 'Work on the top bar this week and check it again at the weekly review.' },
    draw(W, big) {
      const rs = cur({ skip: 'reason' }), by = {}; let all = 0
      rs.filter((r) => r.cost > 0).forEach((r) => partsOf(r, 'reason').forEach(([k, v]) => { all += v; if (!SHIP.has(k)) return; by[k] = by[k] || { k, v: 0, t: [] }; by[k].v += v; by[k].t.push(r) }))
      const data = Object.values(by).sort((a, b) => b.v - a.v)
      if (!data.length) return { svg: '<p class="sub">No charges from Shipping’s steps in these days.</p>', flag: { bad: false, text: 'No charges from Shipping’s steps in these days' } }
      const tot = sum(data, 'v')
      const rows = data.map((d) => { const R = REASONS[d.k], st = STEPS.find((s) => s.key === STEP_OF[d.k][0]), a = stepAvg(rs, st.key); return { ...d, R, st, a, over: a != null && a > st.max } })
      const items = rows.map((d) => ({ label: d.R.label, v: d.v, cls: 'm-blue', txt: money(d.v), right: `${dur(d.a)} · limit ${d.st.max} min`, badRight: d.over, tip: [d.R.label, `${money(d.v)} · ${d.t.length} pickup${d.t.length === 1 ? '' : 's'}`, `${pct(d.v / all)} of our waiting charges`, `${d.over ? "<span class='tb'>" : ''}${d.st.label}: ${dur(d.a)} on average, limit ${d.st.max} min${d.over ? '</span>' : ''}`, `Fix: ${d.R.fix}`], act: 'reason:' + d.k, hint: S.reasons.has(d.k) ? 'Tap to remove this filter' : 'Tap to look at this reason only', dim: isDim('reason', d.k) }))
      const overN = rows.filter((d) => d.over)
      return {
        svg: barList(W, big, { items, fmt: kfmt, left: big ? 230 : 180, right: big ? 220 : 190, aria: 'Waiting charges from Shipping’s own steps' }),
        legend: legend([['sq', 'm-blue', 'Shipping can fix']]) + `<span class="lg"><b class="t-bad">Red</b>&nbsp;step past its time limit</span>`,
        flag: { bad: overN.length > 0, text: `Shipping can fix ${money(tot)}, ${pct(all ? tot / all : 0)} of our waiting charges · start with ${rows[0].R.label}${overN.length ? ` · ${overN.map((d) => d.st.label).filter((v, i, a) => a.indexOf(v) === i).join(' and ')} past the limit` : ''}` },
        table: { head: ['Reason', 'Pickups', 'Waiting charges', 'Share of ours', 'Step', 'Average', 'Limit'], rows: rows.map((d) => [d.R.label, d.t.length, money(d.v), pct(d.v / all), d.st.label, dur(d.a), d.st.max + ' min']) },
      }
    },
  })

  def('fixother', {
    tab: 'why', q: 'Which delays need another team, and who do we escalate to?',
    sub: 'Waiting charges from steps Shipping doesn’t run, by the team that owns them. Grey hatching has no reason yet, so Shipping picks one first. The carrier’s side is not here: it is in “What can we send back to carriers?”. Tap a bar to list the trucks.',
    spec: { type: 'Ranked horizontal bars', why: 'Puts a team name on each amount, so Shipping knows who to call and with how much.', x: 'Our part of <code>detH</code> × $75 for reasons Shipping doesn’t own', y: 'Team that owns the reason (dock crew, QA, Production, Maintenance, gate)', group: 'Grey: no reason given yet. All page filters apply. Tap a bar to list the trucks behind it.', action: 'Take the top team’s amount and its trucks to that team’s lead at the weekly review.' },
    draw(W, big) {
      const rs = cur().filter((r) => r.cost > 0), by = {}; let all = 0
      rs.forEach((r) => partsOf(r).forEach(([k, v]) => {
        all += v; const tm = teamOf(k); if (tm === 'ship') return
        const R = REASONS[k] || REASONS.none, o = tm === 'other' ? R.owner : 'No reason given'
        by[o] = by[o] || { o, tm, v: 0, t: [], rs: {} }; by[o].v += v; if (!by[o].t.includes(r)) by[o].t.push(r); by[o].rs[R.label] = (by[o].rs[R.label] || 0) + v
      }))
      const data = Object.values(by).sort((a, b) => (a.tm === b.tm ? b.v - a.v : a.tm === 'other' ? -1 : 1))
      if (!data.length) return { svg: '<p class="sub">Every waiting charge in these days is on Shipping’s steps.</p>', flag: { bad: false, info: true, text: 'Nothing to escalate in these days' } }
      const items = data.map((d) => ({ label: d.o, v: d.v, cls: d.tm === 'other' ? 'm-other' : 'm-none', txt: money(d.v), right: d.tm === 'other' ? `Escalate to ${d.o}` : 'Shipping picks a reason', tip: [d.o, `${money(d.v)} · ${d.t.length} pickup${d.t.length === 1 ? '' : 's'}`, ...Object.entries(d.rs).sort((a, b) => b[1] - a[1]).map(([l, v]) => `${l}: ${money(v)}`)], act: listAct('esc-' + d.o, d.o, 'Charged pickups, most expensive first', d.t.slice().sort((a, b) => b.cost - a.cost)), hint: 'Tap to list these trucks' }))
      const top = data.find((d) => d.tm === 'other'), other = sum(data.filter((d) => d.tm === 'other'), 'v')
      return {
        svg: barList(W, big, { items, fmt: kfmt, left: big ? 200 : 160, right: big ? 230 : 190, aria: 'Waiting charges that need another team' }),
        legend: legend([['sq', 'm-other', 'Needs another team'], ['sq', 'm-none', 'No reason given']]),
        flag: { bad: false, info: true, text: top ? `${money(other)} needs another team, ${pct(all ? other / all : 0)} of ours · escalate to ${top.o} first (${money(top.v)})` : 'Nothing needs another team in these days' },
        table: { head: ['Team', 'Pickups', 'Waiting charges', 'Share of ours', 'Next step'], rows: data.map((d) => [d.o, d.t.length, money(d.v), pct(all ? d.v / all : 0), d.tm === 'other' ? `Escalate to ${d.o}` : 'Shipping picks a reason']) },
      }
    },
  })

  def('nxsave', {
    tab: 'next', q: 'Which action is worth the most money?',
    sub: 'Waiting charges each action on this page would go after, in the days you picked. Red is the one to start with. The live action shows what trucks on site have run up so far.',
    spec: { type: 'Ranked horizontal bars', why: 'Ranking turns the action list into a priority order anyone can read out loud.', x: 'Waiting charges linked to each action (<code>detH</code> × $75, grouped by <code>reason</code>, <code>carrier</code> or arrival hour)', y: 'Action', group: 'All sidebar filters apply. Tap a bar to open the chart behind the action.', action: 'Give the top action an owner and a date this week; check this chart again next week to see whether it moved.' },
    draw(W, big) {
      const { acts } = buildActs()
      if (!acts.length) return { svg: '<p class="sub">No charges in these days. Pick a wider date range.</p>' }
      const mx = Math.max(...acts.map((a) => a.v))
      const items = acts.map((a) => ({ label: a.short, v: a.v, cls: a.v === mx ? 'm-bad' : a.now ? 'm-gold' : 'm-blue', txt: money(a.v), right: a.owner.split(' ')[0], tip: [a.short, a.title, `${money(a.v)} ${a.now ? 'run up so far' : 'at stake in these days'}`, `Owner: ${a.owner}`], act: 'goto:' + a.goto, hint: 'Tap to open the chart behind it' }))
      return {
        svg: barList(W, big, { items, fmt: kfmt, left: big ? 230 : 200, right: 80, minTop: 100, aria: 'Money at stake by action' }),
        legend: legend([['sq', 'm-bad', 'Most money at stake'], ['sq', 'm-blue', 'Other actions'], ['sq', 'm-gold', 'Trucks on site now']]),
        flag: { bad: false, info: true, text: `Start with “${acts.slice().sort((a, b) => b.v - a.v)[0].short}”: ${money(mx)}` },
        table: { head: ['Action', 'Owner', 'Money at stake'], rows: acts.map((a) => [a.short, a.owner, money(a.v)]) },
      }
    },
  })
  
  def('nxowner', {
    tab: 'next', q: 'Which team owns the most waiting charges?',
    sub: 'Our waiting charges by the team that owns the delay reason. Solid blue teams are ours; grey hatching has no reason picked yet. Charges on the carrier’s side are not counted.',
    spec: { type: 'Ranked horizontal bars', why: 'Puts a name on the money: each bar is a team that can be asked to act.', x: 'Sum of <code>detH</code> × $75', y: 'Owner of the <code>reason</code> (Shipping, Dock crew, QA, Production, Carrier …)', group: 'Colour by whose side the reason is on. All sidebar filters apply. Tap a bar to list the trucks.', action: 'Take the top team’s number to its lead with a target for next month.' },
    draw(W, big) {
      const ch = cur().filter((r) => r.cost > 0)
      const by = {}; ch.forEach((r) => partsOf(r).forEach(([rk, v]) => { const R = REASONS[rk] || REASONS.none; const k = R.owner === '—' ? 'No reason given' : R.owner; by[k] = by[k] || { k, side: R.side, t: [], v: 0 }; if (!by[k].t.includes(r)) by[k].t.push(r); by[k].v += v }))
      const data = Object.values(by).sort((a, b) => b.v - a.v)
      if (!data.length) return { svg: '<p class="sub">No charges in these days.</p>' }
      const items = data.map((d, i) => ({ label: d.k, v: d.v, cls: d.side === 'us' ? 'm-blue' : d.side === 'carrier' ? 'm-carrier' : 'm-none', bad: i === 0 && d.side === 'us', txt: money(d.v), right: `${d.t.length} trucks`, tip: [d.k, `${money(d.v)} · ${d.t.length} trucks`, SIDE_LABEL[d.side]], act: listAct('own-' + i, d.k, 'Charged pickups, most expensive first', d.t.slice().sort((a, b) => b.cost - a.cost)), hint: 'Tap to list these trucks' }))
      return {
        svg: barList(W, big, { items, fmt: kfmt, left: big ? 190 : 160, right: 80, minTop: 100, aria: 'Waiting charges by owning team' }),
        legend: legend([['sq', 'm-blue', 'Our team'], ['sq', 'm-none', 'No reason given']]),
        flag: { bad: data[0].side === 'us', text: `${data[0].k} owns ${money(data[0].v)}, ${pct(data[0].v / sum(data, 'v'))} of our charges` },
        table: { head: ['Owner', 'Trucks', 'Charges'], rows: data.map((d) => [d.k, d.t.length, money(d.v)]) },
      }
    },
  })
  
  def('nxdispute', {
    tab: 'next', q: 'Which carrier charges should Finance dispute first?',
    sub: 'The carrier’s part of each charge, by carrier: the minutes lost getting ready because the trailer failed its check, wasn’t pre-cooled, or the driver wasn’t at the truck. They are not counted in any of our totals. These are the lines to send back with the gate and dock times.',
    spec: { type: 'Ranked horizontal bars', why: 'Finance works one carrier at a time; ranking shows which invoice to open first.', x: 'Sum of <code>detH</code> × $75 where the <code>reason</code> is on the carrier’s side', y: 'Carrier, <code>carrier</code>', group: 'All sidebar filters apply. Tap a bar to list the lines to dispute.', action: 'Send the top carrier its lines with timestamps this week; ask for credit on the next invoice.' },
    draw(W, big) {
      if (partActive()) return { svg: '<p class="sub" style="padding:8px 2px">Charges on the carrier’s side aren’t split by our reasons, sides or teams. Clear that filter to see them.</p>', flag: { bad: false, text: 'Hidden while a reason is picked' } }
      const ca = cur({ skip: 'side' }).filter((r) => r.disp > 0)
      if (!ca.length) return { svg: '<p class="sub">No charges on the carrier’s side in these days.</p>', flag: { bad: false, text: 'Nothing to dispute' } }
      const by = {}; ca.forEach((r) => (by[r.cg] = by[r.cg] || []).push(r))
      const data = Object.entries(by).map(([c, t]) => ({ c, t, v: sum(t, 'disp') })).sort((a, b) => b.v - a.v)
      const items = data.map((d, i) => ({ label: d.c, v: d.v, cls: 'm-carrier', txt: money(d.v), right: `${d.t.length} line${d.t.length > 1 ? 's' : ''}`, tip: [d.c, `${d.t.length} charge lines to dispute`, money(d.v), ...[...new Set(d.t.map((r) => (REASONS[r.crs] || REASONS.none).label))].slice(0, 3)], act: listAct('disp-' + i, `Dispute: ${d.c}`, 'Charge lines on the carrier’s side', d.t.slice().sort((a, b) => b.disp - a.disp), (r) => (REASONS[r.crs] || REASONS.none).label), hint: 'Tap to list the lines' }))
      return {
        svg: barList(W, big, { items, fmt: kfmt, left: big ? 190 : 160, right: 70, minTop: 50, aria: 'Charges to dispute by carrier' }),
        legend: legend([['sq', 'm-carrier', "Carrier's side, to dispute"]]),
        // Worth chasing only from $100 in the dates picked (threshold to confirm).
        flag: sum(data, 'v') >= 100
          ? { bad: true, text: `${money(sum(data, 'v'))} to dispute · start with ${data[0].c}` }
          : { bad: false, info: true, text: `Only ${money(sum(data, 'v'))} to dispute, not worth chasing · biggest: ${data[0].c}` },
        table: { head: ['Carrier', 'Lines', 'To dispute'], rows: data.map((d) => [d.c, d.t.length, money(d.v)]) },
      }
    },
  })
  
  def('costdisp', { ...CHARTS.nxdispute, tab: 'cost', span: 's5', q: 'What can we send back to carriers?', sub: 'The carrier’s part of each charge: minutes lost getting ready because the trailer failed its check, wasn’t pre-cooled, or the driver wasn’t at the truck. Our part of the same trucks stays in our totals; this part is kept apart. Tap a carrier to list its lines.' })
  CHARTS.costdisp.id = 'costdisp'
  
  def('nxbook', {
    tab: 'next', q: 'Which booking slots should Shipping thin out?',
    sub: 'The six weekday-and-hour slots whose trucks ran up the most waiting charges, with the average wait for a dock. Red waits are over the 15-minute target.',
    spec: { type: 'Ranked horizontal bars', why: 'Turns the dock heat map into a short to-do list of slots to re-book.', x: 'Sum of <code>detH</code> × $75', y: 'Weekday and hour of arrival, from <code>arrived</code>', group: 'Slots with at least 3 trucks. All sidebar filters apply. Tap a slot to list its trucks.', action: 'Move one or two bookings out of each red slot into the nearest quiet hour, and tell the carriers a week ahead.' },
    draw(W, big) {
      const rs = cur().filter((r) => r.dockWait != null)
      const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
      const cells = {}; rs.forEach((r) => { const k = r.dow + ':' + r.hr; (cells[k] = cells[k] || { d: r.dow, h: r.hr, t: [] }).t.push(r) })
      const data = Object.values(cells).filter((c) => c.t.length >= 3).map((c) => ({ ...c, v: sum(c.t, 'cost'), w: avg(c.t.map((r) => r.dockWait)) })).filter((c) => c.v > 0).sort((a, b) => b.v - a.v).slice(0, 6)
      if (!data.length) return { svg: '<p class="sub">No slot with charges in these days.</p>' }
      const items = data.map((d) => ({ label: `${names[d.d]} ${hourLabel(d.h)}`, v: d.v, cls: d.w > DOCK_WAIT_TARGET ? 'm-bad' : 'm-blue', txt: money(d.v), right: `${dur(d.w)} dock wait`, badRight: d.w > DOCK_WAIT_TARGET, tip: [`${names[d.d]}, ${hourLabel(d.h)}–${hourLabel(d.h + 1)}`, `${d.t.length} trucks`, `Charges: ${money(d.v)}`, `Waited ${dur(d.w)} for a dock on average`], act: `cell:${d.d}:${d.h}`, hint: 'Tap to list these trucks' }))
      return {
        svg: barList(W, big, { items, fmt: kfmt, left: big ? 130 : 100, right: 130, minTop: 100, aria: 'Most expensive booking slots' }),
        legend: legend([['sq', 'm-bad', 'Dock wait over 15 minutes'], ['sq', 'm-blue', 'Dock wait within 15 minutes']]),
        flag: { bad: false, info: true, text: `Top slot: ${items[0].label}, ${items[0].txt}` },
        table: { head: ['Slot', 'Trucks', 'Charges', 'Average dock wait'], rows: data.map((d) => [`${names[d.d]} ${hourLabel(d.h)}`, d.t.length, money(d.v), dur(d.w)]) },
      }
    },
  })
  
  def('nxcurve', {
    tab: 'next', q: 'How much would each 15 minutes saved be worth?',
    sub: 'Waiting charges left if every charged pickup in these days had been this many minutes faster. The first minutes save the most, because many trucks are only just over 2 hours.',
    spec: { type: 'Line (charges left against minutes saved)', why: 'Shows the return on each extra minute, so the team can pick a realistic goal instead of “zero”.', x: 'Minutes saved on every charged pickup (0 to 90)', y: 'Charges left: sum of max(0, <code>detH</code> × 60 − minutes saved) ÷ 60 × $75', group: 'Charged pickups only. All sidebar filters apply. Hover a point for the saving.', action: 'Pick the saving the team can hit (often 15–30 minutes) and set it as the target on the step from Overall Yard Efficiency.' },
    draw(W, big) {
      const ch = cur().filter((r) => r.cost > 0), now = sum(ch, 'cost'), nDays = dayCount(S.from, S.to)
      const left = (m) => sum(ch, (r) => (Math.max(0, r.detH * 60 - m) / 60) * RATE * (r.detH ? r.cost / (r.detH * RATE) : 0))
      const ms = []; for (let m = 0; m <= 90; m += 5) ms.push(m)
      const pts = ms.map((m) => { const v = left(m); return { label: m + '', v, show: m === 15 || m === 30, txt: m ? `${money(now - v)} saved` : '', cls: m === 15 || m === 30 ? 'm-teal' : 'm-blue', tip: [`${m} minutes faster`, `Charges left: ${money(v)}`, `Saved: ${money(now - v)} (${pct((now - v) / (now || 1))})`, `About ${money(((now - v) / nDays) * 365)} a year (estimate)`] } })
      const s15 = now - left(15), s30 = now - left(30)
      return {
        svg: lineChart(W, big, { pts, fmt: kfmt, title: 'Charges left', minTop: 200, area: true, dots: false, tickW: 40, aria: 'Charges left by minutes saved', extra: (f) => `<text class="axis-t" x="${f.W - f.r}" y="${f.H - 4}" text-anchor="end">Minutes saved per charged pickup</text>` }),
        legend: legend([['line', 's-blue', 'Charges left'], ['dot', 'm-teal', '15 and 30 minutes faster']]),
        flag: { bad: false, text: `15 minutes faster saves ${money(s15)} (${pct(s15 / (now || 1))}) · 30 minutes saves ${money(s30)}` },
        table: { head: ['Minutes faster', 'Charges left', 'Saved'], rows: pts.map((p, i) => [ms[i], money(p.v), money(now - p.v)]) },
      }
    },
  })
  
  // ---------- bar versions of the former plot charts ----------
  // Grouped columns: groups [{label, label2, bars:[{v, cls, txt, bad, tip, act}]}]
  function groupCols(W, big, o) {
    const H = o.H || (big ? 420 : 280), f = { W, H, l: 54, r: 12, t: 30, b: 46 }
    const nt = o.top ? { top: o.top, step: o.step } : niceTop(Math.max(o.minTop || 0, ...o.groups.flatMap((g) => g.bars.map((b) => b.v || 0))), 4)
    f.y = (v) => f.t + (H - f.t - f.b) * (1 - Math.min(v, nt.top) / nt.top)
    let s = yGrid(f, nt.top, nt.step, o.fmt, o.title)
    const band = (W - f.l - f.r) / o.groups.length, k = o.groups[0].bars.length, bw = Math.min(big ? 40 : 26, (band * 0.78) / k)
    o.groups.forEach((g, i) => {
      const cx = f.l + band * i + band / 2, x0 = cx - (bw * k + 3 * (k - 1)) / 2
      g.bars.forEach((b, j) => {
        const x = x0 + j * (bw + 3), y = f.y(b.v || 0)
        s += `<path class="${b.cls} mk g-up" style="--d:${i * 70 + j * 90}ms" d="${barV(x, y, bw, f.y(0) - y)}" ${tipOf(b)} ${b.act ? act(b.act, `${g.label}: ${b.txt ?? o.fmt(b.v)}`) : ''}/>`
        if (b.v > 0) s += `<text class="${b.bad ? 'lab-bad' : 'lab'}" x="${x + bw / 2}" y="${y - 6}" text-anchor="middle" style="pointer-events:none">${b.txt ?? o.fmt(b.v)}</text>`
      })
      s += `<text class="tick" x="${cx}" y="${H - f.b + 16}" text-anchor="middle">${esc(g.label)}</text>${g.label2 ? `<text class="tick" x="${cx}" y="${H - f.b + 30}" text-anchor="middle">${esc(g.label2)}</text>` : ''}`
    })
    if (o.target) s += `<line class="line s-bad dash" stroke-width="1.5" x1="${f.l}" x2="${W - f.r}" y1="${f.y(o.target.v)}" y2="${f.y(o.target.v)}" style="pointer-events:none"/><text class="lab-bad" x="${W - f.r}" y="${f.t - 14}" text-anchor="end">- - ${o.target.label}</text>`
    return svgWrap(W, H, s, o.aria)
  }
  
  def('scatter', {
    tab: 'yard', q: 'At what arrival hour do pickups end up past 2 hours?',
    sub: 'Pickups counted by the hour they arrived. Red were charged; grey stayed past 2 hours but is not ours to pay (arrived more than 15 minutes late, or the wait was on the carrier’s side); blue left within 2 hours.',
    spec: { type: 'Stacked columns, one per arrival hour', why: 'Counts per hour show both how busy the hour is and how much of it ran over, in one column.', x: 'Hour of arrival, from <code>arrived</code>', y: 'Number of pickups, split by <code>turn</code> over 120 minutes and <code>detH</code> > 0', group: 'Finished pickups only. All sidebar filters apply. A red share label means more than 15% of that hour’s pickups were charged. Tap an hour to list its trucks over 2 hours.', action: 'A tall red part in one hour means too many bookings then: move bookings or add dock staff for that hour.' },
    draw(W, big) {
      const rs = cur().filter((r) => r.pickup && r.done)
      const items = []
      for (let h = 4; h <= 20; h++) {
        const t = rs.filter((r) => r.hr === h); if (!t.length && (h < 5 || h > 19)) continue
        const ch = t.filter((r) => r.cost > 0), ov = t.filter((r) => !r.cost && r.turn > FREE), ok = t.length - ch.length - ov.length, sh = t.length ? ch.length / t.length : 0
        items.push({ h, label: (h % 12 || 12) + (h < 12 ? 'a' : 'p'), segs: [{ v: ok, cls: 'm-blue' }, { v: ov.length, cls: 'm-ghost' }, { v: ch.length, cls: 'm-bad' }], bad: sh > 0.15, txt: ch.length ? pct(sh) : '', tip: [`Arrived ${hourLabel(h)}–${hourLabel(h + 1)}`, `${t.length} pickups`, `<span class='tb'>${ch.length} charged: ${money(sum(ch, 'cost'))}</span>`, ov.length ? `${ov.length} over 2 hours, no charge (late)` : '', `${ok} left within 2 hours`], act: listAct('sc-' + h, `Arrived ${hourLabel(h)}–${hourLabel(h + 1)}, over 2 hours`, 'Pickups, longest first', [...ch, ...ov].sort((a, b) => b.turn - a.turn)), hint: 'Tap to list the trucks over 2 hours' })
      }
      const ch = rs.filter((r) => r.cost > 0), worst = items.slice().sort((a, b) => b.segs[2].v - a.segs[2].v)[0]
      return {
        svg: colChart(W, big, { items, fmt: (v) => v, title: 'Pickups', minTop: 4, tickW: 34, aria: 'Pickups by arrival hour, charged or not' }),
        legend: legend([['sq', 'm-blue', 'Left within 2 hours'], ['sq', 'm-ghost', 'Over 2 hours, not ours to pay'], ['sq', 'm-bad', 'Charged']]) + '<span class="lg">Label: share charged</span>',
        flag: ch.length ? { bad: true, text: `${ch.length} of ${rs.length} pickups charged · most at ${hourLabel(worst.h)}` } : { bad: false, text: 'No pickup charged' },
        table: { head: ['Hour', 'Pickups', 'Charged to us', 'Over 2 hours, not ours to pay'], rows: items.map((d) => [hourLabel(d.h), segTot(d), d.segs[2].v, d.segs[1].v]) },
      }
    },
  })
  
  def('dumbbell', {
    tab: 'yard', q: 'Which steps are longer on the visits we pay for?',
    sub: 'Average minutes in each step: blue for pickups that left within 2 hours, red for pickups that were charged. A step that is slow on every visit, like release, shows a small gap here but can still cost the most: the flag names the step with the most money.',
    spec: { type: 'Paired horizontal bars, one pair per step', why: 'The same step side by side for both groups makes the extra minutes easy to read and say out loud.', x: 'Average minutes in the step', y: 'Step: <code>orderWait</code>, <code>dockWait</code>, <code>preload</code>, <code>load</code>, <code>inspect</code>, <code>paperwork</code>', group: 'Pickups split by charged or not (<code>detH</code> > 0). The extra minutes for charged trucks are on the right. All sidebar filters apply. Tap a step to list the charged trucks, slowest first.', action: 'Put the owner of the step with the most extra minutes on it first; for example, a big “Waiting for a dock” gap means rework the booking plan.' },
    draw(W, big) {
      const rs = cur().filter((r) => r.pickup && r.done)
      const ok = rs.filter((r) => r.detH === 0), ch = rs.filter((r) => r.cost > 0)
      if (!ok.length || !ch.length) return { svg: '<p class="sub" style="padding:8px 2px">No charged pickups in this group, so there is nothing to compare.</p>', flag: { bad: false, text: 'Nothing to compare' } }
      const stepMoney = {}; rs.forEach((r) => Object.entries(r.parts).forEach(([k, v]) => { const s = STEP_OF[k]; if (s) { const st = STEPS.find((x) => x.key === s[s.length - 1]); stepMoney[st.label] = (stepMoney[st.label] || 0) + v } }))
      const topStep = Object.entries(stepMoney).sort((a, b) => b[1] - a[1])[0]
      const data = STEPS.map((st) => ({ ...st, a: avg(ok.map((r) => r[st.key])) || 0, b: avg(ch.map((r) => r[st.key])) || 0 }))
      const rh = big ? 64 : 50, H = 16 + data.length * rh + 26
      const f = { W, H, l: big ? 190 : 150, r: 110, t: 8, b: 24 }
      const { top, step } = niceTop(Math.max(60, ...data.map((d) => Math.max(d.a, d.b))), 4)
      f.x = (v) => f.l + (v / top) * (W - f.l - f.r)
      let s = xGrid(f, top, step, (v) => v + ' min', '')
      const maxGap = Math.max(...data.map((d) => d.b - d.a))
      data.forEach((d, i) => {
        const y = f.t + 6 + i * rh, bh = Math.min(18, (rh - 14) / 2), gap = d.b - d.a, worst = gap === maxGap && gap > 0
        const tip = tipAttr(d.label, [`Left within 2 hours: ${dur(d.a)}`, `<span class='tb'>Charged pickups: ${dur(d.b)}</span>`, `Target: under ${d.max} min`], 'Tap to list the charged trucks, slowest first')
        s += `<rect class="hit" x="0" y="${y - 4}" width="${W}" height="${2 * bh + 10}" ${tip} ${act('step:' + d.key, d.label)}/>`
        s += `<text class="${worst ? 'lab-bad' : 'lab'}" x="${f.l - 10}" y="${y + bh + 4}" text-anchor="end" style="pointer-events:none">${d.label}</text>`
        s += `<path class="m-blue g-right" style="--d:${i * 70}ms;pointer-events:none" d="${barH(f.l, y, f.x(d.a) - f.l, bh)}"/><path class="m-bad g-right" style="--d:${i * 70 + 110}ms;pointer-events:none" d="${barH(f.l, y + bh + 2, f.x(d.b) - f.l, bh)}"/>`
        s += `<text class="lab-m" x="${f.x(d.a) + 6}" y="${y + bh - 4}" style="pointer-events:none">${Math.round(d.a)}</text><text class="lab-bad" x="${f.x(d.b) + 6}" y="${y + 2 * bh - 2}" style="pointer-events:none">${Math.round(d.b)}</text>`
        s += `<line class="s-ink" stroke-width="2" x1="${f.x(d.max)}" x2="${f.x(d.max)}" y1="${y - 3}" y2="${y + 2 * bh + 5}" opacity=".7" style="pointer-events:none"/>`
        s += `<text class="${worst ? 'lab-bad' : 'lab'}" x="${W - 4}" y="${y + bh + 4}" text-anchor="end" style="pointer-events:none">${gap >= 0 ? '+' : ''}${Math.round(gap)} min</text>`
      })
      const w = data.find((d) => d.b - d.a === maxGap)
      return {
        svg: svgWrap(W, H, s, 'Average minutes per step, charged and not charged'),
        legend: legend([['sq', 'm-blue', 'Left within 2 hours'], ['sq', 'm-bad', 'Charged'], ['line', 's-ink', 'Target for the step']]),
        // Red only when a step is more than 10 minutes longer on charged visits.
        flag: { bad: maxGap > 10, text: `${maxGap > 10 ? 'Biggest gap' : 'Every step within 10 min of the others · biggest'}: ${w.label}, ${Math.round(maxGap)} min longer on charged visits${topStep ? ` · most money: ${topStep[0]}, ${money(topStep[1])}` : ''}` },
        table: { head: ['Step', 'Left within 2 hours', 'Charged', 'Target'], rows: data.map((d) => [d.label, dur(d.a), dur(d.b), `${d.max} min`]) },
      }
    },
  })
  
  def('custover', {
    tab: 'cs', q: 'Which customers’ pickups are kept waiting past 2 hours?',
    sub: 'For each customer, the share of their pickups that went past the 2 free hours and were charged. Red is above 1 in 4 (to confirm). Long waits are what drivers and customers complain about.',
    spec: { type: 'Horizontal bars on a 0–100% scale, sorted by share', why: 'A share needs a common scale; sorted bars put the worst-served customer on top.', x: 'Share of pickups with <code>detH</code> > 0', y: 'Customer, <code>customer</code>', group: 'Finished pickups only. All sidebar filters apply. Tap a customer for their scorecard. A picked customer is highlighted and the rest greyed.', action: 'Call the red customers’ planners: book their trucks into quiet hours and stage their orders first.' },
    draw(W, big) {
      const rs = cur().filter((r) => r.pickup && r.done)
      const items = CUSTOMERS.map((c) => { const t = rs.filter((r) => r.customer === c), o = t.filter((r) => r.detH > 0), v = t.length ? o.length / t.length : 0, bad = v > CUST_OVER_TARGET, sel = S.customers.has(c); return { label: c, n: t.length, o: o.length, v, cls: bad ? 'm-bad' : 'm-blue', bad, txt: pct(v), right: `${o.length} of ${t.length}`, badRight: bad, cost: sum(o, 'cost'), tip: [c, `${o.length} of ${t.length} pickups past 2 hours (${pct(v)})`, `Charges: ${money(sum(o, 'cost'))}`], act: 'customer:' + c, hint: 'Tap for this customer’s scorecard', dim: isDim('customer', c) } }).filter((d) => d.n).sort((a, b) => b.v - a.v)
      const bad = items.filter((d) => d.bad)
      return {
        svg: barList(W, big, { items, fmt: (v) => Math.round(v * 100) + '%', top: 1, step: 0.25, left: big ? 170 : 130, right: 80, target: { v: CUST_OVER_TARGET, label: '1 in 4' }, aria: 'Share of each customer’s pickups past 2 hours' }),
        legend: legend([['sq', 'm-blue', 'Up to 1 in 4'], ['sq', 'm-bad', 'Over 1 in 4'], ['line', 's-bad dash', 'Limit (to confirm)']]),
        flag: bad.length ? { bad: true, text: `${bad.length} customer${bad.length > 1 ? 's' : ''} over 1 in 4: ${bad.slice(0, 3).map((d) => d.label).join(', ')}` } : { bad: false, text: 'Every customer at 1 in 4 or less' },
        table: { head: ['Customer', 'Pickups', 'Past 2 hours', 'Share', 'Charges'], rows: items.map((d) => [d.label, d.n, d.o, pct(d.v), money(d.cost)]) },
      }
    },
  })
  
  def('rtdeadline', {
    tab: 'rt', live: true, q: 'How many trucks’ free time runs out soon?',
    sub: 'Pickups on site now, counted by how much of their 2 free hours is left. Red are already being charged; gold run out within the hour. Grey arrived more than 15 minutes late, so they are never charged.',
    spec: { type: 'Column chart of time-left groups', why: 'A few columns in order of urgency tell Shipping how many trucks need help now, next, and later.', x: 'Free time left: the 2 hours start at the later of <code>arrived</code> and <code>appt</code>', y: 'Number of pickups on site (<code>done</code> = no)', group: 'No filter applies: this is every truck on site now. Tap a column to list the trucks, most urgent first.', action: 'Give the red and gold trucks the next free dock and the first inspector; call the carrier of any red truck still waiting for its order.' },
    draw(W, big) {
      const rs = ROWS.filter((r) => !r.done && r.pickup && passes(r, { date: false })).map((r) => { const late = r.lateMin != null && r.lateMin > 15; const end = Math.max(r.arrived, r.appt || r.arrived) + FREE * 60000; return { r, late, left: (end - NOW) / 60000 } })
      const G = [['Already charged', 'm-bad', (o) => !o.late && o.left < 0], ['Under 30 min left', 'm-gold', (o) => !o.late && o.left >= 0 && o.left < 30], ['30–60 min left', 'm-gold', (o) => !o.late && o.left >= 30 && o.left < 60], ['1–2 hours left', 'm-blue', (o) => !o.late && o.left >= 60], ['No charge (late)', 'm-ghost', (o) => o.late]]
      const items = G.map(([l, cls, fn], i) => { const t = rs.filter(fn).sort((a, b) => a.left - b.left); const w = l.split(' '); return { label: w.slice(0, 2).join(' '), label2: w.slice(2).join(' '), v: t.length, cls, bad: i === 0 && t.length > 0, txt: String(t.length), tip: [l, `${t.length} pickup${t.length === 1 ? '' : 's'}`, ...t.slice(0, 4).map((o) => `Trailer ${o.r.trailer} · ${o.late ? 'arrived late' : o.left < 0 ? dur(-o.left) + ' over' : dur(o.left) + ' left'}`)], act: t.length ? listAct('dl-' + i, l, 'Pickups on site, most urgent first', t.map((o) => o.r), (r) => SHORT_STAGE(r)) : null } })
      const [past, s30, s60] = items
      return {
        svg: colChart(W, big, { items, fmt: (v) => v, title: 'Pickups on site', minTop: 4, step: 1, top: Math.max(4, ...items.map((d) => d.v)) + 1, tickW: 80, aria: 'Pickups on site by free time left' }),
        legend: legend([['sq', 'm-bad', 'Already charged'], ['sq', 'm-gold', 'Runs out within the hour'], ['sq', 'm-blue', 'Over an hour left'], ['sq', 'm-ghost', 'No charge']]),
        flag: past.v || s30.v || s60.v ? { bad: true, text: (() => { const lateLong = rs.filter((o) => o.late && o.r.onsite > FREE).length; return `${past.v} charged now${lateLong ? ` (${lateLong} more on site over 2 hours arrived late, no charge)` : ''} · ${s30.v + s60.v} more within the hour` })() } : { bad: false, text: 'No free time runs out in the next hour' },
        table: { head: ['Free time left', 'Pickups'], rows: G.map(([l], i) => [l, items[i].v]) },
      }
    },
  })
  
  def('custturn', {
    tab: 'cs', q: 'Where does each customer’s truck time go?',
    sub: 'Average minutes in each step for each customer’s pickups, longest first, in visit order from the left. The dashed line is the 2 free hours; a red name is over it on average.',
    spec: { type: 'Stacked horizontal bars, steps shaded light to dark', why: 'One bar per customer shows both the total visit and which step makes it long.', x: 'Average minutes: <code>orderWait</code>, <code>dockWait</code>, <code>preload</code>, <code>load</code>, <code>inspect</code>, <code>paperwork</code>', y: 'Customer, <code>customer</code>', group: 'Finished pickups only. All sidebar filters apply. Tap a bar for that customer’s scorecard. A picked customer is highlighted and the rest greyed.', action: 'A long first segment means that customer’s orders aren’t ready: stage them the day before. A long dock wait means book them into quieter hours.' },
    draw(W, big) {
      const rs = cur().filter((r) => r.pickup && r.done)
      const items = CUSTOMERS.map((c) => { const t = rs.filter((r) => r.customer === c); const segs = STEPS.map((st, j) => ({ v: avg(t.map((r) => r[st.key])) || 0, cls: 'm-blue', style: `fill-opacity:${RAMP[j]}` })); const tot = sum(segs, 'v'); return { label: c, n: t.length, segs, bad: tot > FREE, txt: dur(tot), right: `${t.length} pickups`, tip: [c, `${t.length} pickups`, ...STEPS.map((st, j) => `${st.label}: ${dur(segs[j].v)}`), `<b>Total ${dur(tot)}</b>`], act: 'customer:' + c, hint: 'Tap for this customer’s scorecard', dim: isDim('customer', c) } }).filter((d) => d.n).sort((a, b) => segTot(b) - segTot(a))
      const bad = items.filter((d) => d.bad)
      return {
        svg: barList(W, big, { items, fmt: hrs, left: big ? 170 : 130, right: 90, top: Math.ceil(Math.max(150, ...items.map(segTot)) / 60) * 60, step: 60, target: { v: FREE, label: '2 hours' }, aria: 'Average minutes per step by customer' }),
        legend: rampLg(STEPS.map((s) => s.label), RAMP),
        flag: bad.length ? { bad: true, text: `${bad.length} customer${bad.length > 1 ? 's' : ''} average over 2 hours: ${bad.slice(0, 3).map((d) => d.label).join(', ')}` } : { bad: false, text: 'Every customer averages under 2 hours' },
        table: { head: ['Customer', ...STEPS.map((s) => s.label), 'Total'], rows: items.map((d) => [d.label, ...d.segs.map((g) => dur(g.v)), dur(segTot(d))]) },
      }
    },
  })
  
  // ---------- compare a carrier or customer with the rest ----------
  const pkDone = (rs) => rs.filter((r) => r.pickup && r.done)
  const shareOf = (a, fn) => (a.length ? a.filter(fn).length / a.length : null)
  const PTS = (d) => { const p = Math.round(Math.abs(d) * 100); return `${p} point${p === 1 ? '' : 's'}` }
  const MINS = (d) => `${Math.round(Math.abs(d))} min`
  const USD = (d) => money(Math.abs(d))
  const METRICS = {
    turn: { label: 'Average time on site, pickups', f: (rs) => avg(pkDone(rs).map((r) => r.turn)), fmt: dur, diff: MINS, eps: 1 },
    over: { label: 'Pickups charged', f: (rs) => shareOf(pkDone(rs), (r) => r.detH > 0), fmt: pct, diff: PTS, eps: 0.01, more: 'higher', less: 'lower' },
    per: { label: 'Waiting charges per pickup', f: (rs) => { const p = rs.filter((r) => r.pickup); return p.length ? sum(p, 'cost') / p.length : null }, fmt: money, diff: USD, eps: 0.5 },
    ours: { label: 'Share of our charges with no reason yet', f: (rs) => { const ch = rs.filter((r) => r.cost > 0), t = sum(ch, 'cost'); return t ? sum(ch.filter((r) => sideOf(r.rs) === 'none'), 'cost') / t : null }, fmt: pct, diff: PTS, eps: 0.01, more: 'higher', less: 'lower' },
    avgch: { label: 'Average charge per charged pickup', f: (rs) => avg(rs.filter((r) => r.cost > 0).map((r) => r.cost)), fmt: money, diff: USD, eps: 0.5 },
    dockw: { label: 'Average wait for a dock, pickups', f: (rs) => avg(pkDone(rs).map((r) => r.dockWait)), fmt: dur, diff: MINS, eps: 1 },
    order: { label: 'Average wait for the order', f: (rs) => avg(rs.map((r) => r.orderWait)), fmt: dur, diff: MINS, eps: 1 },
    ontime: { label: 'Pickups that arrived on time', f: (rs) => shareOf(pkDone(rs).filter((r) => r.arrival !== 'No appointment'), (r) => r.arrival === 'On time'), fmt: pct, diff: PTS, eps: 0.01, up: true, more: 'higher', less: 'lower' },
    fp: { label: 'Loads that passed inspection first time', f: (rs) => shareOf(rs.filter((r) => r.firstPass != null), (r) => r.firstPass === true), fmt: pct, diff: PTS, eps: 0.01, up: true, more: 'higher', less: 'lower' },
  }
  // The number each chart's compare line uses.
  const CMP = { dumbbell: 'dockw', hist: 'over', scatter: 'per', yardday: 'turn', yardlate: 'ontime', yardfp: 'fp', trend: 'per', pareto: 'ours', carriers: 'per', costhour: 'per', costsize: 'avgch', topvisits: 'avgch', custover: 'over', custcost: 'per', custorder: 'order', custturn: 'turn', custontime: 'ontime' }
  function cmpDelta(Mx, a, b, allTxt) {
    if (a == null || b == null) return { cls: 'flat', txt: 'Not enough trucks to compare' }
    const d = a - b
    if (Math.abs(d) < Mx.eps) return { cls: 'flat', txt: `Same as ${allTxt}` }
    const worse = Mx.up ? d < 0 : d > 0
    return { cls: Mx.neutral ? 'flat' : worse ? 'bad' : 'good', txt: `${d > 0 ? '▲' : '▼'} ${Mx.diff(d)} ${d > 0 ? Mx.more || 'more' : Mx.less || 'less'} than ${allTxt}` }
  }
  function cmpHtml(c) {
    const fo = pickFocus()
    if (!fo || !CMP[c.id]) return ''
    const Mx = METRICS[CMP[c.id]], base = cur({ skip: fo.k })
    const a = Mx.f(base.filter(fo.test)), b = Mx.f(base), D = cmpDelta(Mx, a, b, fo.all)
    const mx = Math.max(a || 0, b || 0) || 1, w = (v) => (v == null ? 0 : Math.max(2, (v / mx) * 100))
    return `<div class="cmp" role="group" aria-label="${fo.label} against ${fo.all}"><p class="cmp-h">${Mx.label}</p>
      <div class="cmp-r"><span class="cmp-n sel" title="${fo.label}">${fo.one ? fo.label : fo.label.replace(/^the /, '')}</span><span class="cmp-b"><i class="sel" style="width:${w(a)}%"></i></span><b>${a == null ? '—' : Mx.fmt(a)}</b></div>
      <div class="cmp-r"><span class="cmp-n">${fo.all[0].toUpperCase() + fo.all.slice(1)}</span><span class="cmp-b"><i style="width:${w(b)}%"></i></span><b>${b == null ? '—' : Mx.fmt(b)}</b></div>
      <p class="cmp-d ${D.cls}">${D.txt}</p></div>`
  }
  // Questions that follow a single picked carrier or customer.
  const QF = {
    trend: (fo) => `Are ${fo.poss} waiting charges going down, day by day?`,
    pareto: (fo) => `What causes our waiting charges with ${fo.label}?`,
    carriers: (fo) => `Which carriers do our delays cost us the most with, and where does ${fo.label} rank?`,
    costhour: (fo) => `Which arrival hours run up ${fo.poss} charges?`,
    costsize: (fo) => `Is ${fo.poss} bill made of a few very long visits, or many small overruns?`,
    topvisits: (fo) => `Which of ${fo.poss} visits cost us the most?`,
    dumbbell: (fo) => `Which steps are longer on the visits we pay for, and is ${fo.label} any different?`,
    hist: (fo) => `How many pickups stay close to, or past, the 2-hour line, and how often is it ${fo.label}?`,
    scatter: (fo) => `At what arrival hour do pickups end up past 2 hours, and how often for ${fo.label}?`,
    yardday: (fo) => `Is time on site creeping up, and is ${fo.label} slower than the rest?`,
    yardlate: (fo) => `Who gets charged more: trucks that come early, on time or late? And how often is ${fo.label} on time?`,
    yardfp: (fo) => `Do loads that fail inspection end up charged, and how often do ${fo.poss} loads fail?`,
    custover: (fo) => `Are ${fo.poss} pickups kept waiting past 2 hours more than other customers’?`,
    custcost: (fo) => `How much do ${fo.poss} pickups cost us, against other customers?`,
    custorder: (fo) => `Is ${fo.poss} order ready when their truck arrives?`,
    custturn: (fo) => `Where does ${fo.poss} truck time go, against other customers?`,
    custontime: (fo) => `Do ${fo.poss} trucks arrive when they are booked?`,
  }
  function qOf(c) {
    const qd = c.qd && c.qd(); if (qd) return qd
    const fo = pickFocus()
    return fo && fo.one && QF[c.id] ? QF[c.id](fo) : c.q
  }
  // The page's other filters, for the small line above each question.
  function filterTag() {
    const sc = scopeOf(), parts = []
    sc.f.forEach((k) => {
      if (k === 'date' || k === 'carrier') return
      const vals = [...FDEF[k].set]
      if (vals.length) parts.push(vals.length > 2 ? `${vals.length} ${FDEF[k].plural}` : vals.map((v) => showVal(k, v)).join(' or '))
    })
    return parts.join(' · ')
  }
  
  // ---------- scorecards ----------
  function scorecard(kind, name) {
    const isC = kind === 'carrier', key = isC ? 'cg' : 'customer', allTxt = isC ? 'all carriers' : 'all customers'
    const inR = ROWS.filter((r) => r.day >= S.from && r.day <= S.to), mine = inR.filter((r) => r[key] === name)
    const tag = isC ? 'Carrier scorecard' : 'Customer scorecard'
    if (!mine.length) return openDrawer(tag, name, `<p class="sub">No trucks for ${esc(name)} in ${rangeText()}. Pick a wider date range.</p>`)
    const pk = mine.filter((r) => r.pickup), ch = mine.filter((r) => r.cost > 0), total = sum(ch, 'cost')
    const tile = (mk) => { const Mx = METRICS[mk], a = Mx.f(mine), b = Mx.f(inR), D = cmpDelta(Mx, a, b, allTxt); return `<div class="sc-t"><span>${Mx.label}</span><b>${a == null ? '—' : Mx.fmt(a)}</b><small class="${D.cls}">${D.txt}</small><small>${allTxt[0].toUpperCase() + allTxt.slice(1)}: ${b == null ? '—' : Mx.fmt(b)}</small></div>` }
    // whose side
    const parts = [['us', 'm-blue', 'Our side'], ['none', 'm-none', 'No reason given']].map(([k, cls, l]) => { const t = ch.filter((r) => sideOf(r.rs) === k); return { k, cls, l, t, v: sum(t, 'cost') } })
    const W = 400; let x = 0
    const bar = total ? `<svg viewBox="0 0 ${W} 24" width="100%" role="img" aria-label="Our waiting charges: our side and no reason given">${parts.filter((p) => p.v > 0).map((p) => { const w = (p.v / total) * W, s = `<rect class="${p.cls}" x="${x}" y="0" width="${Math.max(1, w - 2)}" height="24" rx="4" ${tipAttr(p.l, [money(p.v), `${p.t.length} truck${p.t.length === 1 ? '' : 's'}`])}/>`; x += w; return s }).join('')}</svg><div class="sc-split">${parts.map((p) => `<span class="lg">${LG.sq(p.cls)}${p.l}: <b>${money(p.v)}</b></span>`).join('')}</div>` : '<p class="sub">No waiting charges in these days.</p>'
    // reasons
    const by = {}; ch.forEach((r) => Object.entries(r.parts).forEach(([k, v]) => { const b = (by[k] = by[k] || { t: [], v: 0 }); b.t.push(r); b.v += v }))
    const reasons = Object.entries(by).map(([k, b]) => ({ k, t: b.t, v: b.v })).sort((a, b) => b.v - a.v).slice(0, 4)
    const rows = reasons.map((d) => { const R = REASONS[d.k] || REASONS.none; return `<div class="sc-row"><span>${esc(R.label)} <small class="sub">· ${d.t.length}</small></span><span class="pill ${R.side}">${SIDE_LABEL[R.side]}</span><b>${money(d.v)}</b></div>` }).join('')
    // weeks: per-pickup charge, this one against everyone
    const groups = digitalWeeks().map((w) => { const all = ROWS.filter((r) => r.day >= w.from && r.day <= w.to && r.pickup), me = all.filter((r) => r[key] === name); const a = me.length ? sum(me, 'cost') / me.length : 0, b = all.length ? sum(all, 'cost') / all.length : 0; return { label: w.label, bars: [{ v: a, cls: 'm-blue', txt: me.length ? money(a) : '—', tip: [`Week of ${w.label}`, `${name}: ${money(a)} a pickup (${me.length} pickups)`, `${allTxt[0].toUpperCase() + allTxt.slice(1)}: ${money(b)}`] }, { v: b, cls: 'm-ghost', txt: money(b), tip: [`Week of ${w.label}`, `${allTxt[0].toUpperCase() + allTxt.slice(1)}: ${money(b)} a pickup`] }] } })
    const weeks = groups.length ? groupCols(W, false, { H: 210, groups, fmt: (v) => '$' + Math.round(v), title: 'Charges per pickup', minTop: 20, aria: 'Charges per pickup by week' }) + `<div class="sc-split">${legend([['sq', 'm-blue', esc(name)], ['sq', 'm-ghost', allTxt[0].toUpperCase() + allTxt.slice(1)]])}</div>` : ''
    // partners
    const pk2 = {}; pk.forEach((r) => { const p = isC ? r.customer : r.cg; pk2[p] = pk2[p] || { n: 0, v: 0 }; pk2[p].n++; pk2[p].v += r.cost })
    const partners = Object.entries(pk2).sort((a, b) => b[1].n - a[1].n).slice(0, 4).map(([p, d]) => `<div class="sc-row"><span><button class="linkbtn" data-act="${isC ? 'customer' : 'carrier'}:${esc(p)}">${esc(p)}</button></span><span class="sub" style="margin:0">${d.n} pickup${d.n === 1 ? '' : 's'}</span><b>${money(d.v)}</b></div>`).join('')
    // carrier's side lines to dispute
    const dl = mine.filter((r) => r.disp > 0), disp = { t: dl, v: sum(dl, 'disp') }
    const disputeTxt = isC ? (disp.t.length ? `<p class="sub"><b>To dispute, not counted above:</b> ${disp.t.length} charge line${disp.t.length === 1 ? '' : 's'} on the carrier’s side, ${money(disp.v)}. Send them back with the gate and dock times.</p>` : '<p class="sub">No charges on the carrier’s side in these days, so nothing to dispute.</p>') : ''
    const listCh = listAct('sc-' + kind, `${possOf(name)} charged pickups`, 'Most expensive first', ch.slice().sort((a, b) => b.cost - a.cost), (r) => (REASONS[r.rs] || REASONS.none).label)
    const listDisp = isC && disp.t.length ? listAct('sc-disp', `Dispute: ${name}`, 'Charge lines on the carrier’s side', disp.t.slice().sort((a, b) => b.disp - a.disp), (r) => (REASONS[r.crs] || REASONS.none).label) : ''
    const nm = esc(name), av = (s) => esc(s)
    const acts = isC
      ? `<button class="btnp" data-act="${av('pick:cost:carrier:' + name)}">Show only ${nm} on What it costs</button><button class="btn2" data-act="${av('pick:why:carrier:' + name)}">Show only ${nm} on Why it happens</button><button class="btn2" data-act="${av('pick:where:carrier:' + name)}">Compare ${nm} on Where trucks wait</button>${listDisp ? `<button class="btn2" data-act="${listDisp}">List the lines to dispute</button>` : ''}<button class="btn2" data-act="${listCh}">List the charged pickups</button>`
      : `<button class="btnp" data-act="${av('pick:cc:customer:' + name)}">Highlight ${nm} on Carriers & customers</button><button class="btn2" data-act="${listCh}">List the charged pickups</button>`
    openDrawer(tag, name, `<p class="sc-lede">${rangeText()} · ${pk.length} pickup${pk.length === 1 ? '' : 's'} · <b class="${total ? 't-bad' : ''}">${money(total)}</b> in waiting charges on our side. The tiles below compare ${isC ? 'this carrier' : 'this customer'} with ${allTxt}.</p>
      <div class="sc-tiles">${(isC ? ['per', 'over', 'ontime', 'turn'] : ['per', 'over', 'order', 'ontime']).map(tile).join('')}</div>
      <h3>Our side, or no reason yet</h3>${bar}${disputeTxt}
      ${rows ? `<h3>Top reasons</h3>${rows}` : ''}
      ${weeks ? `<h3>Week by week</h3>${weeks}` : ''}
      ${partners ? `<h3>${isC ? 'Customers they haul for' : 'Carriers that haul for them'}</h3>${partners}` : ''}
      <div class="sc-acts">${acts}</div>`)
  }
  // ---------- next step for each chart ----------
  // Who does what, and when to look again. Shown under a red flag and in "About this chart".
  // Owners are suggestions to confirm with the plant.
  const NEXT = {
    trend: ['Shipping manager', 'Open the red days, give the top cause an owner, and check this chart again next Monday.'],
    topvisits: ['Finance and carrier manager', 'Go through these visits with Shipping on Friday; dispute any that were on the carrier’s side.'],
    clock: ['Shipping and Dock', 'Move the red and gold trucks to the front now: assign a dock or release them.'],
    rtdeadline: ['Shipping and Dock', 'Give these trucks the next free dock and the first inspector within the hour.'],
    stages: ['Shipping and Dock', 'Clear the step holding the most trucks now: free a dock, or call the release.'],
    rtdocks: ['Shipping', 'Assign the free dock to the waiting truck now.'],
    rttoday: ['Shipping and Dock', 'Push releases and hold a dock for trucks near 2 hours before the afternoon rush.'],
    hist: ['Shipping and Dock', 'Take 15 minutes off release and dock wait this month; most of these charges are small overruns.'],
    heat: ['Shipping (bookings)', 'Move one or two bookings out of each red slot next week, or add a loader for those hours.'],
    docks: ['Dock crew', 'Check the crew and equipment on the red dock this week; send the next pickups to the fastest dock.'],
    docksteps: ['Dock crew', 'Fix the step that runs long at that dock: product to the dock earlier, a loader, or QA booked sooner.'],
    dockcharge: ['Dock crew', 'Review the red dock’s crew and customers this week; move urgent pickups to the cheapest dock.'],
    dockbusy: ['Shipping', 'Assign a dock as soon as one is free in those hours. This is a Shipping step, not a capacity gap.'],
    pareto: ['Shipping manager', 'Give the top reason to its owner with a target this week, and check this chart again next Monday.'],
    carriers: ['Shipping (bookings)', 'Give the top carrier earlier bookings or a held dock for the next 4 weeks.'],
    costhour: ['Shipping (bookings)', 'Move bookings out of the top hours next week, or put an extra loader on them.'],
    costsize: ['Shipping and Dock', 'Take 15–30 minutes off release or dock wait; small cuts clear most of the bill.'],
    costwhere: ['Shipping', 'Send help to the slowest day and hour first; check this chart again in two weeks.'],
    costweeks: ['Finance and carrier manager', 'Raise any carrier whose bill is rising at its next account review.'],
    costdisp: ['Finance and carrier manager', 'Send the top carrier its lines with timestamps this week; ask for credit on the next invoice.'],
    nxdispute: ['Finance and carrier manager', 'Send the top carrier its lines with timestamps this week; ask for credit on the next invoice.'],
    yardday: ['Shipping', 'Open the red days, find the step that grew, and send it to its owner by Friday.'],
    yardlate: ['Shipping and Dock', 'If on-time trucks are charged most, the delay is ours: fix dock wait first. If early trucks are, offer earlier slots.'],
    yardlatecost: ['Finance and carrier manager', 'Raise the top carrier’s late arrivals at its next account review, with the visits listed.'],
    yardfp: ['QA', 'Walk the checklist with the crew before inspection, and fix the most common fail item this week.'],
    dropsit: ['Shipping', 'Ask the top carriers for a pickup window; keep yard spots for trailers picked up the same day.'],
    droplive: ['Finance and carrier manager', 'Offer the top carrier a 4-week drop trailer trial.'],
    scatter: ['Shipping (bookings)', 'Move two bookings a day out of the worst hour into a quiet morning hour; tell carriers a week ahead.'],
    dumbbell: ['Shipping', 'Put the owner of the step with the biggest gap on it this week, with a target in minutes.'],
    weeks: ['Shipping manager', 'Set the dates to the red week, find the reason and step that grew, and give it to its owner with a target.'],
    digreason: ['Shipping', 'Pick a reason for every truck past 90 minutes, every shift. Without it, Finance can’t dispute.'],
    custover: ['Shipping and Production', 'Call the red customers’ planners this week: stage their orders first and book their trucks into quiet hours.'],
    custorder: ['Production', 'Stage these customers’ orders before the booked time; ask Production to run their product first.'],
    custcost: ['Shipping and Production', 'For the top customer, stage orders before the booked time and book trucks into quiet hours.'],
    custturn: ['Production', 'A long first part means orders aren’t ready: stage them the day before. A long dock wait means book quieter hours.'],
    custontime: ['Shipping (bookings)', 'Agree new booked times with the carriers of customers who are often late; offer early ones earlier slots.'],
    nxsave: ['Shipping manager', 'Give the top action an owner and a date this week; check this chart again next week.'],
    nxowner: ['Shipping manager', 'Take the top team’s number to its lead with a target for next month.'],
    nxbook: ['Shipping (bookings)', 'Move one or two bookings out of each red slot into the nearest quiet hour; tell carriers a week ahead.'],
    fixship: ['Shipping', 'Work on the top bar this week: stage orders before the booked time, assign a dock as soon as one is free, and print the bill of lading when inspection passes.'],
    fixother: ['Shipping manager', 'Take the top team’s amount and its trucks to that team’s lead at the weekly review, with a time limit for its step.'],
    nxcurve: ['Shipping manager', 'Pick the saving the team can hit (often 15–30 minutes) and set it as the step’s target.'],
  }
  Object.entries(NEXT).forEach(([id, [owner, act]]) => { if (CHARTS[id]) CHARTS[id].spec = { ...CHARTS[id].spec, action: `${act} Owner: ${owner}.` } })
  // A red chart links to its ranked action in What to do next, when there is one.
  const ACT_FOR = { pareto: 'fixship', fixship: 'fixship', fixother: 'fixother', nxowner: 'fixother', costdisp: 'nxdispute', nxdispute: 'nxdispute', heat: 'nxbook', costhour: 'nxbook', nxbook: 'nxbook', digreason: 'digreason', rtdeadline: 'rtdeadline', clock: 'rtdeadline' }
  function nextStepHtml(id, o) {
    const f = o && o.flag
    if (!f) return ''
    if (!f.bad) return f.info ? '' : `<p class="noact">No action needed in these days.</p>`
    const n = NEXT[id]
    if (!n) return ''
    const key = ACT_FOR[id], hasAct = key && buildActs().acts.some((a) => a.goto === key)
    return `<div class="nextstep"><span class="ns-tag">Do next</span><p>${esc(n[1])}</p><div class="ns-row"><span class="pill">${/^Shipping/.test(n[0]) ? 'Owner' : 'Escalate to'}: ${esc(n[0])}</span>${hasAct ? `<button class="ghostbtn" data-goact="${key}">See it in Actions & report →</button>` : ''}</div></div>`
  }

  // ---------- tabs ----------
  // Six pages, from the shipping manager's point of view. Each page shows Shipping's charts first; the rest
  // sit folded under "More charts" on the page they fit.
  const TABS = [
    { id: 'yardmap', name: 'Yard map', intro: 'Every truck and trailer on site in 3D. Pause it, or replay any of the last 30 days. Tap a truck for its card.', icon: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>' },
    { id: 'today', name: 'Today', intro: 'What needs Shipping’s attention right now, and how did yesterday go?', icon: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>' },
    { id: 'where', name: 'Where trucks wait', intro: 'Which step of the visit uses up the 2 free hours, and when do we run out of docks?', icon: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>' },
    { id: 'cost', name: 'What it costs', intro: 'How much are we paying in waiting charges, and is it going down?', icon: '<line x1="12" x2="12" y1="2" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>' },
    { id: 'why', name: 'Why it happens', intro: 'Which delays can Shipping fix, which need another team, and which are on the carrier’s side?', icon: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>' },
    { id: 'cc', name: 'Carriers & customers', intro: 'Which carriers and customers are kept waiting, and which cost us the most?', icon: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>' },
    { id: 'next', name: 'Actions & report', intro: 'Shipping’s own actions first, then what to escalate to other teams. Pick a month in Filters and print this page for the monthly report.', icon: '<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>' },
  ]
  const ico = (paths, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`
  const I = {
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    expand: '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/>',
    table: '<path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    warn: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    ok: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3" fill="currentColor"/>',
    pause: '<rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor"/><rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor"/>',
    next: '<polygon points="5 4 15 12 5 20 5 4" fill="currentColor"/><line x1="19" x2="19" y1="5" y2="19"/>',
    back: '<polygon points="19 20 9 12 19 4 19 20" fill="currentColor"/><line x1="5" x2="5" y1="19" y2="5"/>',
  }
  // main: Shipping's charts, shown first. more: every other chart, folded under "More charts". Nothing is dropped.
  const PAGES = {
    today: { main: ['huddle', 'rttoday', 'clock', 'stages'], more: ['rtdeadline', 'rtdocks'] },
    yardmap: { main: [], more: [] },
    where: { main: ['dumbbell', 'heat', 'dockbusy', 'costwhere'], more: ['hist', 'scatter', 'yardday', 'yardfp', 'docks', 'docksteps', 'dockcharge'] },
    cost: { main: ['trend', 'weeks', 'costsize', 'topvisits'], more: ['costweeks', 'costhour'] },
    why: { main: ['fixship', 'fixother', 'costdisp', 'digreason'], more: ['pareto', 'nxowner'] },
    cc: { main: ['custover', 'carriers', 'yardlate', 'droplive'], more: ['custcost', 'custorder', 'custturn', 'custontime', 'yardlatecost', 'dropsit'] },
    next: { main: [], more: ['nxsave', 'nxdispute', 'nxbook', 'nxcurve'] },
  }
  // Each chart's home page follows the page it now sits on.
  Object.entries(PAGES).forEach(([tab, p]) => [...p.main, ...p.more].forEach((id) => { if (CHARTS[id]) CHARTS[id].tab = tab }))
  const mainFor = (tab) => (PAGES[tab] ? PAGES[tab].main : [])
  const moreFor = (tab) => (PAGES[tab] ? PAGES[tab].more : [])
  const idsFor = (tab) => [...mainFor(tab), ...moreFor(tab)]
  const MORE_OPEN = new Set()
  // The red count beside a page is for its main charts; the "More charts" fold has its own count.
  let TAB_FLAGS = {}, MORE_FLAGS = {}
  function computeFlags() {
    TAB_FLAGS = {}; MORE_FLAGS = {}
    TABS.forEach((t) => {
      CTXO = t.id
      const bad = (ids) => ids.filter((id) => { try { const o = CHARTS[id].draw(520, false); return o.flag && o.flag.bad } catch (e) { console.error(id, e); return false } }).length
      if (t.id !== 'next') TAB_FLAGS[t.id] = bad(mainFor(t.id))
      MORE_FLAGS[t.id] = bad(moreFor(t.id))
    })
    CTXO = null
  }
  function renderTabs() {
    document.getElementById('tabs').innerHTML = TABS.map((t) => { const b = TAB_FLAGS[t.id] || 0; return `<button class="tab" role="tab" id="tab-${t.id}" aria-selected="${S.tab === t.id}" aria-controls="panel" tabindex="${S.tab === t.id ? 0 : -1}" data-tab="${t.id}">${ico(t.icon, 18)}<span>${t.name}</span>${b ? `<span class="cnt" title="${b} chart${b > 1 ? 's' : ''} on this page flag a problem" aria-label="${b} chart${b > 1 ? 's' : ''} flag a problem">${b}</span>` : '<span></span>'}</button>`}).join('')
  }
  function renderHealth() {
    const rs = cur(), ch = rs.filter((r) => r.cost > 0), noR = ch.filter((r) => !r.reason || r.reason === 'none').length
    const gaps = rs.filter((r) => r.pickup && r.done && STEPS.some((s) => r[s.key] == null)).length
    const noDock = rs.filter((r) => r.pickup && r.done && !r.dock).length
    const okI = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>'
    const warnI = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>'
    const row = (ok, txt) => `<div class="chk ${ok ? 'ok' : 'warn'}">${ok ? okI : warnI}<span>${txt}</span></div>`
    document.getElementById('health').innerHTML = `<h5>Data checks</h5>
      ${row(true, `${rs.length} truck visits in these days`)}
      ${row(!noR, noR ? `${noR} charge${noR > 1 ? 's have' : ' has'} no reason` : 'Every charge has a reason')}
      ${row(!gaps && !noDock, gaps || noDock ? `${gaps + noDock} pickup${gaps + noDock > 1 ? 's miss' : ' misses'} a step time or dock` : 'Every pickup has all its times')}
      <h5 style="margin-top:12px">As of</h5><div class="asofd">${new Date(NOW).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div><small>Live at ${clock(NOW)}${opts.sampleCount ? ' · includes ' + opts.sampleCount + ' sample visits' : ''}</small>${opts.sampleCount && opts.onRemoveSample ? '<br><button class="samp" data-remove-sample>Remove sample data</button>' : ''}`
  }
  
  // Review labels (for the owner to see what changed; remove before release).
  const BADGE = {}
  const nb = () => ''
  const NEWF = {}
  function cardHtml(c, i, onCmd) {
    const s = c.spec, home = TABS.find((t) => t.id === c.tab)
    return `<article class="card ${c.wide || c.kind === 'table' ? 's12' : 's6'}" id="card-${c.id}" style="--cd:${i * 60}ms" aria-labelledby="q-${c.id}">
      <header class="card-h"><span class="hico">${ico(home.icon, 16)}</span><div class="ch-t">${nb(BADGE[c.id])}<span class="qtag">${c.live ? '● Live · ' : ''}${onCmd ? 'From ' + home.name : 'Question ' + (i + 1)}${!onCmd && filterTag() ? ' · ' + esc(filterTag()) : ''}</span><h3 id="q-${c.id}">${qOf(c)}</h3></div>
        <div class="tools">
          <button class="ibtn" data-about="${c.id}" aria-pressed="false" aria-label="About this chart" title="About this chart">${ico(I.info)}</button>
          ${c.kind === 'table' ? '' : `<button class="ibtn" data-tableview="${c.id}" aria-pressed="false" aria-label="Show as table" title="Show as table">${ico(I.table)}</button>`}
          <button class="ibtn" data-expand="${c.id}" aria-label="Expand chart" title="Expand">${ico(I.expand)}</button>
        </div></header>
      <p class="sub card-sub">${(c.sd && c.sd()) || c.sub}</p>
      ${cmpHtml(c)}
      <dl class="about" id="about-${c.id}" hidden>
        <dt>Chart type</dt><dd>${s.type}</dd><dt>Why this chart</dt><dd>${s.why}</dd>
        <dt>Across (x)</dt><dd>${s.x}</dd><dt>Up (y)</dt><dd>${s.y}</dd>
        <dt>Grouping and filters</dt><dd>${s.group}</dd><dt>If it looks bad</dt><dd>${s.action}</dd>
      </dl>
      <div class="viz" id="viz-${c.id}"></div>
      <div class="tablewrap" id="tbl-${c.id}" hidden></div>
      <footer class="card-f"><div class="legend" id="lg-${c.id}"></div><div class="flag" id="fl-${c.id}"></div>${onCmd ? `<button class="ghostbtn" data-tab="${c.tab}">Open ${home.name} →</button>` : ''}<div class="nextwrap" id="nx-${c.id}"></div></footer>
    </article>`
  }
  // A flag is a problem (red), fine (green), or info (neutral: a to-do list, not a test).
  const flagCls = (f) => (!f ? '' : f.bad ? 'bad' : f.info ? 'info' : 'ok')
  const flagIco = (f) => (f.bad ? I.warn : f.info ? I.info : I.ok)
  const OUT = {}
  function drawCard(id) {
    const c = CHARTS[id], el = document.getElementById('viz-' + id)
    if (!el) return
    const W = Math.max(300, Math.round(el.clientWidth - 28))
    const o = c.draw(W, false); OUT[id] = o
    el.innerHTML = o.html || o.svg || ''
    document.getElementById('lg-' + id).innerHTML = o.legend || ''
    const fl = document.getElementById('fl-' + id)
    fl.className = 'flag ' + flagCls(o.flag)
    fl.innerHTML = o.flag ? ico(flagIco(o.flag), 15) + esc(o.flag.text) : ''
    const nx = document.getElementById('nx-' + id)
    if (nx) nx.innerHTML = nextStepHtml(id, o)
    const tw = document.getElementById('tbl-' + id)
    if (tw && o.table) tw.innerHTML = tableHtml(o.table)
  }
  const tableHtml = (t) => `<table><thead><tr>${t.head.map((h, i) => `<th class="${i ? 'num' : ''}">${h}</th>`).join('')}</tr></thead><tbody>${t.rows.map((r) => `<tr>${r.map((v, i) => `<td class="${i ? 'num' : ''}">${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
  
  function renderPanel() {
    const t = TABS.find((x) => x.id === S.tab)
    const panel = document.getElementById('panel')
    panel.setAttribute('aria-labelledby', 'tab-' + t.id)
    // Yard map: the page draws the 3D yard (YardPlayer, in React) into #woYard through opts.onYard. A refresh
    // leaves it alone, so the 3D view and its replay keep going.
    if (t.id !== 'yardmap') opts.onYard?.(null)
    else if (document.getElementById('woYard')) return
    const main = mainFor(t.id), more = moreFor(t.id), open = MORE_OPEN.has(t.id)
    document.getElementById('crumb').textContent = `${t.name}  /  ${t.id === 'today' ? 'Live at ' + clock(NOW) : t.id === 'yardmap' ? 'Live, or a day you replay' : rangeText()}`
    let html = `<div class="intro"><h2>${t.name}</h2><p>${t.intro}${t.id === 'today' ? ` Live: trucks on site at ${clock(NOW)}. The date filter doesn’t apply to this page.` : t.id === 'yardmap' ? '' : ` Showing ${rangeText()}.`}</p></div>`
    html += t.id === 'yardmap' ? '<div id="woYard" class="yardmount"></div>' : t.id === 'next' ? nextHtml() : `<div class="grid">${main.map((id, i) => cardHtml(CHARTS[id], i)).join('')}</div>`
    if (more.length) {
      const nb2 = MORE_FLAGS[t.id] || 0
      html += `<details class="more" id="more-${t.id}"${open ? ' open' : ''}><summary><span class="more-t">More charts</span><span class="more-s">${more.length} more for other teams and deeper digging${nb2 ? ` · <b class="t-bad">${nb2} flag${nb2 > 1 ? '' : 's'} a problem</b>` : ''}</span></summary><div class="grid">${more.map((id, i) => cardHtml(CHARTS[id], main.length + i)).join('')}</div></details>`
    }
    panel.innerHTML = html
    main.forEach(drawCard)
    if (open) more.forEach(drawCard)
    if (t.id === 'next') bindSim()
    if (t.id === 'yardmap') opts.onYard?.(document.getElementById('woYard'))
    const det = document.getElementById('more-' + t.id)
    if (det) det.addEventListener('toggle', () => { if (det.open) { MORE_OPEN.add(t.id); more.forEach(drawCard) } else MORE_OPEN.delete(t.id) })
  }
  
  // ---------- what to do next ----------
  function nextHtml() {
    const nDays = dayCount(S.from, S.to)
    const { acts, total } = buildActs()
    // The page whose chart raised the action.
    const SOURCE = { nxbook: 'heat', nxdispute: 'costdisp' }
    const fromOf = (id) => { const c = CHARTS[SOURCE[id] || id], t = c && TABS.find((x) => x.id === c.tab); return t ? t.name : '' }
    const card = (a, i) => `<div class="act" data-for="${a.goto}" style="--cd:${i * 80}ms"><div class="rank ${a.now ? '' : a.team === 'esc' ? 'esc' : 'ok'}">${a.now ? '!' : i + 1}</div><div><h4>${esc(a.title)}</h4><p>${esc(a.why)}</p><div class="meta"><span class="pill">${a.team === 'esc' ? 'Escalate to' : 'Owner'}: ${esc(a.owner)}</span>${fromOf(a.goto) ? `<span class="pill from">Raised by: ${esc(fromOf(a.goto))}</span>` : ''}</div></div><div class="stake"><b class="${a.now ? 't-bad' : ''}">${money(a.v)}</b><small>${a.now ? 'charged so far' : 'at stake in these days'}</small><br><button class="btnp" data-goto="${a.goto}">Show the chart</button></div></div>`
    const ship = acts.filter((a) => a.team !== 'esc'), esc2 = acts.filter((a) => a.team === 'esc')
    const shipN = ship.filter((a) => !a.now)
    const shipCards = [...ship.filter((a) => a.now).map((a) => card(a, 0)), ...shipN.map((a, i) => card(a, i))].join('')
    return `<div class="grid">
      <article class="card s6" id="card-acts"><header class="card-h"><div><span class="qtag">Shipping’s own · ranked by money at stake</span><h3>Shipping does these first</h3><p class="sub">Worked out from ${rangeText()} and the filters you picked. ${money(total)} in waiting charges over ${nDays} days.</p></div></header><div style="padding:8px 18px 18px" class="acts">${shipCards || '<p class="sub">Nothing for Shipping in these days. Pick a wider date range.</p>'}</div></article>
      <article class="card s6" id="card-esc"><header class="card-h"><div><span class="qtag">Other teams · ranked by money at stake</span><h3>To escalate</h3><p class="sub">Steps Shipping doesn’t run. Bring each to its team with the amount and the trucks behind it.</p></div></header><div style="padding:8px 18px 18px" class="acts">${esc2.map(card).join('') || '<p class="sub">Nothing to escalate in these days.</p>'}</div></article>
      <article class="card s6" id="card-sim"><header class="card-h"><div>${nb('fixed')}<span class="qtag">What if</span><h3>How much would we save if we sped up these steps, and would it pay?</h3><p class="sub">Move a slider to take minutes off a step for every charged pickup in these days. The charge is worked out again with the same $75-an-hour rule.</p></div></header>
        <div class="sim">
          <label>Waiting for the order or a dock<output id="o1">0 min</output><input type="range" id="r1" min="0" max="60" step="5" value="15"><small>Bookings spread out, orders staged ahead.</small></label>
          <label>Release & check-out<output id="o2">0 min</output><input type="range" id="r2" min="0" max="45" step="5" value="15"><small>Bill of lading printed when inspection passes.</small></label>
          <label>Loading<output id="o3">0 min</output><input type="range" id="r3" min="0" max="30" step="5" value="0"><small>An extra loader at the busiest hours.</small></label>
          <div class="payback"><p class="pb-h">${nb('new')}<b>What would the change cost?</b> For example an extra loader or a second release clerk. Placeholder rates, to confirm.</p>
            <label>Extra cost per hour<span><input type="number" id="pbRate" min="0" step="1" value="25"> $</span></label>
            <label>Hours a day<span><input type="number" id="pbHrs" min="0" max="24" step="0.5" value="4"></span></label>
            <label>Days a week<span><input type="number" id="pbDays" min="1" max="7" step="1" value="6"></span></label></div>
          <div id="simOut"></div>
        </div></article>
      ${reportHtml()}
    </div>`
  }
  // The report: the dates picked (a month for the monthly report, a week for the weekly review) against the
  // same number of days before. Printing keeps this page and hides the menus.
  function reportHtml() {
    const rs = cur(), pk = rs.filter((r) => r.pickup), t = teamSplit(rs), ws = worstStep(rs)
    const pr = prevRange(), prs = pr ? partRows(ROWS.filter((r) => r.day >= pr.from && r.day <= pr.to && passes(r, { date: false }))) : null
    const pt = prs ? teamSplit(prs) : null, ppk = prs ? prs.filter((r) => r.pickup) : null
    const long = (rows) => rows.filter((r) => r.pickup && r.done && r.turn > FREE).length
    const chg = (a, b, fmt) => (b == null ? '—' : Math.abs(a - b) < 0.5 ? 'Same' : `${a > b ? '▲' : '▼'} ${fmt(Math.abs(a - b))}`)
    const rows = [
      ['Waiting charges', money(t.ours), pt ? money(pt.ours) : '—', chg(t.ours, pt?.ours, money)],
      ['Per pickup', money(pk.length ? t.ours / pk.length : 0), ppk ? money(ppk.length ? pt.ours / ppk.length : 0) : '—', ppk ? chg(pk.length ? t.ours / pk.length : 0, ppk.length ? pt.ours / ppk.length : 0, money) : '—'],
      ['Shipping can fix', money(t.ship), pt ? money(pt.ship) : '—', chg(t.ship, pt?.ship, money)],
      ['Needs another team', money(t.other), pt ? money(pt.other) : '—', chg(t.other, pt?.other, money)],
      ['No reason given', money(t.none), pt ? money(pt.none) : '—', chg(t.none, pt?.none, money)],
      ['Carrier’s side, to dispute', money(t.carrier), pt ? money(pt.carrier) : '—', chg(t.carrier, pt?.carrier, money)],
      ['Pickups', String(pk.length), ppk ? String(ppk.length) : '—', ''],
      ['Pickups over 2 hours', String(long(rs)), prs ? String(long(prs)) : '—', prs ? chg(long(rs), long(prs), (v) => String(Math.round(v))) : '—'],
    ]
    const pws = ws && prs ? stepAvg(prs, ws.key) : null
    return `<article class="card s6" id="card-report"><header class="card-h"><div><span class="qtag">Report</span><h3>${esc(rangeText())} at a glance</h3><p class="sub">Pick a month in Filters for the monthly report, or 7 days for the weekly review. Each line is compared with the ${pr ? pr.n : 'same number of'} days just before. ▼ is better.</p></div></header>
      <div class="tablewrap report"><table><thead><tr><th></th><th class="num">These days</th><th class="num">Days before</th><th class="num">Change</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${r[0]}</td><td class="num"><b>${esc(r[1])}</b></td><td class="num">${esc(r[2])}</td><td class="num">${esc(r[3])}</td></tr>`).join('')}</tbody></table></div>
      ${ws ? `<p class="sub" style="margin:0 18px 8px">Slowest step against its limit: <b class="${ws.v > ws.max ? 't-bad' : ''}">${esc(ws.label)}, ${dur(ws.v)}</b> on average, limit ${ws.max} min${pws != null ? `; ${dur(pws)} in the days before` : ''}.</p>` : ''}
      <div class="card-f"><button class="btnp" data-print>Print this page</button><span class="sub" style="margin:0">Menus and filters are left off the printout.</span></div></article>`
  }
  function paybackHtml(save, nDays) {
    const v = (id) => Math.max(0, +(document.getElementById(id)?.value || 0))
    const mSave = (save / nDays) * 30.4, mCost = v('pbRate') * v('pbHrs') * v('pbDays') * 4.33
    if (!mCost) return '<p class="sub" style="margin:6px 0 0">Enter what the change would cost to see whether it pays.</p>'
    const ok = mSave >= mCost
    return `<p class="flag ${ok ? 'ok' : 'bad'}" style="margin:6px 0 0">${ico(ok ? I.ok : I.warn, 15)}About ${money(mSave)} a month saved against ${money(mCost)} a month to run: ${ok ? `it pays, ${money(mSave - mCost)} a month ahead` : `it costs ${money(mCost - mSave)} a month more than it saves`} (estimate)</p>`
  }
  function bindSim() {
    const ch = cur().filter((r) => r.cost > 0)
    const nDays = dayCount(S.from, S.to)
    const upd = () => {
      const a = +r1.value, b = +r2.value, c = +r3.value
      o1.textContent = a + ' min'; o2.textContent = b + ' min'; o3.textContent = c + ' min'
      let now = 0, then = 0, freed = 0
      ch.forEach((r) => {
        const ex = r.detH * 60
        const cut = Math.min((r.orderWait || 0) + (r.dockWait || 0), a) + Math.min(r.paperwork || 0, b) + Math.min(r.load || 0, c)
        const nx = Math.max(0, ex - cut)
        const sh = r.detH ? r.cost / (r.detH * RATE) : 0
        now += r.cost; then += (nx / 60) * RATE * sh; if (!nx) freed++
      })
      const W = 420, H = 110, x = (v) => 130 + (v / Math.max(now, 1)) * (W - 220)
      const save = now - then
      simOut.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Charges now and with these changes">
        <text class="lab" x="120" y="30" text-anchor="end">Charges now</text><path class="m-orange" d="${barH(130, 16, x(now) - 130, 22)}"/><text class="lab" x="${x(now) + 8}" y="32">${money(now)}</text>
        <text class="lab" x="120" y="74" text-anchor="end">With changes</text><path class="m-teal" style="transition:d .4s" d="${barH(130, 60, Math.max(1, x(then) - 130), 22)}"/><text class="lab" x="${x(then) + 8}" y="76">${money(then)}</text></svg>
        <p class="flag ${save > 0 ? 'ok' : ''}" style="margin:6px 0 0">${ico(I.ok, 15)}Saves ${money(save)} in these ${nDays} days · ${freed} of ${ch.length} pickups no longer charged · about ${money((save / nDays) * 365)} a year (estimate)</p>${paybackHtml(save, nDays)}`
    }
    ;[r1, r2, r3, ...['pbRate', 'pbHrs', 'pbDays'].map((id) => document.getElementById(id))].forEach((el) => el && el.addEventListener('input', upd)); upd()
  }
  
  // ---------- KPIs ----------
  function renderKpis() {
    const nDays = dayCount(S.from, S.to)
    const a = stats(cur(), nDays), pr = prevRange()
    const prRows = pr ? partRows(ROWS.filter((r) => r.day >= pr.from && r.day <= pr.to && passes(r, { date: false }))) : null
    const b = pr ? stats(prRows, pr.n) : null, rf = rFocus()
    const vs = pr ? `vs the ${pr.n} days before` : ''
    const delta = (x, y, kind) => {
      if (!b || x == null || y == null) return `<span class="delta flat">No earlier days to compare</span>`
      let d, txt
      if (kind === 'money') { d = y ? (x - y) / y : 0; txt = `${Math.abs(Math.round(d * 100))}%` }
      else if (kind === 'pts') { d = x - y; txt = `${Math.abs(Math.round(d * 100))} pts` }
      else if (kind === 'n') { d = x - y; txt = `${Math.abs(Math.round(d))}` }
      else { d = x - y; txt = `${Math.abs(Math.round(d))} min` }
      if (Math.abs(d) < 0.005 && kind !== 'min' && kind !== 'n' || (kind === 'min' || kind === 'n') && Math.abs(d) < 1) return `<span class="delta flat">Same as before</span>`
      return `<span class="delta ${d < 0 ? 'good' : 'bad'}">${d < 0 ? '▼' : '▲'} ${txt} ${vs}</span>`
    }
    // The four headline numbers, from the shipping manager's side: what waiting costs, how much of it
    // Shipping can fix itself, how many pickups ran past 2 hours, and the slowest step against its limit.
    // Only the step limits are targets; the money has no target, it is compared with the days before.
    const pkOnly = (rows) => rows.filter((r) => r.pickup)
    const ppOf = (rows) => { const pk = pkOnly(rows); return pk.length ? sum(pk, 'cost') / pk.length : null }
    const longOf = (rows) => rows.filter((r) => r.pickup && r.done && r.turn > FREE).length
    const rowsNow = cur(), pkNow = pkOnly(rowsNow), pp = ppOf(rowsNow)
    const tNow = teamSplit(rowsNow), tPr = prRows ? teamSplit(prRows) : null
    const ws = worstStep(rowsNow)
    const dayRows = daysInRange().map((d) => partRows(ROWS.filter((r) => r.day === d && passes(r, { date: false }))))
    const none = () => false
    const I_MONEY = '<line x1="12" x2="12" y1="2" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>'
    const I_SHIP = '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>'
    const I_CLOCK = '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>'
    const I_STEP = '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>'
    const K = [
      { k: 'var(--purple)', icon: I_MONEY, label: 'Waiting charges', val: a.total, fmt: money, small: `${money(pp || 0)} a pickup`, sub: `${money(a.perDay)} a day over ${pkNow.length} pickups. The carrier’s side (${money(a.disp)}) is kept apart, to dispute.`, d: delta(a.total, b?.total, 'money'), target: 'No money target: compared with the days before', noStatus: true, goto: 'trend', s: [dayRows.map((rows) => sum(rows, 'cost')), none] },
      { k: 'var(--blue)', icon: I_SHIP, label: 'Shipping can fix', val: tNow.ship, fmt: money, small: tNow.ours ? `${pct(tNow.ship / tNow.ours)} of the charges` : '', sub: `Order not ready, dock waits, and release & check-out. ${money(tNow.other)} needs another team${tNow.none ? `; ${money(tNow.none)} has no reason yet` : ''}.`, d: delta(tNow.ship, tPr ? tPr.ship : null, 'money'), target: 'Steps Shipping runs itself', noStatus: true, goto: 'fixship', s: [dayRows.map((rows) => teamSplit(rows).ship), none] },
      { k: 'var(--gold)', icon: I_CLOCK, label: 'Pickups over 2 hours', val: a.long, fmt: (v) => Math.round(v).toLocaleString('en-US'), small: `of ${a.pick}`, sub: `${a.over} of them were charged at $75 an hour. The rest arrived late, came early, or the wait was on the carrier’s side.`, d: delta(a.long, b ? b.long : null, 'n'), target: 'The 2 free hours run from arrival or booked time', noStatus: true, goto: 'hist', s: [dayRows.map(longOf), none] },
      ws
        ? { k: 'var(--teal)', icon: I_STEP, label: `Slowest step: ${ws.label}`, val: ws.v, fmt: dur, small: `limit ${ws.max} min`, sub: `Average for finished pickups. ${pkNow.filter((r) => r.done && r[ws.key] != null && r[ws.key] > ws.max).length} of ${pkNow.filter((r) => r.done && r[ws.key] != null).length} ran past the limit.`, d: delta(ws.v, prRows ? stepAvg(prRows, ws.key) : null, 'min'), target: `Limit: ${ws.max} min`, over: ws.v > ws.max, goto: 'costwhere', s: [dayRows.map((rows) => stepAvg(rows, ws.key) || 0), (v) => v > ws.max] }
        : { k: 'var(--teal)', icon: I_STEP, label: 'Slowest step', val: 0, fmt: () => '—', sub: 'No finished pickups in these days.', d: '', target: '', noStatus: true, goto: 'costwhere', s: [[], none] },
    ]
    if (rf) {
      const fullT = sum(ROWS.filter((r) => passes(r)), 'cost'), sh = fullT ? a.total / fullT : 0
      K[0] = { ...K[0], label: `Waiting charges: ${rf.label}`, small: `of ${money(fullT)}`, sub: `${pct(sh)} of our waiting charges in these days, ${money(pp || 0)} a pickup.` }
      K[1] = { ...K[1], label: `Charges per pickup: ${rf.label}`, val: pp || 0, small: '', sub: `${money(sum(pkNow, 'cost'))} for this over all ${pkNow.length} pickups in these days`, d: delta(pp, prRows ? ppOf(prRows) : null, 'money'), target: rf.R ? `Owner: ${rf.R.owner}` : 'All pickups stay the base', goto: 'trend', s: [dayRows.map((rows) => ppOf(rows) || 0), none] }
      K[2] = { ...K[2], label: `Pickups charged for ${rf.label}`, val: a.over, small: `of ${a.pick}`, sub: 'Out of all pickups in these days', d: delta(a.over, b ? b.over : null, 'n'), target: 'All pickups stay the base', s: [dayRows.map((rows) => rows.filter((r) => r.pickup && r.cost > 0).length), none] }
      if (rf.st) {
        const key = rf.st.key, pkOf = (rows) => rows.filter((r) => r.pickup && r.done && r[key] != null)
        const mins = (rows) => sum(pkOf(rows), (r) => r.over[key]), avgOf = (rows) => avg(pkOf(rows).map((r) => r[key]))
        const m = mins(rowsNow), am = avgOf(rowsNow) || 0
        K[2] = { ...K[2], label: `Minutes past the ${rf.st.max}-minute limit`, val: m, fmt: (v) => Math.round(v).toLocaleString('en-US'), small: `${(m / 60).toFixed(1)} hours`, sub: `${rf.st.label}, all pickups added up`, d: delta(m, prRows ? mins(prRows) : null, 'min'), target: 'Every minute here can turn into a charge', noStatus: true, goto: 'costwhere', s: [dayRows.map((rows) => sum(pkOf(rows), (r) => r.over[key] || 0)), none] }
        K[3] = { ...K[3], label: `Average ${rf.st.label.toLowerCase()}`, val: am, fmt: dur, small: `limit ${rf.st.max} min`, sub: 'Finished pickups in these days', d: delta(am, prRows ? avgOf(prRows) : null, 'min'), target: `Limit: ${rf.st.max} min`, noStatus: false, over: am > rf.st.max, goto: 'costwhere', s: [dayRows.map((rows) => avgOf(rows) || 0), (v) => v > rf.st.max] }
      }
    }
    const spark = ([vals, over]) => { if (!vals.length) return ''; const mx = Math.max(...vals, 1e-9), lim = over !== none; return `<div class="spark${vals.length > 20 ? ' dense' : ''}" aria-hidden="true">${vals.map((v, j) => `<i class="${over(v) ? 'over' : ''} ${j === vals.length - 1 ? 'last' : ''}" style="height:${Math.max(5, (v / mx) * 100)}%;--d:${j * 30}ms"></i>`).join('')}</div><div class="spark-cap">${vals.length === 1 ? 'This day' : `Each of these ${vals.length} days, one bar each${lim ? ' · red is past the limit' : ''}`}</div>` }
    document.getElementById('kpis').innerHTML = K.map((k, i) => `<button class="kpi" style="--k:${k.k}" data-goto="${k.goto}" id="kpi-${i}" aria-label="${esc(k.label)}: open the chart behind it">
      <div class="kpi-top"><span class="ichip">${ico(k.icon, 18)}</span><span>${nb(k.badge)}${k.label}</span></div>
      <div class="kpi-val"><span data-count="${k.val}" data-fmt="${i}">${k.fmt(k.val)}</span>${k.small ? `<small>${k.small}</small>` : ''}</div>
      <div class="kpi-sub">${k.sub}</div>${k.d}
      <div class="kpi-target"><span>${k.target}</span>${k.noStatus ? '' : `<span class="${k.over ? 't-bad' : ''}">${k.over ? '▲ Past the limit' : 'Within the limit'}</span>`}</div>
      ${spark(k.s)}</button>`).join('')
    if (!reduced && !wo.classList.contains('quiet')) wo.querySelectorAll('[data-count]').forEach((el) => {
      const to = +el.dataset.count, fmt = K[+el.dataset.fmt].fmt, t0 = performance.now()
      const step = (t) => { const p = Math.min(1, (t - t0) / 800); el.textContent = fmt(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step) }
      requestAnimationFrame(step)
    })
  }
  
  // ---------- chips and sidebar ----------
  function renderChips() {
    const sc = scopeOf(), def = S.from === DEFAULT_FROM && S.to === LAST
    let h = `<span class="lbl">Showing</span><button class="chip ${def ? 'fixed' : ''}" ${def ? 'disabled' : 'data-rm="date"'} title="${def ? 'The default range' : 'Back to the last 14 days'}"><b>${rangeText()}</b>${def ? '' : `<span class="x">${ico(I.x, 13)}</span>`}</button>`
    let n = def ? 0 : 1, paused = 0
    const x = `<span class="x">${ico(I.x, 13)}</span>`
    Object.entries(FDEF).forEach(([k, F]) => F.set.forEach((v) => {
      const shown = esc(showVal(k, v)), rm = `data-rm="${k}:${esc(v)}"`
      if (sc.f.includes(k)) { n++; h += `<button class="chip" ${rm} aria-label="Remove filter ${F.label}: ${shown}">${F.label}: <b>${shown}</b>${x}</button>` }
      else if (sc.focus === k) { n++; h += `<button class="chip focus" ${rm} aria-label="Stop comparing ${shown}">Comparing: <b>${shown}</b>${x}</button>` }
      else { paused++; h += `<button class="chip paused" ${rm} title="${esc(sc.why)}" aria-label="Remove ${F.label}: ${shown}. Not used on this page.">${F.label}: <b>${shown}</b><em>not used here</em>${x}</button>` }
    }))
    if (n + paused) h += `<button class="ghostbtn" data-rm="all">Clear all</button>`
    if (paused) h += `<span class="scope-note">${ico(I.info, 15)}${esc(sc.why)}</span>`
    else if (!n) h += `<span class="sub" style="margin:0">Tap a bar or row to drill in. Tap a carrier or customer name for its scorecard.</span>`
    document.getElementById('chips').innerHTML = h
    const hn = document.getElementById('handleN'); hn.hidden = !n; hn.textContent = n
    renderStrip()
  }
  function renderStrip() {
    const el = document.getElementById('rstrip'); if (!el) return
    const rf = rFocus(); el.hidden = !rf; if (!rf) { el.innerHTML = ''; return }
    const part = cur(), full = ROWS.filter((r) => passes(r))
    const pv = sum(part, 'cost'), fv = sum(full, 'cost'), n = part.filter((r) => r.pickup && r.cost > 0).length
    let h = `<span class="rs-h"><b>${esc(rf.label)}</b> · <b>${money(pv)}</b> of our ${money(fv)} (${pct(fv ? pv / fv : 0)})</span><span>${n} pickup${n === 1 ? '' : 's'} charged for it</span>`
    if (rf.st) { const pk = full.filter((r) => r.pickup && r.done && r[rf.st.key] != null); h += `<span>Average ${rf.st.label.toLowerCase()}: <b>${dur(avg(pk.map((r) => r[rf.st.key])))}</b> against a ${rf.st.max}-minute target</span>` }
    if (rf.R && rf.R.owner !== '—') h += `<span>Owner: <b>${esc(rf.R.owner)}</b></span>`
    if (rf.R && rf.R.fix) h += `<span class="rs-fix">Fix: ${esc(rf.R.fix)}</span>`
    el.innerHTML = h + '<button class="ghostbtn" data-rm="parts">Clear</button>'
  }
  // Date presets: a number of days back from the last day, or a calendar month. Months are cut to the days we have.
  const PRESETS = [['Today', '1'], ['7 days', '7'], ['14 days', '14'], ['30 days', '30'], ['This month', 'tm'], ['Last month', 'lm'], ['3 months', '91']]
  const clampR = (a, b) => [a < FIRST ? FIRST : a, b > LAST ? LAST : b]
  function monthRange(m) { const [y, mo] = m.split('-').map(Number); return clampR(m + '-01', kOf(new Date(y, mo, 0, 12))) }
  function presetRange(p) {
    if (p === 'tm') return monthRange(LAST.slice(0, 7))
    if (p === 'lm') { const d = new Date(LAST.slice(0, 7) + '-15T12:00'); d.setMonth(d.getMonth() - 1); return monthRange(kOf(d).slice(0, 7)) }
    return clampR(addDays(LAST, -(+p - 1)), LAST)
  }
  function renderSide() {
    const sc = scopeOf(), t = TABS.find((x) => x.id === S.tab)
    const off = ['carrier', 'customer'].filter((k) => !sc.f.includes(k) && sc.focus !== k).map((k) => FDEF[k].label.toLowerCase())
    document.getElementById('sideScope').innerHTML = `<b>Filters for ${esc(t.name)}</b>${sc.why}${off.length && sc.f.length ? `<p>Not used on this page: ${off.join(' and ')}. Tap a name in any chart for its scorecard.</p>` : ''}`
    document.getElementById('fDates').hidden = !sc.f.includes('date')
    document.getElementById('presets').innerHTML = PRESETS.map(([l, p]) => { const [a, b] = presetRange(p); return `<button class="seg" data-preset="${p}" aria-pressed="${S.from === a && S.to === b}">${l}</button>` }).join('')
    const months = [...new Set(DAYS.map((d) => d.slice(0, 7)))].reverse(), curM = months.find((m) => { const [a, b] = monthRange(m); return S.from === a && S.to === b })
    document.getElementById('month').innerHTML = `<option value=""${curM ? '' : ' selected'}>Pick a month</option>` + months.map((m) => `<option value="${m}"${m === curM ? ' selected' : ''}>${new Date(m + '-15T12:00').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}${m === LAST.slice(0, 7) ? ' (so far)' : m === FIRST.slice(0, 7) && FIRST.slice(8) !== '01' ? ` (from ${fmtDay(FIRST)})` : ''}</option>`).join('')
    const from = document.getElementById('from'), to = document.getElementById('to')
    from.value = S.from; to.value = S.to; from.min = to.min = FIRST; from.max = to.max = LAST
    const inR = ROWS.filter((r) => r.day >= S.from && r.day <= S.to), charged = inR.filter((r) => r.cost > 0)
    const VALS = {
      arrival: [['Early', 'On time', 'Late', 'No appointment'], inR],
      dock: [DOCKS, inR],
      dow: [['1', '2', '3', '4', '5', '6', '0'], inR],
      carrier: [CARRIERS, inR],
      customer: [CUSTOMERS, inR],
      side: [['us', 'none'], charged],
      reason: [Object.keys(REASONS).filter((k) => charged.some((r) => r.parts[k] > 0)), charged],
      owner: [[...new Set(Object.values(REASONS).map((R) => (R.owner === '—' ? 'No reason given' : R.owner)))], charged],
    }
    const TITLE = { arrival: ['Arrived against booking'], dock: ['Dock'], dow: ['Weekday'], carrier: ['Carrier', 'Narrows this page to the carriers you pick.'], customer: ['Customer', 'Narrows this page to the pickups for the customers you pick.'], side: ['Whose side', 'Counts are charged trucks. Charges on the carrier’s side are kept apart, in the dispute card.'], reason: ['Reason', 'Counts are charged trucks.'], owner: ['Owner team', 'The team that owns the delay reason. Counts are charged trucks.'] }
    const list = (k, title, note) => { const [vals, rows] = VALS[k], F = FDEF[k]; return `<section><h4>${title}</h4>${note ? `<p class="hint">${note}</p>` : ''}${vals.filter((v) => F.set.has(v) || rows.some((r) => (F.has ? F.has(r, v) : F.val(r) === v))).map((v) => `<label class="check"><input type="checkbox" data-f="${k}" value="${esc(v)}" ${F.set.has(v) ? 'checked' : ''}><span>${esc(showVal(k, v))}</span><em>${rows.filter((r) => (F.has ? F.has(r, v) : F.val(r) === v)).length}</em></label>`).join('')}</section>` }
    let h = sc.f.filter((k) => k !== 'date').map((k) => { const [t, n] = TITLE[k]; return list(k, ((NEWF[S.tab] || []).includes(k) ? nb('new') : '') + t, n) }).join('')
    if (sc.focus === 'carrier') h += list('carrier', 'Compare a carrier', 'The charts still show every carrier. Each one adds a line with the picked carrier against all carriers.')
    if (sc.focus === 'customer') h += list('customer', 'Highlight a customer', 'Picked customers stand out in every chart, with their numbers against all customers.')
    document.getElementById('fDyn').innerHTML = h
  }
  function renderPage() { renderChips(); renderTabs(); renderPanel(); renderSide(); renderHealth() }
  function renderAll() { computeFlags(); renderPage() }
  const refresh = renderAll
  
  const side = document.getElementById('side'), handle = document.getElementById('handle')
  let pinned = false, hideT
  const openSide = () => { clearTimeout(hideT); side.classList.add('open'); handle.setAttribute('aria-expanded', 'true') }
  const closeSide = (force) => { if (pinned && !force) return; side.classList.remove('open'); handle.setAttribute('aria-expanded', 'false') }
  document.getElementById('edge').addEventListener('mouseenter', openSide)
  handle.addEventListener('mouseenter', openSide)
  handle.addEventListener('click', () => (side.classList.contains('open') ? closeSide(true) : openSide()))
  side.addEventListener('mouseleave', () => { if (side.contains(document.activeElement) && document.activeElement.type === 'date') return; hideT = setTimeout(() => closeSide(), 500) })
  side.addEventListener('mouseenter', () => clearTimeout(hideT))
  document.getElementById('sideClose').addEventListener('click', () => { pinned = false; document.getElementById('pin').setAttribute('aria-pressed', 'false'); closeSide(true) })
  document.getElementById('pin').addEventListener('click', (e) => { pinned = !pinned; e.currentTarget.setAttribute('aria-pressed', pinned) })
  side.addEventListener('click', (e) => {
    const p = e.target.closest('[data-preset]'); if (p) { [S.from, S.to] = presetRange(p.dataset.preset); refresh() }
  })
  side.addEventListener('change', (e) => {
    const t = e.target
    if (t.dataset.f) { const set = FDEF[t.dataset.f].set; t.checked ? set.add(t.value) : set.delete(t.value); refresh(); return }
    if (t.id === 'month') { if (t.value) { [S.from, S.to] = monthRange(t.value); refresh() } return }
    if (t.id === 'from' || t.id === 'to') { const a = document.getElementById('from').value, b = document.getElementById('to').value; if (a && b) { S.from = a <= b ? a : b; S.to = a <= b ? b : a; refresh() } }
  })
  document.getElementById('clearAll').addEventListener('click', () => clearAll())
  function clearAll() { Object.values(FDEF).forEach((F) => F.set.clear()); S.from = DEFAULT_FROM; S.to = LAST; refresh() }
  
  // ---------- clicks ----------
  function toggle(set, v) { set.has(v) ? set.delete(v) : set.add(v) }
  listen(document, 'click', (e) => {
    const rm = e.target.closest('[data-rm]')
    if (rm) { const [k, ...rest] = rm.dataset.rm.split(':'); const v = rest.join(':'); if (k === 'all') return clearAll(); if (k === 'parts') { PART_F.forEach((f) => FDEF[f].set.clear()); return refresh() } if (k === 'date') { S.from = DEFAULT_FROM; S.to = LAST } else FDEF[k]?.set.delete(v); return refresh() }
    const tab = e.target.closest('[data-tab]'); if (tab) { S.tab = tab.dataset.tab; renderPage(); if (!tab.closest('.rail')) window.scrollTo({ top: document.getElementById('panel').offsetTop - 10, behavior: reduced ? 'auto' : 'smooth' }); return }
    const go = e.target.closest('[data-goto]'); if (go) { gotoChart(go.dataset.goto); return }
    const ga = e.target.closest('[data-goact]'); if (ga) { gotoAct(ga.dataset.goact); return }
    const ab = e.target.closest('[data-about]'); if (ab) { const el = document.getElementById('about-' + ab.dataset.about); el.hidden = !el.hidden; ab.setAttribute('aria-pressed', !el.hidden); return }
    const tv = e.target.closest('[data-tableview]'); if (tv) { const el = document.getElementById('tbl-' + tv.dataset.tableview); el.hidden = !el.hidden; tv.setAttribute('aria-pressed', !el.hidden); return }
    const ex = e.target.closest('[data-expand]'); if (ex) { expand(ex.dataset.expand); return }
    if (e.target.closest('[data-remove-sample]')) { opts.onRemoveSample?.(); return }
    if (e.target.closest('[data-print]')) { window.print(); return }
    const a = e.target.closest('[data-act]'); if (a) { hideTip(); doAct(a.dataset.act); return }
    if (drawer.classList.contains('open') && !drawer.contains(e.target)) closeDrawer()
  })
  listen(document, 'keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-act][role="button"]')) { e.preventDefault(); doAct(e.target.dataset.act) }
    if (e.key === 'Escape') { if (tourOn) return stopTour(); if (drawer.classList.contains('open')) return closeDrawer(); closeSide(true) }
    if (e.target.matches('[role="tab"]') && ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); const i = TABS.findIndex((t) => t.id === S.tab); const n = TABS[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : TABS.length - 1)) % TABS.length]; S.tab = n.id; renderPage(); document.getElementById('tab-' + n.id).focus() }
  })
  function doAct(s) {
    const [k, ...rest] = s.split(':'); const v = rest.join(':')
    if (document.getElementById('big').open && k !== 'truck' && k !== 'bin' && k !== 'stage' && k !== 'step' && k !== 'cell' && k !== 'list') document.getElementById('big').close()
    if (k === 'list') { const L = LISTS[v]; return L && openList(L.title, L.tag, L.rows, L.extra) }
    if (k === 'goto') return gotoChart(v)
    if (k === 'day') { S.from = S.to = v; return refresh() }
    if (k === 'range') { const [a, b] = v.split(':'); S.from = a; S.to = b; return refresh() }
    if (k === 'carrier' || k === 'customer') return scorecard(k, v)
    if (k === 'pick') { const [tab, kind, ...nm] = rest; const set = FDEF[kind].set; set.clear(); set.add(nm.join(':')); S.tab = tab; closeDrawer(); refresh(); window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); return }
    if (k === 'dock') { toggle(S.docks, v); if (!applies('dock')) S.tab = 'where'; return refresh() }
    if (k === 'reason') { toggle(S.reasons, v); if (!applies('reason')) S.tab = 'why'; return refresh() }
    if (k === 'truck') return openTruck(v)
    if (k === 'stage') { const t = ROWS.filter((r) => !r.done && (r.stage || 'yard') === v && passes(r, { date: false })); return openList(STAGE_NAMES[v], 'Trucks on site in this step', t) }
    if (k === 'bin') { const b = HIST_BINS[+v]; return openList(b.b === Infinity ? '5 hours or more' : `${dur(b.a)} to ${dur(b.b)} on site`, 'Pickups', b.t) }
    if (k === 'step') { const st = STEPS.find((x) => x.key === v); const t = cur().filter((r) => r.pickup && r.done && r.detH > 0 && r[v] != null).sort((a, b) => b[v] - a[v]); return openList(st.label, 'Charged pickups, slowest in this step first', t, (r) => `${st.label}: ${dur(r[v])}`) }
    if (k === 'cell') { const [d, h] = v.split(':').map(Number); const t = cur().filter((r) => r.dow === d && r.hr === h && r.dockWait != null).sort((a, b) => b.dockWait - a.dockWait); return openList(`${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d]}, ${hourLabel(h)}–${hourLabel(h + 1)}`, 'Trucks that arrived then, longest dock wait first', t, (r) => `Waited ${dur(r.dockWait)} for a dock`) }
  }
  // From a red chart to its ranked action on What to do next.
  function gotoAct(key) {
    const dlg = document.getElementById('big'); if (dlg && dlg.open) dlg.close()
    if (S.tab !== 'next') { S.tab = 'next'; renderPage() }
    const el = document.querySelector(`.wo .act[data-for="${key}"]`)
    if (!el) return
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' })
    el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse')
  }
  function gotoChart(id) {
    const c = CHARTS[id]
    if (c && S.tab !== c.tab && !idsFor(S.tab).includes(id)) { S.tab = c.tab; renderPage() }
    if (moreFor(S.tab).includes(id) && !MORE_OPEN.has(S.tab)) { const det = document.getElementById('more-' + S.tab); if (det) { MORE_OPEN.add(S.tab); det.open = true; moreFor(S.tab).forEach(drawCard) } }
    const el = document.getElementById('card-' + id)
    if (!el) return
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' })
    el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse')
  }
  
  // ---------- drawer ----------
  const drawer = document.getElementById('drawer')
  let drawerFrom = null
  function openDrawer(tag, title, body) { drawerFrom = document.activeElement; document.getElementById('drawerTag').textContent = tag; document.getElementById('drawerTitle').textContent = title; document.getElementById('drawerBody').innerHTML = body; drawer.classList.add('open'); setTimeout(() => document.getElementById('drawerClose').focus(), 50) }
  function closeDrawer() { drawer.classList.remove('open'); drawerFrom?.focus?.() }
  document.getElementById('drawerClose').addEventListener('click', (e) => { e.stopPropagation(); closeDrawer() })
  function openTruck(id) {
    const r = ROWS.find((x) => x.id === id); if (!r) return
    const R = REASONS[r.crs || r.rs] || (r.cost ? REASONS.none : null)
    const steps = STEPS.map((st) => ({ ...st, v: r[st.key], who: (r.cStep || CARRIER_STEP[r.reason]) === st.key ? 'carrier’s side' : 'ours' }))
    const mx = Math.max(60, ...steps.map((s) => s.v || 0))
    openDrawer('Truck visit', `Trailer ${r.trailer}`, `<dl class="kv">
      <dt>Carrier</dt><dd><button class="linkbtn" data-act="carrier:${esc(r.cg)}">${esc(r.cg)}</button></dd>
      <dt>Customer</dt><dd><button class="linkbtn" data-act="customer:${esc(r.customer)}">${esc(r.customer)}</button></dd>
      <dt>Order No</dt><dd>${esc(r.order || '—')}</dd><dt>Type</dt><dd>${r.type}</dd>
      <dt>Day</dt><dd>${fmtDow(r.day)}</dd><dt>Booked for</dt><dd>${r.appt ? clock(r.appt) : 'No booking'} · ${r.arrival}${r.lateMin && Math.abs(r.lateMin) > 15 ? ` (${Math.abs(r.lateMin)} min ${r.lateMin > 0 ? 'late' : 'early'})` : ''}</dd>
      <dt>Arrived</dt><dd>${clock(r.arrived)}</dd><dt>Left</dt><dd>${r.left ? clock(r.left) : 'Still on site'}</dd>
      <dt>Dock</dt><dd>${r.dock ? 'Dock ' + r.dock : 'No dock yet'}</dd>
      <dt>Time on site</dt><dd class="${r.onsite > FREE && r.pickup ? 't-bad' : ''}">${dur(r.onsite)}</dd>
      <dt>Waiting charge</dt><dd class="${r.cost ? 't-bad' : ''}">${!r.pickup ? 'None (drop trailer)' : r.cost && r.disp ? `${money(r.cost + r.disp)}: <b>${money(r.cost)} ours</b>, ${money(r.disp)} on the carrier’s side to dispute` : r.cost ? money(r.cost) : r.disp ? `${money(r.disp)} on the carrier’s side: not counted, to dispute` : r.lateMin > 15 && r.onsite > FREE ? '$0: arrived more than 15 minutes late' : '$0'}</dd>
      ${R ? `<dt>Reason given</dt><dd>${esc(R.label)} <span class="pill ${R.side}">${SIDE_LABEL[R.side]}</span></dd><dt>Owner</dt><dd>${esc(R.owner)}</dd>` : ''}${r.crs && r.cost ? `<dt>Our part</dt><dd>${esc(REASONS[r.rs].label)}, our biggest overrun</dd>` : ''}
    </dl><h3 style="font-size:17px;margin:4px 0 10px">Where the time went</h3><div class="steps">${steps.map((s) => `<div class="steprow"><span>${s.label}${s.v > s.max ? `<small class="who"> · ${s.who}</small>` : ''}</span><span class="stepbar"><i class="${s.v > s.max ? 'bad' : ''}" style="width:${s.v == null ? 0 : Math.max(2, (s.v / mx) * 100)}%"></i></span><span class="${s.v > s.max ? 't-bad' : ''}" style="text-align:right">${s.v == null ? '—' : dur(s.v)}</span></div>`).join('')}</div><p class="sub" style="margin-top:12px">Red steps ran past the top of their target. A charge is split by those extra minutes: each step is ours, gate check-in included, except getting ready when the trailer failed its check, wasn’t pre-cooled, or the driver wasn’t at the truck.</p>`)
  }
  function openList(title, tag, rows, extra) {
    const top = rows.slice(0, 40)
    openDrawer(tag, title, `<p class="sub" style="margin:0 0 10px">${rows.length} truck${rows.length === 1 ? '' : 's'}${rows.length > 40 ? ', the first 40 shown' : ''}. Tap one for its visit.</p><div class="list">${top.map((r) => `<button data-act="truck:${r.id}"><b>Trailer ${esc(r.trailer)} · ${esc(r.cg)}</b><b class="${r.cost || r.disp ? 't-bad' : ''}">${r.cost || r.disp ? money(r.cost + r.disp) + (r.disp ? ` · ${money(r.disp)} to dispute` : '') : dur(r.onsite)}</b><small>${esc(r.customer)} · ${fmtDay(r.day)} · ${extra ? extra(r) : 'on site ' + dur(r.onsite)}</small><small>${r.cost ? dur(r.onsite) : ''}</small></button>`).join('') || '<p class="sub">No trucks.</p>'}</div>`)
  }
  
  // ---------- expand ----------
  const big = document.getElementById('big')
  function expand(id) {
    const c = CHARTS[id]
    const W = Math.min(1180, innerWidth - 90)
    const o = c.draw(W, true), s = c.spec
    document.getElementById('bigIn').innerHTML = `<div class="dlg-h"><div><span class="qtag">${TABS.find((t) => t.id === c.tab).name}</span><h2 id="bigTitle">${qOf(c)}</h2><p class="sub">${c.sub}</p></div><button class="ibtn" id="bigClose" aria-label="Close">${ico(I.x)}</button></div>
      ${cmpHtml(c).replace('class="cmp"', 'class="cmp" style="margin:8px 0 0"')}<div style="padding:8px 0">${o.html || o.svg}</div><div class="card-f" style="padding:6px 0 12px"><div class="legend">${o.legend || ''}</div>${o.flag ? `<div class="flag ${flagCls(o.flag)}">${ico(flagIco(o.flag), 15)}${esc(o.flag.text)}</div>` : ''}<div class="nextwrap">${nextStepHtml(c.id, o)}</div></div>
      <dl class="about" style="margin:4px 0 0"><dt>Chart type</dt><dd>${s.type}</dd><dt>Why this chart</dt><dd>${s.why}</dd><dt>Across (x)</dt><dd>${s.x}</dd><dt>Up (y)</dt><dd>${s.y}</dd><dt>Grouping and filters</dt><dd>${s.group}</dd><dt>If it looks bad</dt><dd>${s.action}</dd></dl>`
    big.showModal()
    document.getElementById('bigClose').onclick = () => big.close()
  }
  big.addEventListener('click', (e) => { if (e.target === big) big.close() })
  
  // ---------- tooltip ----------
  const tip = document.getElementById('tip')
  function showTip(el, x, y) { tip.innerHTML = el.dataset.tip; tip.classList.add('on'); placeTip(x, y) }
  function placeTip(x, y) { const w = tip.offsetWidth, h = tip.offsetHeight; let l = x + 14, t = y + 14; if (l + w > innerWidth - 8) l = x - w - 14; if (t + h > innerHeight - 8) t = y - h - 14; tip.style.left = l + 'px'; tip.style.top = t + 'px' }
  function hideTip() { tip.classList.remove('on') }
  listen(document, 'mouseover', (e) => { const el = e.target.closest('[data-tip]'); if (el) showTip(el, e.clientX, e.clientY) })
  listen(document, 'mousemove', (e) => { if (tip.classList.contains('on')) { if (!e.target.closest('[data-tip]')) return hideTip(); placeTip(e.clientX, e.clientY) } })
  listen(document, 'focusin', (e) => { const el = e.target.closest('[data-tip]'); if (el) { const r = el.getBoundingClientRect(); showTip(el, r.right, r.top) } else hideTip() })
  listen(document, 'scroll', hideTip, true)
  
  // ---------- theme ----------
  const root = document.documentElement
  function setTheme(dark) {
    const go = () => { root.dataset.theme = dark ? 'dark' : 'light'; themeBtn.setAttribute('aria-checked', dark); themeIco.innerHTML = ico(dark ? I.moon : I.sun, 16) }
    if (reduced) return go()
    if (document.startViewTransition) document.startViewTransition(go)
    else { const o = document.createElement('div'); o.className = 'wipe-fallback'; o.style.background = dark ? '#0A1222' : '#EEF2F8'; wo.appendChild(o); setTimeout(go, 400); setTimeout(() => o.remove(), 820) }
  }
  const themeBtn = document.getElementById('themeBtn'), themeIco = document.getElementById('themeIco')
  const isDark = () => root.dataset.theme === 'dark' || (root.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)
  themeBtn.addEventListener('click', () => setTheme(!isDark()))
  themeBtn.setAttribute('aria-checked', isDark()); themeIco.innerHTML = ico(isDark() ? I.moon : I.sun, 16)
  document.getElementById('bwBtn').addEventListener('click', (e) => { const on = !wo.hasAttribute('data-bw'); on ? wo.setAttribute('data-bw', '') : wo.removeAttribute('data-bw'); e.currentTarget.setAttribute('aria-pressed', on) })
  
  // ---------- tour ----------
  const TOUR = [
    { sel: '#tabs', title: 'Seven pages, in the order Shipping works', text: 'Today for the huddle, the live yard map, then where trucks wait, what it costs, why it happens, carriers and customers, and the actions. A red number beside a page says how many of its charts flag a problem.' },
    { sel: '#handle', title: 'Filters hide at the left edge', text: 'Move the pointer to the left edge or tap Filters. Pick a day range, a month, or your own dates. Each page offers only the filters that fit its question.', open: true },
    { sel: '#chips', title: 'What you are looking at', text: 'Chips show the dates and filters in use. Tapping a bar, a dot or a table row adds a chip too.' },
    { tab: 'today', sel: '#card-huddle', title: 'The huddle', text: 'Yesterday in a few numbers, today so far, and the Shipping delay to work on first.' },
    { tab: 'today', sel: '#card-clock', title: 'Right now', text: 'Every truck on site, against the 2-hour line. Red is already costing 5 an hour; gold has under 30 minutes left.' },
    { tab: 'where', sel: '#card-dumbbell', title: 'Where the free time goes', text: 'The widest gap between blue and red is the step that turns a normal visit into a charged one.' },
    { tab: 'where', sel: '#more-where', title: 'More charts', text: 'Charts for other teams and deeper digging are folded here. Tap to open them; nothing has been taken away.' },
    { tab: 'cost', sel: '#card-weeks', title: 'Are we paying less for every pickup?', text: 'Charges for each pickup, week by week. Red is a week that cost more than the one before.' },
    { tab: 'why', sel: '#card-fixship', title: 'What Shipping can fix', text: 'Our own steps: the order, the dock, and release & check-out, with each step against its time limit.' },
    { tab: 'why', sel: '#card-fixother', title: 'What to escalate', text: 'Delays in steps other teams run, with the team to take each one to.' },
    { tab: 'cc', sel: '#card-custover', title: 'Customers kept waiting', text: 'Customers whose trucks most often go past 2 hours. Tap one for its scorecard, or pick it in Filters to highlight it in every chart.' },
    { tab: 'next', sel: '#card-acts', title: 'Shipping does these first', text: 'Shipping’s own actions, ranked by the money at stake, each with a link to the chart behind it.' },
    { tab: 'next', sel: '#card-esc', title: 'To escalate', text: 'Actions for other teams and Finance. Bring each with the amount and the trucks behind it.' },
    { tab: 'next', sel: '#card-report', title: 'The report', text: 'Pick a month in Filters for the monthly report, or 7 days for the weekly review, then print this page.' },
    { tab: 'next', sel: '#card-sim', title: 'Try a what-if', text: 'Move a slider to see how much faster releases or dock assignment would save.' },
    { sel: '.rail-sec', title: 'Night mode, black & white, expand', text: 'Night mode wipes across the screen. Black & white swaps colour for patterns for printing. Every chart has expand, table and “About this chart” buttons, and every mark shows its numbers when you hover over it.' },
  ]
  let tourOn = false, tourI = 0, tourPaused = false, tourT, tourStart, tourRaf
  const ring = document.getElementById('ring'), bubble = document.getElementById('bubble')
  const STEP_MS = 6500
  function startTour() { tourOn = true; tourI = 0; tourPaused = false; showStep() }
  function stopTour() { tourOn = false; clearTimeout(tourT); cancelAnimationFrame(tourRaf); ring.style.display = bubble.style.display = 'none'; closeSide(true); document.getElementById('tourBtn').focus() }
  function showStep() {
    clearTimeout(tourT); cancelAnimationFrame(tourRaf)
    const st = TOUR[tourI]
    if (st.tab && S.tab !== st.tab) { S.tab = st.tab; renderPage() }
    st.open ? openSide() : closeSide(true)
    const el = document.querySelector(st.sel)
    if (!el) return next()
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' })
    setTimeout(() => {
      const r = el.getBoundingClientRect(), p = 8
      Object.assign(ring.style, { display: 'block', left: r.left - p + 'px', top: r.top - p + 'px', width: r.width + 2 * p + 'px', height: r.height + 2 * p + 'px' })
      bubble.innerHTML = `<h4 id="bubbleTitle">${st.title}</h4><p>${st.text}</p><div class="tprog"><i id="tprog"></i></div><div class="tour-ctl"><span class="count">${tourI + 1} of ${TOUR.length}</span>
        <button class="tbtn" id="tBack" aria-label="Back" ${tourI ? '' : 'disabled'}>${ico(I.back, 14)}</button>
        <button class="tbtn" id="tPause">${ico(tourPaused ? I.play : I.pause, 14)}${tourPaused ? 'Play' : 'Pause'}</button>
        <button class="tbtn p" id="tNext">${tourI === TOUR.length - 1 ? 'Finish' : 'Next'}${ico(I.next, 14)}</button>
        <button class="tbtn" id="tClose" aria-label="Close the tour">${ico(I.x, 14)}</button></div>`
      bubble.style.display = 'block'
      const bw = bubble.offsetWidth, bh = bubble.offsetHeight
      let top = r.bottom + 18, left = Math.min(Math.max(12, r.left), innerWidth - bw - 12)
      if (top + bh > innerHeight - 12) top = r.top - bh - 18
      if (top < 12) { top = Math.min(innerHeight - bh - 12, r.top + 20); left = Math.min(innerWidth - bw - 12, r.right + 18) }
      bubble.style.top = top + 'px'; bubble.style.left = left + 'px'
      tBack.onclick = () => { tourI = Math.max(0, tourI - 1); showStep() }
      tNext.onclick = next; tClose.onclick = stopTour
      tPause.onclick = () => { tourPaused = !tourPaused; showStep() }
      if (!tourPaused) { tourStart = performance.now(); const pr = document.getElementById('tprog'); const tick = (t) => { const k = Math.min(1, (t - tourStart) / STEP_MS); pr.style.width = k * 100 + '%'; if (k < 1) tourRaf = requestAnimationFrame(tick) }; tourRaf = requestAnimationFrame(tick); tourT = setTimeout(next, STEP_MS) }
    }, reduced ? 50 : 450)
  }
  function next() { if (tourI >= TOUR.length - 1) return stopTour(); tourI++; showStep() }
  document.getElementById('tourBtn').addEventListener('click', (e) => { e.stopPropagation(); startTour() })
  listen(document, 'click', (e) => { if (tourOn && !bubble.contains(e.target) && !e.target.closest('#tourBtn')) stopTour() }, true)
  
  // ---------- start ----------
  const setAsof = () => (document.getElementById('asof').textContent = `${opts.sampleCount ? 'Includes sample data · ' : ''}Live at ${clock(NOW)}`)
  setAsof()
  let rT; listen(window, 'resize', () => { clearTimeout(rT); rT = setTimeout(() => { (MORE_OPEN.has(S.tab) ? idsFor(S.tab) : mainFor(S.tab)).forEach(drawCard) }, 200) })
  renderAll()

  return {
    // Opens a page (the Yard map, for a replay asked for from Shipping's Records).
    goTab(id) { if (TABS.some((t) => t.id === id) && S.tab !== id) { S.tab = id; renderPage() } },
    update(next, nextOpts = opts) {
      const wasLast = S.to === LAST, span = dayCount(S.from, S.to), wasDefault = S.from === DEFAULT_FROM && S.to === LAST
      RAW = next; opts = nextOpts; derive()
      if (wasLast) { S.to = LAST; S.from = addDays(LAST, -(span - 1)) }
      if (S.from < FIRST) S.from = FIRST
      if (S.to > LAST || S.to < FIRST) S.to = LAST
      DEFAULT_FROM = FIRST > addDays(LAST, -13) ? FIRST : addDays(LAST, -13)
      if (wasDefault) { S.from = DEFAULT_FROM; S.to = LAST }
      wo.classList.add('quiet')
      setAsof(); renderAll()
    },
    destroy() {
      clearTimeout(tourT); cancelAnimationFrame(tourRaf); clearTimeout(rT); clearTimeout(hideT)
      offs.forEach((f) => f())
      if (big.open) big.close()
      host.innerHTML = ''
    },
  }
}
