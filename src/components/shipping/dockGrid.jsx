import * as ui from '../../ui'
import { Icon } from '../../icons'
import { clock12, clockTime, departureMs, duration, minutesLate } from '../../time'
import { DOCKS } from '../../yard'
import { isDrop } from '../../metrics'
import { STAGES } from '../../stages'
import { detentionClockStart } from '../../detention'
import { DETENTION } from '../../turnaround/targets'
import { dockKey, occupiedDocks } from '../AssignDock'
import { TEMP_MAX_F, dropPickupMs } from './alerts'
import { FoldButton, usePanel } from './collapse'

// Shipping → Live board: the docks as a grid of compact cards (four across on a desk, two on a phone). Each busy
// dock: its number, PICKUP or DROP, the load and trailer, how much is loaded, and one status line. An
// empty dock shows the load the line-up gives it next, with Assign. Tapping a busy card opens the load in
// P8 (p8.jsx).

const MIN = 60000
const FREE_MS = DETENTION.freeMin * MIN
// Free time this short is amber (minutes).
const AT_RISK_MIN = 30

// About how much is on the trailer, 0–100. SAMPLE estimate until the dock counts pallets as it loads: the
// time since loading started against the top of the loading target, never 100 before "Loading finished".
export function loadedPct(e, now) {
  if (e.loadFinishedAt) return 100
  if (!e.loadStartedAt) return 0
  return Math.max(1, Math.min(95, Math.round(((now - e.loadStartedAt) / (STAGES.load.max * MIN)) * 100)))
}

// A pickup's free time: { left (ms, below 0 when over), counts } or null for a drop. `counts` is false
// when the truck came more than 15 minutes late (free time doesn't apply).
export function freeTime(e, now) {
  if (isDrop(e)) return null
  // The clock stops when the truck checks out at the gate.
  const end = e.timeOut ? departureMs(e) : now
  return { left: FREE_MS - (end - detentionClockStart(e)), counts: (minutesLate(e) ?? 0) <= DETENTION.lateGraceMin }
}

// Free time as a short phrase for a card: "22 min left" / "18m past free time", or null when it doesn't apply.
function freeWords(ft) {
  if (!ft?.counts) return null
  return ft.left > 0 ? `${Math.ceil(ft.left / MIN)} min left` : `${duration(-ft.left)} past free time`
}

// The one status line for a load at a dock, and its tone: { text, tone: 'red' | 'amber' | 'ok' | null,
// stage, qaHold, detention, atRisk }. Inspection comes first (it decides what happens next), then the clock.
// A box warmer than 40 °F is a QA hold too.
export function loadStatus(e, now, schedule = []) {
  const insp = e.loadingInspection
  const ft = freeTime(e, now)
  const detention = !!(ft?.counts && ft.left <= 0)
  const atRisk = !!(ft?.counts && ft.left > 0 && ft.left <= AT_RISK_MIN * MIN)
  const box = e.loadSheet?.boxTemp
  const warm = box != null && box > TEMP_MAX_F
  // QA hold: the load failed its inspection, the box is too warm, or Shipping logged that it's waiting for QA / USDA.
  const qaHold = !!(insp?.result !== 'Pass' && (insp?.result === 'Fail' || warm || (e.loadFinishedAt && e.delayReason?.id === 'qa')))
  const base = { qaHold, detention, atRisk }
  if (e.timeOut) return { ...base, detention: false, atRisk: false, stage: 'shipped', text: `Shipped · left ${clock12(e.timeOut)}`, tone: 'ok' }
  if (e.release?.releasedAt) return { ...base, stage: 'done', text: 'Released · going to the gate', tone: 'ok' }
  if (insp?.result === 'Pass') return { ...base, stage: insp.sealApplied ? 'done' : 'noseal', text: insp.sealApplied ? 'Sealed · ready to release' : 'Passed · no seal number yet', tone: insp.sealApplied ? 'ok' : 'red' }
  if (qaHold) return { ...base, stage: 'hold', text: warm ? `QA hold · ${box} °F` : 'QA hold', tone: 'red' }
  const left = freeWords(ft)
  if (e.loadFinishedAt) return { ...base, stage: 'check', text: left ? `QA check · ${left}` : 'QA check', tone: detention ? 'red' : atRisk ? 'amber' : null }
  if (isDrop(e)) {
    const by = dropPickupMs(e, schedule)
    return { ...base, stage: 'loading', text: by ? `Ready by ${clockTime(by)}` : 'No pickup time booked yet', tone: null }
  }
  if (!ft.counts) return { ...base, stage: 'loading', text: 'Arrived late · no free time', tone: null }
  if (detention) return { ...base, stage: 'loading', text: left, tone: 'red' }
  return { ...base, stage: 'loading', text: `${Math.ceil(ft.left / MIN)} min free time left`, tone: atRisk ? 'amber' : null }
}

// The tag in the corner: plain coloured capitals, as in the layout.
const TAG = { PICKUP: 'bg-pickup-soft text-pickup', DROP: 'bg-drop/10 text-drop', EMPTY: 'bg-field text-muted' }
const Tag = ({ kind }) => <span className={'shrink-0 rounded-full px-2 text-[11px] leading-5 font-bold tracking-wide ' + TAG[kind]}>{kind}</span>
const TONE_TEXT = { red: 'text-danger font-semibold', amber: 'text-warn-ink font-semibold', ok: 'text-ok font-semibold' }
// Bar colour follows the stage: loading blue, QA check amber, sealed green, QA hold red.
const BAR = { loading: 'bg-chart-live', check: 'bg-warn-edge', noseal: 'bg-ok', done: 'bg-ok', hold: 'bg-danger' }

function Bar({ pct, stage }) {
  return (
    <span className="mt-0.5 block h-1.5 overflow-hidden rounded-full bg-field" aria-hidden="true">
      {pct > 0 && <span className={'block h-full rounded-full ' + (BAR[stage] ?? 'bg-chart-live')} style={{ width: `${pct}%` }} />}
    </span>
  )
}

const CARD = 'grid content-start gap-1 rounded-xl bg-panel px-3 py-2.5 text-left shadow-card'
const LIFT = ' transition-[transform,box-shadow,background-color] duration-150 ease-out hover:-translate-y-0.5 hover:shadow-raised'

function BusyCard({ d, e, now, schedule, onOpen, selected }) {
  const st = loadStatus(e, now, schedule)
  const pct = loadedPct(e, now)
  // While loading, the line starts with how much is on: "60% · 22 min left", "35% · ready by 12:00".
  const left = freeWords(freeTime(e, now))
  const line =
    st.stage !== 'loading'
      ? st.text
      : `${pct ? `${pct}%` : 'Not loading yet'} · ${isDrop(e) ? st.text.replace(/^Ready by/, 'ready by').replace(/^No pickup time booked yet/, 'no pickup booked') : (left ?? 'arrived late, no free time')}`
  // Red for detention or a QA hold; amber when free time is under 30 minutes.
  const edge = st.detention || st.qaHold ? 'border-2 border-danger' : st.atRisk ? 'border-2 border-warn-edge/70' : 'border border-hair'
  return (
    <button
      type="button"
      onClick={() => onOpen(e.id)}
      aria-pressed={selected}
      aria-label={`Dock ${d}: ${isDrop(e) ? 'drop' : 'pickup'} ${e.pickupNumber || ''}, trailer ${e.trailerNumber}, ${e.customerPickupFor ? `for ${e.customerPickupFor}, ` : ''}${line}. Open the load.`}
      className={CARD + LIFT + ' cursor-pointer ' + edge + (selected ? ' bg-signal-tint shadow-raised ring-2 ring-signal ring-offset-2' : '')}
    >
      <span className="flex items-start justify-between gap-2">
        <b className="text-[15px] whitespace-nowrap">Dock {d}</b>
        <Tag kind={isDrop(e) ? 'DROP' : 'PICKUP'} />
      </span>
      <span className="text-[13px] text-muted">
        <span className="code font-semibold text-ink">{e.pickupNumber || '—'}</span> <span className="whitespace-nowrap">· TRL&nbsp;{e.trailerNumber}</span>
      </span>
      <span className="truncate text-[12.5px] text-muted">{e.customerPickupFor || 'No customer on the order'}</span>
      <Bar pct={pct} stage={st.stage} />
      <span className={'text-[13px] leading-snug ' + (TONE_TEXT[st.tone] ?? 'text-ink')}>{line}</span>
    </button>
  )
}

function EmptyCard({ d, next, onAssignDock }) {
  const when = next?.appointmentTime ? `${isDrop(next) ? 'Drop' : 'Pickup'} at ${clock12(next.appointmentTime)}` : next ? `${isDrop(next) ? 'Drop' : 'Pickup'} · on site now` : null
  return (
    <div className={CARD + ' border border-dashed border-line/70 bg-panel/80'}>
      <span className="flex items-start justify-between gap-2">
        <b className="text-[15px] whitespace-nowrap">Dock {d}</b>
        <Tag kind="EMPTY" />
      </span>
      {next ? (
        <>
          <span className="text-[13px] text-muted">
            Next: <span className="code font-semibold text-ink">{next.pickupNumber || '—'}</span> <span className="whitespace-nowrap">· TRL&nbsp;{next.trailerNumber}</span>
          </span>
          {next.customerPickupFor && <span className="truncate text-[12.5px] text-muted">{next.customerPickupFor}</span>}
          <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="text-[13px] whitespace-nowrap text-muted">{when}</span>
            <button type="button" onClick={() => onAssignDock(next.id, d)} aria-label={`Assign trailer ${next.trailerNumber} to Dock ${d}`} className={ui.btnSmall + ' shrink-0 px-3 text-[14px]'}>
              Assign
            </button>
          </span>
        </>
      ) : (
        <>
          <span className="text-[13px] text-muted">No load ready for it yet.</span>
        </>
      )}
    </div>
  )
}
export function DockGrid({ entries, now, plan, schedule, onAssignDock, onOpen, selectedId }) {
  const [open, toggle] = usePanel('docks')
  const busy = occupiedDocks(entries)
  const free = DOCKS.length - busy.size
  return (
    <section aria-labelledby="dock-grid-title" className="@container min-w-0 overflow-hidden rounded-xl border border-hair bg-panel shadow-card">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
        <h3 id="dock-grid-title" className="text-[17px] font-bold">
          Docks
        </h3>
        <span className="text-[14px] text-muted">
          {free ? <b className="font-semibold text-ok">{free} free</b> : `All ${DOCKS.length} busy`}
          {free ? ` · ${busy.size} busy` : ''}
        </span>
        <span className="ml-auto text-[13px] text-muted max-sm:hidden"><b className="font-bold text-pickup">PICKUP</b> driver waiting · <b className="font-bold text-drop">DROP</b> no driver</span>
        <FoldButton open={open} onToggle={toggle} name="Docks" controls="dock-grid-body" className="max-sm:ml-auto" />
      </div>
      <ol id="dock-grid-body" hidden={!open} className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2.5 border-t border-hair bg-field/60 p-3 @[540px]:grid-cols-[repeat(3,minmax(0,1fr))] @[740px]:grid-cols-[repeat(4,minmax(0,1fr))]">
        {DOCKS.map((d) => {
          const e = busy.get(dockKey(d))
          return (
            <li key={d} className="grid min-w-0">
              {e ? (
                <BusyCard d={d} e={e} now={now} schedule={schedule} onOpen={onOpen} selected={e.id === selectedId} />
              ) : (
                <EmptyCard d={d} next={plan.next.get(dockKey(d))} onAssignDock={onAssignDock} />
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
