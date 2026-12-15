import * as ui from '../../ui'
import { Icon } from '../../icons'
import CardHead from '../CardHead'
import { clockTime } from '../../time'

// Building blocks shared by the Shipping sections: the section title row, number tiles, cards, simple
// bar charts (always with their numbers written beside them, so no chart needs colour or hover alone),
// the Today / 7 days / 30 days switch and the link that opens the same view in Insights.

// Title row of a section: serif title, one line on what it is, and controls on the right.
export function SectionHead({ title, sub, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div className="min-w-0">
        {title && <h2 className="font-display text-[26px] leading-tight font-bold">{title}</h2>}
        {sub && <p className={(title ? 'mt-1 ' : '') + 'max-w-[760px] text-[15px] text-muted'}>{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

// A Shipping section's title: its sidebar name, one status line under it, and "Live, 2:30 PM" on the
// right, with any controls beside that.
export function PageTitle({ title, line, now, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div className="min-w-0">
        <h2 className="font-display text-[26px] leading-tight font-bold">{title}</h2>
        {line && <p className="mt-1 max-w-[820px] text-[15px] text-muted">{line}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {children}
        {now != null && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ok-soft px-2.5 py-1 text-[13px] font-bold text-ok">
            <i className="inline-block size-1.5 rounded-full bg-ok" aria-hidden="true" />
            Live, {clockTime(now)}
          </span>
        )}
      </div>
    </div>
  )
}

// The top of every Shipping section (desk mode, from the Shipping mockup): "Shipping / Live board" above a
// big title that says the situation ("17 things need action"), an optional line under it, the Live pill
// and the order search on the right, then the sections as underline tabs with their counts.
// `tabs`: [{ id, label, count?, tone?: 'danger' | 'warn', words? }].
export function ShipHeader({ crumb, title, line, now, search, tabs, current, onTab }) {
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <p className="text-[13px] text-muted">{crumb}</p>
          <h2 className="font-display text-[30px] leading-tight font-bold">{title}</h2>
          {line && <p className="mt-1 max-w-[820px] text-[15px] text-muted">{line}</p>}
        </div>
        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
          {now != null && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-ok/30 bg-ok-soft px-2 py-0.5 text-[13px] font-semibold text-ok">
              <i className="inline-block size-1.5 rounded-full bg-ok" aria-hidden="true" />
              Live, {clockTime(now)}
            </span>
          )}
          {search}
          {/* The Shipping chat opens from here, so no floating bubble sits over the rows. */}
          <button type="button" onClick={() => window.dispatchEvent(new Event('open-messages'))} className={ui.btnSmall + ' no-print'}>
            <Icon name="messages" size={18} />
            Chat
          </button>
        </div>
      </div>
      {/* On wide screens the side panel lists the sections, so these tabs show only on smaller screens. */}
      <nav aria-label="Shipping sections" className="no-print no-scrollbar flex gap-6 overflow-x-auto overflow-y-hidden border-b border-hair lg:hidden">
        {tabs.map((t) => {
          const on = t.id === current
          return (
            <button
              key={t.id}
              type="button"
              aria-current={on ? 'page' : undefined}
              onClick={() => onTab(t.id)}
              className={
                '-mb-px inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 border-b-2 text-[15px] whitespace-nowrap transition-colors duration-150 ' +
                (on ? 'border-signal font-semibold text-ink' : 'border-transparent text-muted hover:text-ink')
              }
            >
              {t.label}
              {t.count > 0 && (
                <span
                  className={
                    'code rounded-md border px-1.5 text-[12px] leading-[18px] ' +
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
    </div>
  )
}

// "Show as table" under a chart: the same numbers as a plain table. `head`: column names (an object
// { label, right } for a number column); `rows`: arrays of cells.
export function ShowTable({ head, rows, className = '' }) {
  return (
    <details className={'text-[14px] ' + className}>
      <summary className="flex min-h-11 w-fit cursor-pointer items-center font-semibold text-signal">Show as table</summary>
      <div className="relative overflow-x-auto rounded-xl border border-hair">
        <table className={ui.table}>
          <thead>
            <tr>
              {head.map((h, i) => (
                <th key={i} className={ui.th + (h?.right ? ui.num : '')}>
                  {h?.label ?? h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className={ui.tr}>
                {r.map((c, j) => (
                  <td key={j} className={ui.tdTight + (head[j]?.right ? ui.num : '')}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

// "1,750 cases", "1 case".
export const cases = (n) => `${Math.round(n ?? 0).toLocaleString()} case${Math.round(n ?? 0) === 1 ? '' : 's'}`

export function LivePill() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-ok-soft px-2.5 py-0.5 text-[12px] font-bold text-ok">
      <i className="inline-block size-1.5 rounded-full bg-ok" />
      Live
    </span>
  )
}

// A number tile, calm by default: a white card with a navy icon. `tone` bad | warn colours only the
// number when it needs attention. `change`: a short line on the change against the previous period.
export function Tile({ icon, label, value, note, tone, change }) {
  const num = { bad: 'text-danger', warn: 'text-warn-ink' }[tone] ?? ''
  return (
    <div className="grid grid-cols-[44px_minmax(0,1fr)] items-center gap-x-3 gap-y-1 rounded-2xl border border-hair bg-panel px-4 py-3.5 shadow-card">
      <span className="row-span-2 grid size-11 place-items-center rounded-[14px] bg-signal-tint text-signal">
        <Icon name={icon} size={22} />
      </span>
      <span className="text-[13px] leading-tight font-semibold text-muted">{label}</span>
      <span className={'font-display text-[28px] leading-none font-bold tabular-nums ' + num}>{value}</span>
      <span className="col-span-2 mt-1.5 border-t border-hair pt-2 text-[13px] text-muted">
        {note}
        {change && <span className="block font-semibold text-ink">{change}</span>}
      </span>
    </div>
  )
}

export const Tiles = ({ children }) => <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">{children}</div>

// A card with the tinted header strip.
export function Card({ icon, title, sub, right, className = '', children }) {
  return (
    <section className={ui.card + ' min-w-0 overflow-hidden ' + className}>
      <CardHead icon={icon} title={title} sub={sub} as="h3" size="text-[19px]">
        {right}
      </CardHead>
      {children}
    </section>
  )
}

export const Empty = ({ children }) => (
  <p className="flex items-start gap-2 px-5 py-6 text-muted">
    <Icon name="info" size={18} className="mt-0.5" />
    {children}
  </p>
)

// A table inside a card that scrolls sideways on small screens instead of squeezing.
export function Table({ head, minWidth = 640, children }) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full border-collapse text-left text-[14px]" style={{ minWidth }}>
        <thead className="bg-field text-[13px] font-semibold text-muted">
          <tr>
            {head.map((h, i) => (
              <th key={i} className={ui.th + (typeof h === 'object' && h?.right ? ' text-right' : '')}>
                {typeof h === 'object' ? h.label : h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-hair">{children}</tbody>
      </table>
    </div>
  )
}
export const Td = ({ right, strong, className = '', children, ...rest }) => (
  <td className={ui.td + (right ? ' text-right tabular-nums' : '') + (strong ? ' font-semibold' : '') + ' ' + className} {...rest}>
    {children}
  </td>
)

// Horizontal bars: one row per item with its label and value written out. `rows`: [{ label, value,
// text, color }]; `max` scales the bars (default: the biggest value).
export function HBars({ rows, max, color = 'var(--color-chart-live)', labelWidth = 140 }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value ?? 0))
  return (
    <ul className="grid gap-2.5" role="list">
      {rows.map((r) => (
        <li key={r.label} className="grid items-center gap-3 text-[14px]" style={{ gridTemplateColumns: `${labelWidth}px minmax(0,1fr) auto` }}>
          <span className="truncate" title={r.label}>
            {r.label}
          </span>
          <span className="h-3 overflow-hidden rounded-full bg-field" aria-hidden="true">
            <span className="block h-full rounded-full" style={{ width: `${Math.max(2, ((r.value ?? 0) / top) * 100)}%`, background: r.color ?? color }} />
          </span>
          <b className="text-right tabular-nums">{r.text ?? r.value}</b>
        </li>
      ))}
    </ul>
  )
}

// Vertical bars with a label under each and the value above. `band`: [lo, hi] shaded target range.
// `rows`: [{ key, label, value, text, color, title }].
export function VBars({ rows, height = 150, band, color = 'var(--color-chart-live)', label }) {
  const top = Math.max(1, ...rows.map((r) => r.value ?? 0), band ? band[1] * 1.15 : 0)
  const y = (v) => (v / top) * 100
  return (
    <figure className="m-0" aria-label={label}>
      <div className="relative flex items-end gap-1.5 border-b border-line px-1" style={{ height }}>
        {band && (
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bg-ok-soft"
            style={{ bottom: `${y(band[0])}%`, height: `${y(band[1]) - y(band[0])}%` }}
          />
        )}
        {rows.map((r) => (
          <div key={r.key ?? r.label} className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end" title={r.title}>
            <span className="mb-0.5 text-[11.5px] font-semibold tabular-nums text-muted">{r.text ?? (r.value ? Math.round(r.value) : '')}</span>
            <span className="block w-full max-w-10 rounded-t-md" style={{ height: `${y(r.value ?? 0)}%`, background: r.color ?? color }} />
          </div>
        ))}
      </div>
      <div className="flex gap-1.5 px-1 pt-1 text-[11.5px] text-muted" aria-hidden="true">
        {rows.map((r) => (
          <span key={r.key ?? r.label} className="min-w-0 flex-1 truncate text-center">
            {r.label}
          </span>
        ))}
      </div>
    </figure>
  )
}

// Today / 7 days / 30 days.
export const RANGES = [
  { id: 1, label: 'Today' },
  { id: 7, label: '7 days' },
  { id: 30, label: '30 days' },
]
export function RangeSwitch({ value, onChange }) {
  return (
    <div role="group" aria-label="Range" className="flex gap-1 rounded-xl border border-hair bg-panel p-1 shadow-card">
      {RANGES.map((r) => (
        <button
          key={r.id}
          type="button"
          aria-pressed={value === r.id}
          onClick={() => onChange(r.id)}
          className={
            'min-h-11 cursor-pointer rounded-lg px-3 text-[14px] font-semibold transition-colors duration-150 ' +
            (value === r.id ? 'bg-signal text-signal-ink shadow-card' : 'text-ink hover:bg-signal-tint')
          }
        >
          {r.label}
        </button>
      ))}
    </div>
  )
}

// Opens the same view in Insights, with its full history and filters.
export function InsightsLink({ onOpen, section, children = 'Open in Insights' }) {
  return (
    <button type="button" onClick={() => onOpen(section)} className={ui.btnSmall + ' no-print'}>
      <Icon name="external" size={18} />
      {children}
    </button>
  )
}

// Grey legend chips under a chart.
export function Keys({ items }) {
  return (
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-muted">
      {items.map(([name, color]) => (
        <span key={name} className="inline-flex items-center gap-1.5">
          <i className="inline-block size-2.5 rounded-[3px]" style={{ background: color }} aria-hidden="true" />
          {name}
        </span>
      ))}
    </div>
  )
}

// Tabs inside a section (Docks: Schedule · Loading · Inspection; Partners: Customers · Carriers ·
// Detention). `tabs`: [{ id, label, icon, badge, warn }].
export function SubTabs({ label, tabs, value, onChange }) {
  return (
    <div role="tablist" aria-label={label} className="no-print no-scrollbar flex gap-1 overflow-x-auto rounded-2xl border border-hair bg-panel p-1.5 shadow-card">
      {tabs.map((t) => {
        const on = value === t.id
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.id)}
            className={
              'inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-xl px-4 font-display text-[15px] font-bold whitespace-nowrap transition-colors duration-150 ' +
              (on ? 'bg-signal text-signal-ink shadow-card' : 'text-muted hover:bg-signal-tint hover:text-ink')
            }
          >
            <Icon name={t.icon} size={18} />
            {t.label}
            {t.badge != null && (
              <span className={'rounded-full px-1.5 font-body text-[12px] font-bold tabular-nums ' + (t.warn ? 'bg-warn text-warn-ink' : on ? 'bg-panel/25' : 'bg-signal-soft text-signal')}>{t.badge}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}
