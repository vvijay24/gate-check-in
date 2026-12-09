import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../icons'
import { ShowTable } from '../shipping/parts'

// The Overview dashboard's charts, drawn in plain HTML and SVG to the dataviz mark specs: bars at most 24px
// thick, square at the baseline and rounded 4px at the value end; a 2px surface gap between touching marks;
// 2px lines; hairline solid gridlines (dashed only for a target); values labelled selectively, with the rest
// in the tooltip and the table. Every mark grows in when the chart first comes into view (and again when the
// filters change, because the page re-keys it) and shows its value on hover or focus (data-tip, read by the
// page's one tooltip). Marks that open the drill-down panel or focus the page are buttons (Enter or Space
// works too). A problem is flagged with the ov-bad classes: red, or black hatching in Black-and-White mode,
// and is always named in words too. Animation is off for reduced motion (index.css).

// True once the element has been on screen.
export function useShown(ref) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!('IntersectionObserver' in window)) return setShown(true)
    const io = new IntersectionObserver(
      ([x]) => {
        if (x.isIntersecting) {
          setShown(true)
          io.disconnect()
        }
      },
      { threshold: 0.15 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [ref])
  return shown
}

// The element's width, kept up to date.
function useWidth(ref, initial = 600) {
  const [w, setW] = useState(initial)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const set = () => el.clientWidth && setW(el.clientWidth)
    set()
    const ro = new ResizeObserver(set)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return w
}

// Props that make any mark (HTML or SVG) act as a button.
export const act = (fn, label) =>
  fn
    ? {
        role: 'button',
        tabIndex: 0,
        'aria-label': label,
        onClick: fn,
        onKeyDown: (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault()
            fn()
          }
        },
      }
    : { tabIndex: 0 }

const AXIS = { fill: 'var(--color-muted)', fontSize: 11 }
const INK = { fill: 'var(--color-ink)' }

// A small pill: a target or limit (grey), or a change from the days before (green when better, red when worse).
export function Pill({ children, tone = 'grey', title }) {
  const cls = tone === 'good' ? 'bg-ok-soft text-ok' : tone === 'bad' ? 'ov-bad-text bg-danger-soft' : 'bg-field text-muted'
  return (
    <span title={title} className={'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold whitespace-nowrap ' + cls}>
      {children}
    </span>
  )
}

// One chart in its card: the business question, its headline number (the one place that number appears on
// the page), pills for the target and the change from the days before, the insight (red with a warning icon
// when it flags a problem), the chart, then the legend, a short note on how to read it, and Show as table.
export function ChartCard({ id, question, figure, insight, bad, legend, note, table, tools, children }) {
  const ref = useRef(null)
  const shown = useShown(ref)
  return (
    <figure ref={ref} id={`chart-${id}`} data-tour={id} className="ov-card m-0 grid h-full min-w-0 content-start gap-3 rounded-[18px] border border-hair bg-panel p-5 shadow-card sm:p-6">
      <figcaption className="grid gap-1.5">
        <div className="flex items-start justify-between gap-3">
          <span className="text-[13.5px] font-semibold text-muted">{question}</span>
          {tools}
        </div>
        {figure && (
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <b className={'text-[34px] leading-[1.05] font-bold tracking-tight ' + (figure.bad ? 'ov-bad-text' : 'text-ink')}>{figure.value}</b>
            <span className="text-[14px] text-muted">{figure.label}</span>
            {figure.pills}
          </div>
        )}
        <span className={'flex items-start gap-1.5 text-[14.5px] leading-snug ' + (bad ? 'ov-bad-text font-semibold' : 'text-ink')}>
          {bad && <Icon name="warning" size={16} className="mt-[2px] shrink-0" />}
          {insight}
        </span>
      </figcaption>
      <div className={'ov-plot mt-1 min-w-0 ' + (shown ? 'ov-in' : '')}>{children}</div>
      {(legend || note || table) && (
        <div className="mt-auto grid gap-2 border-t border-hair pt-3">
          {legend && <Legend items={legend} />}
          {note && <p className="m-0 text-[12.5px] leading-snug text-muted">{note}</p>}
          {table && <ShowTable head={table.head} rows={table.rows} />}
        </div>
      )}
    </figure>
  )
}

// Legend items: [name, className, style].
export function Legend({ items }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-muted">
      {items.map(([name, cls, style]) => (
        <li key={name} className="inline-flex items-center gap-1.5">
          <i className={'inline-block size-2.5 rounded-[3px] ' + (cls ?? '')} style={style} aria-hidden="true" />
          {name}
        </li>
      ))}
    </ul>
  )
}
export const HATCH = 'repeating-linear-gradient(45deg, var(--ov-mark) 0 2px, var(--color-panel) 2px 4.5px)'

const Empty = ({ children = 'Nothing to show for these dates.' }) => <p className="m-0 py-6 text-center text-[14px] text-muted">{children}</p>

// ---------------------------------------------------------------- Hero: running total on the navy band
// `points`: [{ key, label, value, day }]; the day that added the most is marked.
export function HeroLine({ points, fmt }) {
  const box = useRef(null)
  const W = useWidth(box, 700)
  const shown = useShown(box)
  const H = 190
  if (!points.length) return <div ref={box} />
  const pad = { l: 52, r: 70, t: 16, b: 26 }
  const raw = Math.max(1, ...points.map((p) => p.value)) * 1.08
  const mag = 10 ** Math.floor(Math.log10(raw / 3))
  const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => raw / s <= 3.5)
  const top = Math.ceil(raw / step) * step
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step)
  const x = (i) => pad.l + (points.length === 1 ? (W - pad.l - pad.r) / 2 : (i / (points.length - 1)) * (W - pad.l - pad.r))
  const y = (v) => pad.t + (1 - v / top) * (H - pad.t - pad.b)
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')
  const jump = points.reduce((b, p, i) => (p.day > (points[b]?.day ?? 0) ? i : b), 0)
  const showJump = points[jump]?.day > 0 && points.length > 1
  const every = Math.ceil(points.length / Math.max(4, Math.floor(W / 80)))
  const band = (W - pad.l - pad.r) / Math.max(1, points.length - 1)
  const last = points.at(-1)
  return (
    <div ref={box} className={'ov-plot min-w-0 ' + (shown ? 'ov-in' : '')}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} className="block overflow-visible" role="img" aria-label={`Running total of waiting charges: ${points.map((p) => `${p.label} ${fmt(p.value)}`).join(', ')}`}>
        <defs>
          <linearGradient id="ov-hero-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--ov-hero-line)', stopOpacity: 0.32 }} />
            <stop offset="1" style={{ stopColor: 'var(--ov-hero-line)', stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t} aria-hidden="true">
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} style={{ stroke: 'var(--ov-hero-grid)' }} />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" style={{ ...AXIS, fill: 'var(--ov-hero-muted)' }}>
              {t >= 10000 ? `$${Math.round(t / 1000)}K` : fmt(t)}
            </text>
          </g>
        ))}
        <path className="ov-pop" d={`${d} L${x(points.length - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill="url(#ov-hero-fill)" />
        <path className="ov-draw" d={d} pathLength="1" fill="none" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" style={{ stroke: 'var(--ov-hero-line)' }} />
        {showJump && (
          <g className="ov-pop" aria-hidden="true">
            <line x1={x(jump)} x2={x(jump)} y1={y(points[jump].value - points[jump].day)} y2={y(points[jump].value)} strokeWidth="3" strokeLinecap="round" style={{ stroke: 'var(--ov-hero-bad)' }} />
            <text x={x(jump) + (jump > points.length / 2 ? -8 : 8)} y={y(points[jump].value - points[jump].day / 2) + 4} textAnchor={jump > points.length / 2 ? 'end' : 'start'} style={{ ...AXIS, fontWeight: 700, fill: 'var(--ov-hero-bad)' }}>
              +{fmt(points[jump].day)} {points[jump].label.split(' ')[0]}
            </text>
          </g>
        )}
        {points.map((p, i) =>
          i % every === 0 || i === points.length - 1 ? (
            <text key={`l${i}`} x={x(i)} y={H - 6} textAnchor="middle" style={{ ...AXIS, fill: 'var(--ov-hero-muted)' }} aria-hidden="true">
              {p.label}
            </text>
          ) : null,
        )}
        <circle className="ov-pop" cx={x(points.length - 1)} cy={y(last.value)} r="5" strokeWidth="2" style={{ fill: 'var(--ov-hero-ink)', stroke: 'var(--ov-hero-bg-solid)' }} />
        <text x={x(points.length - 1) + 10} y={y(last.value) + 4} style={{ fontSize: 12.5, fontWeight: 700, fill: 'var(--ov-hero-ink)' }}>
          {fmt(last.value)}
        </text>
        {points.map((p, i) => (
          <rect key={`h${i}`} x={x(i) - band / 2} y={pad.t} width={Math.max(band, 12)} height={H - pad.t - pad.b} fill="transparent" tabIndex={0} data-tip={`${p.label}: ${fmt(p.day)} that day, ${fmt(p.value)} so far`} />
        ))}
      </svg>
    </div>
  )
}

// ---------------------------------------------------------------- Live pipeline (one dot per truck)
// `lanes`: [{ key, label, n, trucks: [{ id, trailer, carrier, minutes, drop, flag }] }]. Dots sit on their
// step's lane, placed by minutes on site; past `limit` the lane is shaded red.
export function Pipeline({ lanes, limit, fmt, onPick }) {
  const box = useRef(null)
  const W = useWidth(box, 800)
  if (!lanes.length) return <Empty>No trucks on site right now.</Empty>
  const narrow = W < 560
  const pad = { l: narrow ? 120 : 200, r: 16, t: 22 }
  const laneH = 46
  const H = pad.t + lanes.length * laneH + 6
  const maxMin = Math.max(limit * 1.25, ...lanes.flatMap((l) => l.trucks.map((t) => t.minutes)))
  const top = Math.ceil((maxMin * 1.04) / 60) * 60
  const x = (m) => pad.l + (Math.min(m, top) / top) * (W - pad.l - pad.r)
  const hours = Array.from({ length: top / 60 + 1 }, (_, i) => i * 60).filter((_, i, a) => a.length <= 9 || i % 2 === 0)
  const oldest = lanes.flatMap((l) => l.trucks).filter((t) => !t.drop).sort((a, b) => b.minutes - a.minutes)[0]
  return (
    <div ref={box} className="min-w-0">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} className="block overflow-visible">
        <rect x={x(limit)} y={pad.t - 6} width={Math.max(0, x(top) - x(limit))} height={H - pad.t} className="ov-pop" style={{ fill: 'var(--color-danger-soft)' }} aria-hidden="true" />
        <text x={x(limit) + 6} y={H - 6} style={{ ...AXIS, fontWeight: 700 }} className="ov-bad-text" fill="currentColor" aria-hidden="true">
          Past the 2 free hours
        </text>
        {hours.map((t) => (
          <g key={t} aria-hidden="true">
            <line x1={x(t)} x2={x(t)} y1={pad.t - 6} y2={H - 2} style={{ stroke: 'var(--color-hair)' }} />
            <text x={x(t)} y={pad.t - 10} textAnchor="middle" style={AXIS}>
              {t / 60}h
            </text>
          </g>
        ))}
        {lanes.map((lane, r) => {
          const cy = pad.t + r * laneH + laneH / 2
          // Dodge: each dot takes the nearest free spot above or below the lane line.
          const placed = []
          const dots = [...lane.trucks]
            .sort((a, b) => a.minutes - b.minutes)
            .map((t) => {
              const cx = x(t.minutes)
              const off = [0, -10, 10, -20, 20].find((o) => placed.every((p) => Math.hypot(p.cx - cx, p.o - o) >= 15)) ?? 0
              placed.push({ cx, o: off })
              return { t, cx, cy: cy + off }
            })
          return (
            <g key={lane.key}>
              <line x1={pad.l} x2={W - pad.r} y1={cy} y2={cy} style={{ stroke: 'var(--color-hair)' }} aria-hidden="true" />
              <g {...act(() => onPick?.(lane), `${lane.label}: ${lane.n} trucks. Show the list`)}>
                <text x={0} y={cy + 4} style={{ ...INK, fontSize: 13 }}>
                  {narrow && lane.label.length > 13 ? lane.label.slice(0, 12) + '…' : lane.label}
                </text>
                <text x={pad.l - 14} y={cy + 4} textAnchor="end" style={{ ...INK, fontSize: 13, fontWeight: 700 }}>
                  {lane.n}
                </text>
              </g>
              {dots.map(({ t, cx, cy: dy }, i) => (
                <circle
                  key={t.id}
                  cx={cx}
                  cy={dy}
                  r="7.5"
                  strokeWidth="2"
                  className={'ov-pop ' + (t.flag ? 'ov-bad-svg' : '')}
                  style={{ ...(t.drop ? { fill: 'var(--color-panel)', stroke: 'var(--ov-mark)' } : t.flag ? {} : { fill: 'var(--ov-mark)', stroke: 'var(--color-panel)' }), transitionDelay: `${150 + i * 40 + r * 60}ms` }}
                  data-tip={`Trailer ${t.trailer} · ${t.carrier} · ${fmt(t.minutes)} on site${t.drop ? ' (drop trailer)' : ''}`}
                  {...act(() => onPick?.(lane, t.id), `Trailer ${t.trailer}, ${fmt(t.minutes)} on site`)}
                />
              ))}
              {oldest && lane.trucks.includes(oldest) && oldest.flag && (
                <text x={Math.min(x(oldest.minutes), W - 80)} y={cy - 16} textAnchor="middle" style={{ ...AXIS, fontWeight: 700 }} className="ov-bad-text" fill="currentColor" aria-hidden="true">
                  {oldest.trailer} · {fmt(oldest.minutes)}
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

// ---------------------------------------------------------------- Data health: bullet bars + a day strip
// `rows`: [{ label, value, target, fmt, days: [{ key, label, value, flag, detail }] }].
export function Health({ rows }) {
  return (
    <div className="grid gap-6">
      {rows.map((r) => {
        const bad = r.value != null && Math.round(r.value * 100) < Math.round(r.target * 100)
        const days = r.days.slice(-10)
        return (
          <div key={r.label} className="grid gap-2">
            <div className="flex items-baseline justify-between gap-2 text-[13.5px]">
              <span className="font-semibold text-ink">{r.label}</span>
              <b className={'inline-flex items-center gap-1 text-[18px] ' + (bad ? 'ov-bad-text' : 'text-ink')}>
                {bad && <Icon name="warning" size={14} />}
                {r.value == null ? '—' : `${Math.round(r.value * 100)}%`}
              </b>
            </div>
            <div className="relative h-2.5 rounded-full bg-field" tabIndex={0} data-tip={`${r.label}: ${r.value == null ? '—' : Math.round(r.value * 100) + '%'} (target ${Math.round(r.target * 100)}%)`}>
              <i className={'ov-grow-x absolute inset-y-0 left-0 block rounded-full ' + (bad ? 'ov-bad' : '')} style={{ width: `${(r.value ?? 0) * 100}%`, background: bad ? undefined : 'var(--ov-mark)' }} />
              <i className="absolute -top-1 -bottom-1 block w-0.5 rounded bg-ink" style={{ left: `${r.target * 100}%` }} aria-hidden="true" />
            </div>
            <span className="text-right text-[11px] text-muted" style={{ paddingRight: `${Math.max(0, 100 - r.target * 100 - 6)}%` }}>
              Target {Math.round(r.target * 100)}%
            </span>
            {days.length > 1 && (
              <div className="flex gap-1">
                {days.map((d) => (
                  <div key={d.key} className="grid min-w-0 flex-1 gap-0.5 text-center">
                    <span
                      tabIndex={d.value == null ? -1 : 0}
                      data-tip={d.value == null ? undefined : `${d.label}: ${d.text} (${d.detail})`}
                      className={'ov-cell rounded-md py-1 text-[11px] font-bold ' + (d.value == null ? 'bg-field text-muted' : d.flag ? 'ov-bad-text bg-danger-soft' : 'bg-signal-tint text-ink')}
                    >
                      {d.value == null ? '—' : Math.round(d.value * 100)}
                    </span>
                    <span className="truncate text-[10.5px] text-muted">{d.label.split(' ')[0]}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------- A typical visit (steps in order)
// `steps`: [{ key, label, value, target, text, flag }]. Each step starts where the last one ended.
export function VisitSteps({ steps, fmt, onPick }) {
  const list = steps.filter((s) => s.value != null)
  if (!list.length) return <Empty>No timed pickups in these dates.</Empty>
  const total = list.reduce((a, s) => a + s.value, 0) || 1
  let acc = 0
  return (
    <div className="grid gap-2">
      {list.map((s, i) => {
        const left = (acc / total) * 100
        acc += s.value
        const w = (s.value / total) * 100
        return (
          <div key={s.key} className="grid grid-cols-[minmax(0,150px)_minmax(0,1fr)] items-center gap-3 text-[13.5px]">
            <span className="min-w-0 truncate text-ink" title={s.label}>
              {s.label}
            </span>
            <span className="relative block h-7" {...act(() => onPick?.(s), `${s.label}: ${s.text}. Show the slowest trucks`)}>
              <i
                data-tip={`${s.label}: ${s.text} on average (target ${s.target} min)`}
                className={'ov-grow-x absolute top-1.5 block h-4 rounded-[4px] ' + (s.flag ? 'ov-bad' : '')}
                style={{ left: `${left}%`, width: `max(4px, ${w}%)`, background: s.flag ? undefined : `var(--ov-step-${i + 2})`, transitionDelay: `${i * 140}ms` }}
              />
              <span className={'absolute top-1 text-[12.5px] font-semibold whitespace-nowrap ' + (s.flag ? 'ov-bad-text' : 'text-ink')} style={left + w > 72 ? { right: `${100 - left + 1}%` } : { left: `calc(${left + w}% + 6px)` }}>
                {s.text}
              </span>
            </span>
          </div>
        )
      })}
      <div className="grid grid-cols-[minmax(0,150px)_minmax(0,1fr)] gap-3 text-[11.5px] text-muted" aria-hidden="true">
        <span />
        <span className="flex justify-between border-t border-hair pt-1">
          <span>Gate in</span>
          <span>Gate out · {fmt(total)} of timed steps</span>
        </span>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- Columns
// One per item, at most 24px wide (stacked when `parts` is given, with a 2px gap between parts). Only
// flagged columns and the highest carry a number. `band`: { from, to, label } shades a run of columns.
// `rows`: [{ key, label, short, value, text, flag, color, parts: [{ value, color }] }].
export function Columns({ rows, target, targetLabel, height = 170, fmt = String, every = 1, band, onPick, pickLabel = 'Show the trucks', peaks = 1 }) {
  const totalOf = (r) => r.value ?? (r.parts ? r.parts.reduce((a, p) => a + p.value, 0) : 0)
  const top = Math.max(...rows.map(totalOf), target ?? 0, 1e-9) * 1.18
  const peakKeys = [...rows].sort((a, b) => totalOf(b) - totalOf(a)).slice(0, peaks).map((r) => r.key)
  return (
    <div className="grid gap-1.5">
      <div className="relative flex min-w-0 items-end border-b border-line" style={{ height }}>
        {band && (
          <span className="pointer-events-none absolute inset-y-0 rounded-t-lg bg-field" style={{ left: `${(band.from / rows.length) * 100}%`, width: `${((band.to - band.from) / rows.length) * 100}%` }} aria-hidden="true">
            <span className="absolute top-1 left-2 text-[11px] text-muted">{band.label}</span>
          </span>
        )}
        {[0.5, 1].map((f) => (
          <span key={f} className="pointer-events-none absolute inset-x-0 border-t border-hair" style={{ bottom: `${(f / 1.18) * 100}%` }} aria-hidden="true" />
        ))}
        {target != null && (
          <span className="pointer-events-none absolute inset-x-0 z-10 border-t-[1.5px] border-dashed border-muted" style={{ bottom: `${(target / top) * 100}%` }} aria-hidden="true">
            <span className="absolute -top-5 right-0 bg-panel px-1 text-[11px] font-medium text-muted">{targetLabel}</span>
          </span>
        )}
        {rows.map((r, i) => {
          const total = totalOf(r)
          const show = total > 0 && (r.flag || peakKeys.includes(r.key))
          const pick = onPick && total > 0 ? () => onPick(r) : null
          return (
            <div key={r.key ?? r.label} data-tip={r.tip ?? `${r.label}: ${r.text ?? fmt(total)}`} className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end" {...act(pick, `${r.label}: ${r.text ?? fmt(total)}. ${pickLabel}`)}>
              {r.flag && r.parts && <i className="ov-bad mb-1 block size-2 rounded-full" aria-hidden="true" />}
              <span className={'mb-1 max-w-full truncate text-[11px] font-semibold ' + (r.flag ? 'ov-bad-text' : 'text-ink') + (show ? '' : ' invisible')}>{r.text ?? fmt(total)}</span>
              <span
                className={'ov-grow-y flex w-full max-w-6 flex-col-reverse gap-[2px] ' + (r.flag && !r.parts ? 'ov-bad' : '')}
                style={{ height: `${(total / top) * 100}%`, background: r.parts || r.flag ? undefined : r.color ?? 'var(--ov-mark)', borderRadius: r.parts ? undefined : '4px 4px 0 0', transitionDelay: `${i * 25}ms` }}
              >
                {r.parts
                  ?.filter((p) => p.value > 0)
                  .map((p, j, list) => (
                    <i key={j} className="block w-full" style={{ flexGrow: p.value, flexBasis: 0, background: p.color, borderRadius: j === list.length - 1 ? '4px 4px 0 0' : 0 }} />
                  ))}
              </span>
            </div>
          )
        })}
      </div>
      <div className="flex min-w-0" aria-hidden="true">
        {rows.map((r, i) => (
          <span key={r.key ?? r.label} className="min-w-0 flex-1 truncate text-center text-[11px] text-muted">
            {i % every === 0 ? r.short ?? r.label : ''}
          </span>
        ))}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- Line over days
// Drawn in from left to right on hairline gridlines, with a green band for "within target", the days
// before as a grey line (`ghost`, values in the same order), dots on flagged days and the last day, and a
// hover line. Tapping a day focuses the page on it (`onPick`).
export function Line({ points, target, targetLabel, fmt = String, height = 220, tick = fmt, steps, ghost, goodBelow, onPick }) {
  const box = useRef(null)
  const W = useWidth(box)
  const [hover, setHover] = useState(null)
  const H = height
  const vals = points.map((p) => p.value).filter((v) => v != null)
  if (!vals.length) return <Empty />
  const ghostOk = ghost && ghost.length === points.length && ghost.some((v) => v != null)
  const raw = Math.max(...vals, ...(ghostOk ? ghost.filter((v) => v != null) : []), target ?? 0) * 1.12 || 1
  const mag = 10 ** Math.floor(Math.log10(raw / 3))
  const step = (steps ?? [1, 2, 5, 10].map((k) => k * mag)).find((s) => raw / s <= 3.5) ?? steps?.at(-1)
  const top = Math.ceil(raw / step) * step
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step)
  const pad = { l: 50, r: 14, t: 12, b: 24 }
  const x = (i) => pad.l + (points.length === 1 ? (W - pad.l - pad.r) / 2 : (i / (points.length - 1)) * (W - pad.l - pad.r))
  const y = (v) => pad.t + (1 - v / top) * (H - pad.t - pad.b)
  const path = (list) =>
    list
      .map((v, i) => (v == null ? null : [x(i), y(v)]))
      .filter(Boolean)
      .map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`)
      .join(' ')
  const d = path(points.map((p) => p.value))
  const pts = points.map((p, i) => (p.value == null ? null : i)).filter((i) => i != null)
  const every = Math.ceil(points.length / Math.max(4, Math.floor(W / 90)))
  const last = pts.at(-1)
  const bandW = (W - pad.l - pad.r) / Math.max(1, points.length - 1)
  const hp = hover != null ? points[hover] : null
  return (
    <div ref={box} className="relative" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} className="block overflow-visible" role="img" aria-label={points.map((p) => `${p.label} ${p.text ?? fmt(p.value)}`).join(', ')}>
        {goodBelow && target != null && <rect x={pad.l} y={y(target)} width={W - pad.l - pad.r} height={y(0) - y(target)} className="ov-pop" style={{ fill: 'var(--color-ok-soft)' }} aria-hidden="true" />}
        {ticks.map((t) => (
          <g key={t} aria-hidden="true">
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} strokeWidth="1" style={{ stroke: t ? 'var(--color-hair)' : 'var(--color-line)' }} />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" style={AXIS}>
              {tick(t)}
            </text>
          </g>
        ))}
        {target != null && (
          <g aria-hidden="true">
            <line x1={pad.l} x2={W - pad.r} y1={y(target)} y2={y(target)} strokeDasharray="5 4" strokeWidth="1.5" style={{ stroke: 'var(--color-muted)' }} />
            <text x={pad.l + 6} y={y(target) - 6} textAnchor="start" style={{ ...AXIS, fontWeight: 500 }}>
              {targetLabel}
            </text>
          </g>
        )}
        {ghostOk && <path className="ov-pop" d={path(ghost)} fill="none" strokeWidth="2" strokeLinejoin="round" style={{ stroke: 'var(--ov-ghost)' }} aria-hidden="true" />}
        <path className="ov-fade" d={`${d} L${x(last)},${y(0)} L${x(pts[0])},${y(0)} Z`} style={{ fill: 'var(--ov-line, var(--ov-mark))' }} />
        <path className="ov-draw" d={d} pathLength="1" fill="none" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" style={{ stroke: 'var(--ov-line, var(--ov-mark))' }} />
        {hp?.value != null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} strokeWidth="1" style={{ stroke: 'var(--color-muted)' }} aria-hidden="true" />}
        {points.map((p, i) => {
          if (p.value == null) return null
          const dot = p.flag || i === last || i === hover
          return dot ? (
            <circle
              key={p.key ?? i}
              cx={x(i)}
              cy={y(p.value)}
              r={p.flag ? 5.5 : 4.5}
              className={'ov-pop ' + (p.flag ? 'ov-bad-svg' : '')}
              style={p.flag ? { transitionDelay: `${400 + i * 30}ms` } : { fill: 'var(--ov-line, var(--ov-mark))', stroke: 'var(--color-panel)', strokeWidth: 2, transitionDelay: `${400 + i * 30}ms` }}
              aria-hidden="true"
            />
          ) : null
        })}
        {points.map((p, i) =>
          p.flag ? (
            <text key={`f${i}`} x={x(i)} y={y(p.value) - 11} textAnchor="middle" style={{ ...AXIS, fontWeight: 700 }} className="ov-bad-text" fill="currentColor" aria-hidden="true">
              {p.text}
            </text>
          ) : null,
        )}
        {points.map((p, i) =>
          i % every === 0 || i === points.length - 1 ? (
            <text key={`l${i}`} x={x(i)} y={H - 6} textAnchor="middle" style={AXIS} aria-hidden="true">
              {p.label}
            </text>
          ) : null,
        )}
        {points.map((p, i) =>
          p.value == null ? null : (
            <rect
              key={`h${i}`}
              x={x(i) - bandW / 2}
              y={pad.t}
              width={Math.max(bandW, 12)}
              height={H - pad.t - pad.b}
              fill="transparent"
              data-tip={`${p.label}: ${p.text ?? fmt(p.value)}${ghostOk && ghost[i] != null ? ` · before: ${fmt(ghost[i])}` : ''}${onPick ? ' · tap to focus on this day' : ''}`}
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              {...act(onPick ? () => onPick(p) : null, `${p.label}: ${p.text ?? fmt(p.value)}. Focus the page on this day`)}
            />
          ),
        )}
      </svg>
    </div>
  )
}

// ---------------------------------------------------------------- Dock schedule (one lane per dock)
// `day`: { key, lo, hi, docks: [{ dock, util, blocks: [{ id, trailer, carrier, customer, start, end, value,
// flag, running }] }] }. Each block is one load at the dock; red when it ran past `limit` minutes.
export function DockSchedule({ day, now, fmt, pctFmt, busyLimit, onPick }) {
  const box = useRef(null)
  const W = useWidth(box, 800)
  const pad = { l: 66, r: 54, t: 22 }
  const laneH = 40
  const H = pad.t + day.docks.length * laneH + 4
  const span = day.hi - day.lo
  const x = (ms) => pad.l + ((Math.min(Math.max(ms, day.lo), day.hi) - day.lo) / span) * (W - pad.l - pad.r)
  const hours = []
  for (let h = 0; h <= span / 3600000; h += W < 600 ? 4 : 2) hours.push(day.lo + h * 3600000)
  const clock = (ms) => {
    const h = new Date(ms).getHours()
    return `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`
  }
  const nowIn = now > day.lo && now < day.hi
  return (
    <div ref={box} className="min-w-0">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} className="block overflow-visible">
        {hours.map((t) => (
          <g key={t} aria-hidden="true">
            <line x1={x(t)} x2={x(t)} y1={pad.t - 6} y2={H} style={{ stroke: 'var(--color-hair)' }} />
            <text x={x(t)} y={pad.t - 10} textAnchor="middle" style={AXIS}>
              {clock(t)}
            </text>
          </g>
        ))}
        {day.docks.map((d, r) => {
          const y0 = pad.t + r * laneH + 6
          const bad = d.util != null && d.util > busyLimit
          return (
            <g key={d.dock}>
              <rect x={pad.l} y={y0} width={W - pad.l - pad.r} height={26} rx="6" style={{ fill: 'var(--color-field)' }} aria-hidden="true" />
              <g {...act(() => onPick?.(d), `Dock ${d.dock}: ${d.blocks.length} loads. Show the list`)}>
                <text x={0} y={y0 + 18} style={{ ...INK, fontSize: 13, fontWeight: 600 }}>
                  Dock {d.dock}
                </text>
              </g>
              {d.blocks.map((b, i) => (
                <rect
                  key={b.id}
                  x={x(b.start) + 1}
                  y={y0}
                  width={Math.max(3, x(b.end) - x(b.start) - 2)}
                  height={26}
                  rx="5"
                  className={'ov-cell ' + (b.flag ? 'ov-bad-svg' : '')}
                  style={{ ...(b.flag ? { strokeWidth: 0 } : { fill: 'var(--ov-mark)' }), fillOpacity: b.running ? 0.55 : 1, transitionDelay: `${r * 80 + i * 30}ms` }}
                  data-tip={`Dock ${d.dock} · Trailer ${b.trailer} · ${b.carrier} · ${clock(b.from)}–${b.running ? 'now' : clock(b.to)} · ${fmt(b.value)}${b.running ? ' so far' : ''}`}
                  {...act(() => onPick?.(d, b.id), `Trailer ${b.trailer} at Dock ${d.dock}, ${fmt(b.value)}`)}
                />
              ))}
              <text x={W - 4} y={y0 + 18} textAnchor="end" style={{ fontSize: 13, fontWeight: 700, fill: bad ? undefined : 'var(--color-ink)' }} className={bad ? 'ov-bad-text' : ''} fill={bad ? 'currentColor' : undefined}>
                {pctFmt(d.util)}
              </text>
            </g>
          )
        })}
        {nowIn && (
          <g aria-hidden="true">
            <line x1={x(now)} x2={x(now)} y1={pad.t - 6} y2={H} strokeWidth="1.5" style={{ stroke: 'var(--color-ink)' }} />
            <text x={x(now) + 4} y={H - 2} style={{ ...INK, fontSize: 11, fontWeight: 700 }}>
              Now
            </text>
          </g>
        )}
      </svg>
    </div>
  )
}

// ---------------------------------------------------------------- Heat grid
// Hours down the side, days across, one blue from light (few docks busy) to deep (many); flagged cells
// are red. A scale key underneath. `rows`: [{ h, label, cells: [{ key, value, flag }] }].
export function Heat({ rows, cols, max, fmt = (v) => v.toFixed(1), unit = 'docks busy', flagLabel = 'All docks busy' }) {
  const top = max ?? Math.max(1e-9, ...rows.flatMap((r) => r.cells.map((c) => c.value ?? 0)))
  const shade = (v) => `color-mix(in srgb, var(--ov-mark) ${Math.round(10 + (v / top) * 90)}%, var(--color-panel))`
  return (
    <div className="grid gap-3">
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-[2px] text-[11px]" style={{ minWidth: 50 + cols.length * 30 }}>
          <thead>
            <tr>
              <th className="w-11" />
              {cols.map((c) => (
                <th key={c.key} className="pb-1 font-medium whitespace-nowrap text-muted">
                  {c.label.split(' ')[0]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.h}>
                <th className="pr-1.5 text-right font-medium whitespace-nowrap text-muted">{r.label}</th>
                {r.cells.map((c, j) => (
                  <td
                    key={c.key}
                    tabIndex={c.value == null ? -1 : 0}
                    data-tip={c.value == null ? undefined : `${cols[j].label}, ${r.label}: ${fmt(c.value)} ${unit}`}
                    className={'ov-cell h-[18px] rounded-[4px] ' + (c.flag ? 'ov-bad' : '')}
                    style={{ background: c.value == null ? 'var(--color-field)' : c.flag ? undefined : shade(c.value), transitionDelay: `${(i + j) * 10}ms` }}
                  />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-muted" aria-hidden="true">
        <span className="flex items-center gap-2">
          0
          <i className="block h-2 w-24 rounded-full" style={{ background: `linear-gradient(to right, ${shade(0)}, ${shade(top)})` }} />
          {top} {unit}
        </span>
        <span className="flex items-center gap-1.5">
          <i className="ov-bad inline-block size-2.5 rounded-[3px]" />
          {flagLabel}
        </span>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- Reasons, biggest first, with the running share
// Both the bars (each reason's share of all charges) and the line (running share) use one 0–100% scale.
// `rows`: [{ key, label, value, text, share, cum, hatch, flag, grey }].
export function Pareto({ rows, onPick }) {
  const box = useRef(null)
  const W = useWidth(box, 700)
  if (!rows.length) return <Empty>No waiting charges in these dates.</Empty>
  const H = 250
  const pad = { l: 40, r: 10, t: 22, b: 46 }
  const band = (W - pad.l - pad.r) / rows.length
  const bw = Math.min(24, band * 0.5)
  const y = (v) => pad.t + (1 - v) * (H - pad.t - pad.b)
  const cx = (i) => pad.l + band * i + band / 2
  const two = rows.length > 1 ? rows[1].cum : null
  const words = (s) => {
    const w = s.split(' ')
    const lines = [w.shift()]
    for (const x of w) (lines.at(-1) + ' ' + x).length <= Math.max(10, band / 6.2) ? (lines[lines.length - 1] += ' ' + x) : lines.push(x)
    return lines.slice(0, 2).map((l, i, a) => (i === 1 && lines.length > 2 ? l + '…' : l))
  }
  return (
    <div ref={box} className="min-w-0">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} className="block overflow-visible">
        {[0, 0.5, 1].map((t) => (
          <g key={t} aria-hidden="true">
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} style={{ stroke: t ? 'var(--color-hair)' : 'var(--color-line)' }} />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" style={AXIS}>
              {t * 100}%
            </text>
          </g>
        ))}
        {rows.map((r, i) => {
          const h = Math.max(3, y(0) - y(r.share))
          const x0 = cx(i) - bw / 2
          return (
            <g key={r.key} {...act(() => onPick?.(r), `${r.label}: ${r.text}. Show the trucks`)}>
              <rect x={cx(i) - band / 2} y={pad.t} width={band} height={H - pad.t - pad.b} fill="transparent" data-tip={`${r.label}: ${r.text} on ${r.n} ${r.n === 1 ? 'truck' : 'trucks'} (${Math.round(r.share * 100)}% of charges)`} />
              <path
                className={'ov-grow-y ' + (r.flag ? 'ov-bad-svg' : '')}
                style={{ transformBox: 'fill-box', transformOrigin: 'bottom', transitionDelay: `${i * 70}ms`, ...(r.flag ? { strokeWidth: 0 } : { fill: r.hatch ? 'url(#ov-dispute)' : r.grey ? 'var(--color-line)' : 'var(--ov-mark)' }), pointerEvents: 'none' }}
                d={`M${x0},${y(0)} v${-(h - 4)} a4,4 0 0 1 4,-4 h${bw - 8} a4,4 0 0 1 4,4 v${h - 4} z`}
              />
              <text x={cx(i)} y={y(0) - h - 6} textAnchor="middle" style={{ fontSize: 11.5, fontWeight: 700, fill: r.flag ? undefined : 'var(--color-ink)', pointerEvents: 'none' }} className={r.flag ? 'ov-bad-text' : ''} fill={r.flag ? 'currentColor' : undefined}>
                {r.text}
              </text>
              {words(r.label).map((l, k) => (
                <text key={k} x={cx(i)} y={y(0) + 16 + k * 13} textAnchor="middle" style={{ ...AXIS, pointerEvents: 'none' }}>
                  {l}
                </text>
              ))}
            </g>
          )
        })}
        <path className="ov-draw" pathLength="1" d={rows.map((r, i) => `${i ? 'L' : 'M'}${cx(i)},${y(r.cum)}`).join(' ')} fill="none" strokeWidth="2" style={{ stroke: 'var(--color-ink)', strokeOpacity: 0.55, pointerEvents: 'none' }} />
        {rows.map((r, i) => (
          <circle key={`c${i}`} className="ov-pop" cx={cx(i)} cy={y(r.cum)} r="4" strokeWidth="2" style={{ fill: 'var(--color-ink)', stroke: 'var(--color-panel)', pointerEvents: 'none' }} />
        ))}
        {two != null && rows.length > 2 && (
          <text x={cx(1) + 8} y={y(two) - 8} style={{ ...INK, fontSize: 11.5, fontWeight: 700 }}>
            {Math.round(two * 100)}% from the top 2
          </text>
        )}
      </svg>
    </div>
  )
}

// ---------------------------------------------------------------- Boxes sized by value (carriers' charges)
function squarify(items, x, y, w, h) {
  const out = []
  let rest = items.filter((i) => i.a > 0)
  while (rest.length) {
    const side = Math.min(w, h)
    const worst = (row) => {
      const s = row.reduce((a, b) => a + b.a, 0)
      const mx = Math.max(...row.map((r) => r.a))
      const mn = Math.min(...row.map((r) => r.a))
      return Math.max((side * side * mx) / (s * s), (s * s) / (side * side * mn))
    }
    const row = [rest[0]]
    let i = 1
    while (i < rest.length && worst([...row, rest[i]]) <= worst(row)) row.push(rest[i++])
    const s = row.reduce((a, b) => a + b.a, 0)
    if (w >= h) {
      const cw = s / h
      let cy = y
      row.forEach((r) => {
        out.push({ ...r, x, y: cy, w: cw, h: r.a / cw })
        cy += r.a / cw
      })
      x += cw
      w -= cw
    } else {
      const rh = s / w
      let cx = x
      row.forEach((r) => {
        out.push({ ...r, x: cx, y, w: r.a / rh, h: rh })
        cx += r.a / rh
      })
      y += rh
      h -= rh
    }
    rest = rest.slice(i)
  }
  return out
}
// `items`: [{ name, value, n, other }]. One colour for every box (the size carries the amount).
export function Treemap({ items, fmt, total, onPick, height = 250 }) {
  const box = useRef(null)
  const W = useWidth(box, 500)
  if (!items.length) return <Empty>No waiting charges in these dates.</Empty>
  const sum = items.reduce((a, b) => a + b.value, 0) || 1
  const tiles = squarify(
    items.map((it) => ({ ...it, a: (it.value / sum) * W * height })),
    0,
    0,
    W,
    height,
  )
  return (
    <div ref={box} className="min-w-0">
      <svg viewBox={`0 0 ${W} ${height}`} width="100%" height={height} className="block">
        {tiles.map((t, i) => {
          const fits = t.w > 78 && t.h > 40
          const small = t.w > 46 && t.h > 22
          return (
            <g key={t.name} {...act(t.other ? null : () => onPick?.(t), `${t.name}: ${fmt(t.value)}. Focus the page on this carrier`)}>
              <rect
                x={t.x + 1}
                y={t.y + 1}
                width={Math.max(0, t.w - 2)}
                height={Math.max(0, t.h - 2)}
                rx="8"
                className="ov-cell"
                style={{ fill: t.other ? 'var(--ov-step-2)' : 'var(--ov-mark)', transitionDelay: `${i * 70}ms` }}
                data-tip={`${t.name}: ${fmt(t.value)} on ${t.n} ${t.n === 1 ? 'truck' : 'trucks'} (${Math.round((t.value / (total || sum)) * 100)}%)${t.other ? '' : ' · tap to focus'}`}
              />
              {fits ? (
                <>
                  <text x={t.x + 12} y={t.y + 24} style={{ fontSize: 13.5, fontWeight: 700, fill: 'var(--ov-on-mark)', pointerEvents: 'none' }}>
                    {t.name.length * 7.5 > t.w - 20 ? t.name.slice(0, Math.max(3, Math.floor((t.w - 24) / 7.5))) + '…' : t.name}
                  </text>
                  <text x={t.x + 12} y={t.y + 42} style={{ fontSize: 12.5, fill: 'var(--ov-on-mark)', opacity: 0.9, pointerEvents: 'none' }}>
                    {fmt(t.value)} · {Math.round((t.value / (total || sum)) * 100)}%
                  </text>
                </>
              ) : small ? (
                <text x={t.x + 8} y={t.y + 17} style={{ fontSize: 11.5, fontWeight: 700, fill: 'var(--ov-on-mark)', pointerEvents: 'none' }}>
                  {Math.round((t.value / (total || sum)) * 100)}%
                </text>
              ) : null}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

// ---------------------------------------------------------------- Dots against a target
// One row per name: a dot at its share, sized by how many trucks or orders are behind it. `stem` draws a
// line from the target to the dot; otherwise the band from the target up is shaded green.
// `rows`: [{ label, value, text, flag, n, detail }].
export function DotPlot({ rows, target, targetLabel, stem, onPick, pickLabel, empty }) {
  const box = useRef(null)
  const W = useWidth(box, 600)
  if (!rows.length) return <Empty>{empty}</Empty>
  const narrow = W < 480
  const pad = { l: narrow ? 96 : Math.min(200, Math.max(110, 16 + 6.9 * Math.max(...rows.map((r) => r.label.length)))), r: 18, t: 24 }
  const rowH = 38
  const H = pad.t + rows.length * rowH + 4
  const lo = Math.min(0.5, Math.floor(Math.min(...rows.map((r) => r.value ?? 1)) * 10) / 10)
  const x = (v) => pad.l + ((v - lo) / (1 - lo)) * (W - pad.l - pad.r)
  const ticks = []
  for (let t = lo; t <= 1.0001; t += lo <= 0.3 ? 0.2 : 0.1) ticks.push(Math.round(t * 100) / 100)
  const nMax = Math.max(1, ...rows.map((r) => r.n ?? 1))
  const rad = (n) => 5 + Math.sqrt((n ?? 1) / nMax) * 8
  return (
    <div ref={box} className="min-w-0">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} className="block overflow-visible">
        {!stem && <rect x={x(target)} y={pad.t - 8} width={x(1) - x(target)} height={H - pad.t + 4} className="ov-pop" style={{ fill: 'var(--color-ok-soft)' }} aria-hidden="true" />}
        {ticks.map((t) => (
          <g key={t} aria-hidden="true">
            <line x1={x(t)} x2={x(t)} y1={pad.t - 8} y2={H} style={{ stroke: 'var(--color-hair)' }} />
            <text x={x(t)} y={pad.t - 12} textAnchor="middle" style={AXIS}>
              {Math.round(t * 100)}%
            </text>
          </g>
        ))}
        <line x1={x(target)} x2={x(target)} y1={pad.t - 8} y2={H} strokeWidth="2" strokeDasharray="4 3" style={{ stroke: 'var(--color-ink)' }} aria-hidden="true" />
        {rows.map((r, i) => {
          const cy = pad.t + i * rowH + rowH / 2
          const v = r.value ?? lo
          const left = v < target
          const R = rad(r.n)
          return (
            <g key={r.label} {...act(onPick ? () => onPick(r) : null, `${r.label}: ${r.text}. ${pickLabel}`)}>
              <rect x={0} y={cy - rowH / 2} width={W} height={rowH} fill="transparent" data-tip={`${r.label}: ${r.text} (${r.detail})${onPick ? ` · tap to ${pickLabel.toLowerCase()}` : ''}`} />
              <text x={0} y={cy + 4} style={{ ...INK, fontSize: 13, pointerEvents: 'none' }}>
                {narrow && r.label.length > 12 ? r.label.slice(0, 11) + '…' : r.label}
              </text>
              {stem ? (
                <line x1={x(target)} x2={x(v)} y1={cy} y2={cy} strokeWidth="2" className={'ov-pop ' + (r.flag ? 'ov-bad-stroke' : '')} style={{ stroke: r.flag ? undefined : 'var(--ov-mark)', pointerEvents: 'none' }} />
              ) : (
                <line x1={pad.l} x2={W - pad.r} y1={cy} y2={cy} style={{ stroke: 'var(--color-hair)', pointerEvents: 'none' }} />
              )}
              <circle cx={x(v)} cy={cy} r={R} strokeWidth="2" className={'ov-pop ' + (r.flag ? 'ov-bad-svg' : '')} style={{ ...(r.flag ? {} : { fill: 'var(--ov-mark)', stroke: 'var(--color-panel)' }), transitionDelay: `${200 + i * 60}ms`, pointerEvents: 'none' }} />
              <text
                x={left ? x(v) - R - 6 : x(v) + R + 6}
                y={cy + 4}
                textAnchor={left ? 'end' : 'start'}
                style={{ fontSize: 12, fontWeight: 700, fill: r.flag ? undefined : 'var(--color-ink)', pointerEvents: 'none' }}
                className={r.flag ? 'ov-bad-text' : ''}
                fill={r.flag ? 'currentColor' : undefined}
              >
                {r.text}
              </text>
            </g>
          )
        })}
        <text x={x(target)} y={H + 14} textAnchor="middle" style={{ ...AXIS, fontWeight: 600 }} aria-hidden="true">
          {targetLabel}
        </text>
      </svg>
    </div>
  )
}

// ---------------------------------------------------------------- One whole, split (tall segmented bar)
// `parts`: [{ label, value, color, flag }]. Each block prints its count inside when it fits.
export function Segmented({ parts, unit = '' }) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1
  const shown = parts.filter((p) => p.value > 0)
  return (
    <div className="grid gap-2">
      <div className="flex h-7 gap-[2px]" role="img" aria-label={parts.map((p) => `${p.label} ${p.value}`).join(', ')}>
        {shown.map((p, i) => {
          const share = p.value / total
          return (
            <span
              key={p.label}
              tabIndex={0}
              data-tip={`${p.label}: ${p.value} ${unit} (${Math.round(share * 100)}%)`}
              className={'ov-grow-x flex items-center overflow-hidden rounded-[4px] px-2.5 text-[12.5px] font-bold whitespace-nowrap ' + (p.flag ? 'ov-bad' : '')}
              style={{ flexGrow: p.value, flexBasis: 0, minWidth: 4, background: p.flag ? undefined : p.color, color: 'var(--ov-on-mark)', transitionDelay: `${i * 150}ms` }}
            >
              {share > 0.18 ? `${p.value} ${p.label.toLowerCase()}` : ''}
            </span>
          )
        })}
      </div>
      <Legend items={parts.map((p) => [`${p.label} · ${p.value}`, p.flag ? 'ov-bad' : '', p.flag ? undefined : { background: p.color }])} />
    </div>
  )
}

// ---------------------------------------------------------------- Horizontal bars (small lists)
// `rows`: [{ key, label, value, text, flag }].
export function HBars({ rows, labelWidth = 130, fmt = String, empty }) {
  if (!rows.length) return <Empty>{empty}</Empty>
  const top = Math.max(1e-9, ...rows.map((r) => r.value ?? 0))
  return (
    <div className="grid gap-2">
      {rows.map((r, i) => (
        <div key={r.key ?? r.label} className="grid items-center gap-3 text-[13.5px]" style={{ gridTemplateColumns: `${labelWidth}px minmax(0,1fr) max-content` }}>
          <span className="min-w-0 truncate text-ink" title={r.label}>
            {r.label}
          </span>
          <span className="flex h-3">
            <i tabIndex={0} data-tip={`${r.label}: ${r.text ?? fmt(r.value)}`} className={'ov-grow-x block h-full rounded-r-[4px] ' + (r.flag ? 'ov-bad' : '')} style={{ width: `${(r.value / top) * 100}%`, background: r.flag ? undefined : 'var(--ov-step-2)', transitionDelay: `${i * 60}ms` }} />
          </span>
          <span className={'min-w-6 text-right text-[13px] font-semibold ' + (r.flag ? 'ov-bad-text' : 'text-ink')}>{r.text ?? fmt(r.value)}</span>
        </div>
      ))}
    </div>
  )
}
