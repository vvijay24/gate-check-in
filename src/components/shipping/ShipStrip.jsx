import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import * as ui from '../../ui'
import { Icon } from '../../icons'
import { useGateSynced } from '../../gateHeartbeat'

// The top of Shipping, in two parts:
// - ShipHeadInfo: today's date, a large clock (updates on the minute), the clerk and the guard shack sync
//   badge, in the app header's top row (App gives it #ship-head-slot). That row is the same height on every
//   page, so the main tabs stay in the same place.
// - ShipTabs: the Shipping sections as underline tabs on the page (the open one underlined) and
//   "+ New appointment" on the right.

// SAMPLE: no clerk on duty yet, so a fixed name for now.
const CLERK = 'J. Ramirez'

function useMinuteClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let t
    // Ticks on the minute, so the clock never shows a minute late.
    const tick = () => {
      setNow(new Date())
      t = setTimeout(tick, 60000 - (Date.now() % 60000) + 50)
    }
    t = setTimeout(tick, 60000 - (Date.now() % 60000) + 50)
    return () => clearTimeout(t)
  }, [])
  return now
}

function SyncBadge() {
  const synced = useGateSynced()
  return (
    <span
      role="status"
      className={
        'inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-bold whitespace-nowrap ' +
        (synced ? 'bg-ok-soft text-ok' : 'bg-warn text-warn-ink')
      }
    >
      <Icon name={synced ? 'synced' : 'syncLost'} size={15} />
      {/* On phones the badge keeps its first word only, so the row fits on one line. */}
      {synced ? (
        <>
          Live<span className="max-sm:sr-only"> · guard shack synced</span>
        </>
      ) : (
        'Reconnecting'
      )}
    </span>
  )
}

export function ShipHeadInfo() {
  const now = useMinuteClock()
  const [slot, setSlot] = useState(null)
  useEffect(() => setSlot(document.getElementById('ship-head-slot')), [])
  if (!slot) return null

  const date = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })
  const time = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

  return createPortal(
    <>
      <span className="shrink-0 text-[15px] font-semibold text-rail-text max-sm:hidden">{date}</span>
      <time dateTime={now.toISOString()} className="code shrink-0 text-[26px] leading-none font-bold text-signal-bright tabular-nums sm:text-[32px]">
        {time}
      </time>
      <span className="inline-flex shrink-0 items-center gap-1.5 text-[15px] text-rail-text max-md:hidden">
        <Icon name="clerk" size={17} />
        Clerk <b className="font-semibold text-white">{CLERK}</b>
      </span>
      <SyncBadge />
    </>,
    slot,
  )
}

// `tabs`: [{ id, label, icon, count?, tone?: 'danger' | 'warn', words? }].
export function ShipTabs({ tabs, current, onTab, onNew }) {
  return (
    <div className="no-print flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-hair">
      <nav aria-label="Shipping sections" className="no-scrollbar relative -mb-px flex min-w-0 gap-6 overflow-x-auto overflow-y-hidden">
        {tabs.map((t) => {
          const on = t.id === current
          return (
            <button
              key={t.id}
              type="button"
              aria-current={on ? 'page' : undefined}
              onClick={() => onTab(t.id)}
              className={
                'inline-flex min-h-12 shrink-0 cursor-pointer items-center gap-2 border-b-[3px] font-display text-[16px] whitespace-nowrap transition-colors duration-150 ' +
                (on ? 'border-signal font-bold text-ink' : 'border-transparent font-semibold text-muted hover:text-ink')
              }
            >
              <Icon name={t.icon} size={18} />
              {t.label}
              {t.count > 0 && (
                <span
                  className={
                    'code rounded-md border px-1.5 font-body text-[12px] leading-[18px] font-bold ' +
                    (t.tone === 'danger' ? 'border-danger/30 bg-danger-soft text-danger' : t.tone === 'warn' ? 'border-warn-edge/40 bg-warn text-warn-ink' : 'border-line text-muted')
                  }
                >
                  <span aria-hidden={t.words ? true : undefined}>{t.count}</span>
                  {t.words && <span className="sr-only">{t.words}</span>}
                </span>
              )}
            </button>
          )
        })}
      </nav>
      <button type="button" onClick={onNew} className={ui.btnSmallPrimary + ' mb-2'}>
        <Icon name="plus" size={18} />
        New appointment
      </button>
    </div>
  )
}
