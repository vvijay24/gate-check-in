// The Overview tab: carrier waiting charges, built from the approved mockup (overview/waiting/engine.js).
// This component turns the gate-log entries into one row per truck visit and hands them to the page,
// which then draws itself; it refreshes every minute and whenever an entry changes.
// The Yard map page is the 3D yard (YardPlayer), drawn by React into the slot the page leaves for it.
// `replayRequest` ({ day, key }, from Shipping's Records): open the Yard map replaying that day.
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import YardPlayer from './YardPlayer'
import { mountWaitingOverview } from '../overview/waiting/engine'
import { buildRows } from '../overview/waiting/rows'
import { Icon } from '../icons'
import * as ui from '../ui'

export default function WaitingOverview({ entries, sampleCount = 0, onLoadSample, onRemoveSample, onEdit, onCheckOut, replayRequest, onReplayHandled }) {
  const [yardEl, setYardEl] = useState(null)
  const [replay, setReplay] = useState(null)
  const host = useRef(null)
  const page = useRef(null)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(t)
  }, [])

  const rows = useMemo(() => buildRows(entries, now), [entries, now])
  const data = useMemo(() => ({ now, rows }), [now, rows])
  const opts = useMemo(
    () => ({
      sampleCount,
      onYard: setYardEl,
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
      setYardEl(null)
    }
  }, [empty])
  // A replay asked for from Shipping: open the Yard map with that day.
  useEffect(() => {
    if (!replayRequest?.day) return
    setReplay(replayRequest)
    page.current?.goTab('yardmap')
    onReplayHandled?.()
    // Only when a new replay is asked for.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replayRequest?.key, empty])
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
  return (
    <>
      <div ref={host} />
      {yardEl &&
        createPortal(
          <div className={ui.card + ' p-4 sm:p-5'}>
            <YardPlayer entries={entries} onEdit={onEdit} onCheckOut={onCheckOut} replay={replay} />
          </div>,
          yardEl,
        )}
    </>
  )
}
