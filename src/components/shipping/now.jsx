import { useLayoutEffect, useRef, useState } from 'react'
import { AlertsPanel } from './alerts'
import { GateActivity } from './gateFeed'
import { DockGrid } from './dockGrid'
import { TodayLoads } from './todayLoads'
import { TodaysNumbers } from './numbers'
import { ComingUpToday } from './comingUp'

// Shipping → Live board: "Today's numbers" (numbers.jsx) across the top; "Alerts · act now" (alerts.jsx),
// the dock cards (dockGrid.jsx) and "Today's loads" (todayLoads.jsx) on the left; Gate activity (gateFeed.jsx)
// and "Coming up today" (comingUp.jsx) on the right.

// A customer picking up with its own truck books under the carrier "Pickup".
export const carrierOf = (a) => (a.carrier === 'Pickup' ? `${a.customer} (own truck)` : a.carrier)

// ---------------------------------------------------------------- The section
// The Live board: Today's numbers across the top; Alerts · act now, the dock cards and Today's loads on the
// left; Gate activity and Coming up today on the right. A folded panel keeps only its header, so the one under it
// moves up.
// The Selected load panel (p8.jsx) is 460px wide on the right of the screen. Measure where the board ends and pad it so nothing sits
// under the panel. On a narrow screen (under 600px left beside the panel) it simply covers the page.
export const P8_WIDTH = 460
function useP8Room(open) {
  const ref = useRef(null)
  const [pad, setPad] = useState(0)
  useLayoutEffect(() => {
    if (!open) return setPad(0)
    const measure = () => {
      const el = ref.current
      if (!el) return
      const edge = document.documentElement.clientWidth - P8_WIDTH - 16
      setPad(edge < 600 ? 0 : Math.max(0, Math.ceil(el.getBoundingClientRect().right - edge)))
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [open])
  return { ref, pad }
}

export function NowSection({ entries, schedule, now, onCall, calls, onBook, onReschedule, onCancelBooking, onAssignDock, onDelayReason, onOpenLoad, openLoadId, alerts, plan }) {
  // While a load is open in the Selected load panel (460px panel on the right), the board makes room for it on a laptop or
  // desk: it moves left by as much as the panel would cover, and Coming up today / Gate activity go underneath.
  const side = !!openLoadId
  const room = useP8Room(side)
  // Today's loads filter: its own chips, or a tap on a stage in Today's numbers (which also scrolls to it).
  const [loadFilter, setLoadFilter] = useState('all')
  const [jump, setJump] = useState(0)
  const showStage = (id) => {
    setLoadFilter(id)
    setJump((n) => n + 1)
  }
  return (
    <div ref={room.ref} style={{ paddingRight: room.pad }} className="grid grid-cols-[minmax(0,1fr)] gap-5 transition-[padding] duration-200 ease-out">
      <TodaysNumbers entries={entries} schedule={schedule} now={now} onStage={showStage} onOpen={onOpenLoad} />
      {/* Coming up today and Gate activity sit beside the alerts and docks only on wide screens (1440px+); on a
          laptop they go side by side underneath, so the action buttons are never cut off. */}
      <div className={'grid items-start gap-5 ' + (side ? '' : 'min-[1440px]:grid-cols-[minmax(0,1fr)_360px]')}>
        <div className="grid min-w-0 gap-5">
          <AlertsPanel alerts={alerts} now={now} onCall={onCall} onAssignDock={onAssignDock} onDelayReason={onDelayReason} />
          <DockGrid entries={entries} now={now} plan={plan} schedule={schedule} onAssignDock={onAssignDock} onOpen={onOpenLoad} selectedId={openLoadId} />
          <TodayLoads entries={entries} schedule={schedule} now={now} onOpen={onOpenLoad} selectedId={openLoadId} filter={loadFilter} onFilter={setLoadFilter} jump={jump} />
        </div>
        <div className={'grid min-w-0 items-start gap-5 ' + (side ? 'md:grid-cols-2' : 'md:max-[1439px]:grid-cols-2')}>
          <GateActivity entries={entries} now={now} />
          <ComingUpToday
            entries={entries}
            schedule={schedule}
            now={now}
            calls={calls}
            onBook={onBook}
            onOpen={onOpenLoad}
            onCall={onCall}
            onReschedule={onReschedule}
            onCancelBooking={onCancelBooking}
            onSeeAll={() => showStage('notArrived')}
            selectedId={openLoadId}
          />
        </div>
      </div>
    </div>
  )
}
