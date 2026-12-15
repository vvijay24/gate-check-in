import { Icon } from '../icons'

// Desk mode's light side panel (Shipping, Overview): the page title, its sub-pages, then short blocks
// such as "Today in brief" or "Everyone on site" passed as children (use DeskBlock). It replaces the
// navy rails: navy stays only in the top header.
// On wide screens (lg) it is a sticky column; put it in a grid such as
// `lg:grid-cols-[220px_minmax(0,1fr)]`. On smaller screens the sub-pages become a row of chips and the
// blocks are hidden, since the page itself shows the same numbers.
// `items`: [{ id, label, icon?, count?, tone?: 'danger' | 'warn', words? }] (`words` reads the count
// aloud, e.g. "3 things need action"); `current`: the chosen id; `onPick(id)`.
// `wideOnly`: hide the whole panel below lg, for a page that shows its own section tabs there (Shipping).
export default function DeskPanel({ title, items = [], current, onPick, label, wideOnly = false, children }) {
  return (
    <aside
      aria-label={label ?? title}
      className={(wideOnly ? 'max-lg:hidden ' : '') + 'no-print lg:sticky lg:top-[calc(var(--header-h,114px)+16px)] lg:self-start lg:rounded-2xl lg:border lg:border-hair lg:bg-field lg:p-3'}
    >
      {title && <h2 className="hidden px-2 pt-1 pb-2 font-display text-[18px] leading-tight font-bold lg:block">{title}</h2>}
      {items.length > 0 && (
        <nav className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:pb-0">
          {items.map((it) => {
            const on = it.id === current
            return (
              <button
                key={it.id}
                type="button"
                aria-current={on ? 'page' : undefined}
                onClick={() => onPick?.(it.id)}
                className={
                  'flex min-h-11 flex-none cursor-pointer items-center gap-2.5 rounded-[10px] border px-3 text-left text-[15px] whitespace-nowrap transition-colors duration-150 lg:w-full ' +
                  (on
                    ? 'border-hair bg-panel font-bold text-ink shadow-card'
                    : 'border-transparent text-muted hover:bg-panel hover:text-ink max-lg:border-line max-lg:bg-panel')
                }
              >
                {it.icon && <Icon name={it.icon} size={18} className={on ? 'text-signal' : ''} />}
                <span className="flex-1">{it.label}</span>
                {it.count > 0 && (
                  <span
                    className={
                      'code inline-flex min-w-6 items-center justify-center rounded-full px-1.5 text-[13px] font-medium ' +
                      (it.tone === 'danger' ? 'bg-danger text-white' : it.tone === 'warn' ? 'bg-warn text-warn-ink' : 'text-muted')
                    }
                  >
                    <span aria-hidden={it.words ? true : undefined}>{it.count}</span>
                    {it.words && <span className="sr-only">{it.words}</span>}
                  </span>
                )}
              </button>
            )
          })}
        </nav>
      )}
      {children && <div className="mt-3 hidden space-y-3 border-t border-hair pt-3 lg:block">{children}</div>}
    </aside>
  )
}

// One block in the panel: a small muted heading and rows of label + value, e.g.
// <DeskBlock title="Today in brief" rows={[['On site', 13], ['At docks', 4]]} />.
// A row may carry a tone ('warn' | 'danger') for its value; words stay beside it.
export function DeskBlock({ title, rows = [], children }) {
  return (
    <section className="px-2">
      <h3 className="mb-1.5 text-[13px] font-semibold text-muted">{title}</h3>
      {rows.length > 0 && (
        <dl className="space-y-1 text-[14px]">
          {rows.map(([k, v, tone]) => (
            <div key={k} className="flex items-baseline justify-between gap-3">
              <dt>{k}</dt>
              <dd className={'code ' + (tone === 'danger' ? 'text-danger' : tone === 'warn' ? 'text-warn-ink' : '')}>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {children}
    </section>
  )
}
