import * as ui from '../ui'
import { Icon } from '../icons'

// "Do this next": one orange panel per page naming the single most urgent action, e.g.
// "Dock 4 is 46 minutes over its loading limit." with "Trailer 70208, KLLM. Check with the crew…".
// `action` is { label, icon?, onClick }; leave it out when the line is only to read. Renders nothing
// without a `title`, so a page can always pass its pick and the panel goes away when all is well.
// Orange (the `next` tokens) means only this, so it never competes with red (over a limit) or amber.
export default function DoThisNext({ title, detail, action, className = '' }) {
  if (!title) return null
  return (
    <section
      aria-label="Do this next"
      className={
        'flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-next-edge bg-next-soft px-4 py-3.5 text-next-ink sm:px-5 ' +
        className
      }
    >
      <span aria-hidden="true" className="size-3 flex-none rounded-full bg-next" />
      <div className="min-w-[min(100%,16rem)] flex-1">
        <p className="font-bold">
          <span className="sr-only">Do this next: </span>
          {title}
        </p>
        {detail && <p className="text-[14px]">{detail}</p>}
      </div>
      {action && (
        <button type="button" onClick={action.onClick} className={ui.btnSmall}>
          {action.icon && <Icon name={action.icon} size={18} />}
          {action.label}
        </button>
      )}
    </section>
  )
}
