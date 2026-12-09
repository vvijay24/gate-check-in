// The Overview tab: carrier waiting charges, built from the approved mockup (overview/waiting/engine.js).
// This component turns the gate-log entries into one row per truck visit and hands them to the page,
// which then draws itself; it refreshes every minute and whenever an entry changes.
import { useEffect, useMemo, useRef, useState } from 'react'
import { mountWaitingOverview } from '../overview/waiting/engine'
import { buildRows } from '../overview/waiting/rows'
import manual from '../turnaround/sample-manual-week.json'
import { Icon } from '../icons'
import * as ui from '../ui'

export default function WaitingOverview({ entries, sampleCount = 0, onLoadSample, onRemoveSample }) {
  const host = useRef(null)
  const page = useRef(null)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(t)
  }, [])

  const data = useMemo(() => ({ now, rows: buildRows(entries, now), manual }), [entries, now])
  const opts = useMemo(
    () => ({
      sampleCount,
      onRemoveSample: onRemoveSample && (() => window.confirm('Remove the sample visits and sample bookings?') && onRemoveSample()),
    }),
    [sampleCount, onRemoveSample],
  )
  const empty = data.rows.length === 0

  // Mount once there is something to show; later changes only update the page, so the chosen page,
  // filters and open panels stay as they are.
  const latest = useRef({ data, opts })
  latest.current = { data, opts }
  useEffect(() => {
    if (empty || !host.current) return undefined
    page.current = mountWaitingOverview(host.current, latest.current.data, latest.current.opts)
    return () => {
      page.current?.destroy()
      page.current = null
    }
  }, [empty])
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    page.current?.update(data, opts)
  }, [data, opts])

  if (empty) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-5">
        <div className={ui.card + ' flex flex-col items-start gap-4 p-6'}>
          <div className="flex items-start gap-3">
            <Icon name="info" className="mt-0.5 text-muted" />
            <div>
              <h2 className="font-display text-[20px] font-bold">Nothing to show yet</h2>
              <p className="mt-1 text-muted">
                The Overview counts waiting charges from trucks checked in at the gate. Trucks show up here once the
                first one is checked in, or load the sample data to see how the page works.
              </p>
            </div>
          </div>
          {onLoadSample && (
            <button type="button" onClick={onLoadSample} className={ui.btnSmallPrimary}>
              <Icon name="data" size={18} />
              Load sample data
            </button>
          )}
        </div>
      </div>
    )
  }
  return <div ref={host} />
}
