import { useState } from 'react'
import { Icon } from '../../icons'

// Live board panels fold to their header with a small arrow at the right of the header: down when open,
// right when folded. Each panel's choice is kept on this device, so it stays after a refresh. A folded
// panel takes only its header's height, so the panel under it moves up into the space.

const KEY = 'liveboard-panels'

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {}
  } catch {
    return {}
  }
}

// [open, toggle] for the panel `id`; `start` is how it opens the first time.
export function usePanel(id, start = true) {
  const [open, setOpen] = useState(() => read()[id] ?? start)
  const toggle = () =>
    setOpen((v) => {
      try {
        localStorage.setItem(KEY, JSON.stringify({ ...read(), [id]: !v }))
      } catch {
        // Only a convenience: it still folds for this visit.
      }
      return !v
    })
  return [open, toggle]
}

// The arrow button. `name`: the panel's title, for screen readers; `controls`: the id of the body it folds.
export function FoldButton({ open, onToggle, name, controls, className = '' }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls={controls}
      aria-label={`${open ? 'Collapse' : 'Expand'} ${name}`}
      title={open ? 'Collapse' : 'Expand'}
      className={'no-print -my-1 -mr-2 grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg text-muted transition-colors duration-150 hover:bg-signal-tint hover:text-signal ' + className}
    >
      <Icon name="chevron" size={18} className={'transition-transform duration-200 ease-out ' + (open ? 'rotate-90' : '')} />
    </button>
  )
}
