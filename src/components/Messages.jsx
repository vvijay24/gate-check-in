import { useEffect, useState } from 'react'
import * as ui from '../ui'
import { Icon } from '../icons'

const STARTER_MESSAGES = [
  {
    id: 1,
    sender: 'Shipping',
    initials: 'SH',
    time: '10:24 AM',
    text: 'Good morning! We have a pickup arriving for order 48291. Please send the driver to the waiting area.',
  },
  {
    id: 2,
    sender: 'Gate',
    initials: 'GT',
    time: '10:27 AM',
    text: 'Copy. Driver is checked in. Trailer TR-208 is waiting at the gate.',
  },
  {
    id: 3,
    sender: 'Shipping',
    initials: 'SH',
    time: '10:29 AM',
    text: 'Thanks. Please send TR-208 to dock 3 when it is ready.',
  },
]

// `raised` lifts the chat above the Gate form's sticky Check In / Check Out bar. `launcher`: show the round
// button while closed; off on Shipping, where a Chat button in the page header opens it (an 'open-messages'
// window event) so nothing floats over the rows.
export default function Messages({ raised, launcher = true }) {
  const [messages, setMessages] = useState(STARTER_MESSAGES)
  const [draft, setDraft] = useState('')
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const show = () => setOpen(true)
    window.addEventListener('open-messages', show)
    return () => window.removeEventListener('open-messages', show)
  }, [])

  const handleSubmit = (event) => {
    event.preventDefault()
    const text = draft.trim()
    if (!text) return

    setMessages((current) => [
      ...current,
      {
        id: Date.now(),
        sender: 'Gate',
        initials: 'GT',
        time: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
        text,
      },
    ])
    setDraft('')
  }

  return (
    <section className={'no-print fixed right-4 z-30 ' + (open ? 'w-[min(380px,calc(100vw-2rem))] ' : '') + (raised ? 'bottom-28' : 'bottom-4')}>
      {open ? (
        <div className="animate-pop overflow-hidden rounded-2xl border border-hair bg-panel shadow-overlay">
          <div className="on-chrome flex items-center justify-between gap-3 bg-chrome px-4 py-3 text-white">
            <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-white/10 text-signal-bright">
              <Icon name="messages" size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-xl leading-tight font-bold">Shipping Department</h2>
              <p className="text-xs text-rail-text">Gate operations · UI demo</p>
            </div>
            <button
              type="button"
              aria-label="Minimize messages"
              onClick={() => setOpen(false)}
              className="flex size-11 cursor-pointer items-center justify-center rounded-lg text-2xl leading-none transition-colors duration-150 hover:bg-white/10"
            >
              −
            </button>
          </div>

          <div role="note" className="flex items-center gap-1.5 border-b border-hair bg-warn/50 px-4 py-2 text-xs font-semibold text-ink">
            <Icon name="info" size={14} />
            Demo only — messages are not delivered or saved.
          </div>

          <div
            aria-live="polite"
            aria-label="Conversation with Shipping Department"
            className="flex max-h-[min(45vh,360px)] min-h-48 flex-col gap-3 overflow-y-auto bg-page px-3 py-4"
          >
            {messages.map((message) => {
              const fromGate = message.sender === 'Gate'
              return (
                <article key={message.id} className={'flex gap-2 ' + (fromGate ? 'flex-row-reverse' : '')}>
                  <span
                    aria-hidden="true"
                    className={
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ' +
                      (fromGate ? 'bg-signal text-signal-ink' : 'bg-signal-soft text-ink')
                    }
                  >
                    {message.initials}
                  </span>
                  <div className={'max-w-[85%] ' + (fromGate ? 'text-right' : '')}>
                    <div className="mb-0.5 flex items-baseline gap-2 text-xs">
                      <span className="font-semibold">{message.sender}</span>
                      <time className="text-muted">{message.time}</time>
                    </div>
                    <p
                      className={
                        'whitespace-pre-wrap break-words rounded-xl px-3 py-2 text-left text-sm ' +
                        (fromGate ? 'rounded-tr-sm bg-signal text-signal-ink shadow-card' : 'rounded-tl-sm border border-hair bg-panel shadow-card')
                      }
                    >
                      {message.text}
                    </p>
                  </div>
                </article>
              )
            })}
          </div>

          <form onSubmit={handleSubmit} className="flex items-end gap-2 border-t border-hair p-3">
            <div className="min-w-0 flex-1">
              <label htmlFor="message-draft" className="sr-only">
                Message as Gate
              </label>
              <textarea
                id="message-draft"
                rows={2}
                maxLength={500}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Type a demo message…"
                className={ui.input + ' min-h-0 resize-y text-base'}
              />
            </div>
            <button type="submit" disabled={!draft.trim()} className={ui.btnSmallPrimary + ' min-h-11 px-3 text-base'}>
              Send
            </button>
          </form>
        </div>
      ) : (
        launcher && (
        <button
          type="button"
          aria-expanded="false"
          onClick={() => setOpen(true)}
          title="Shipping chat (demo)"
          className="on-chrome ml-auto grid size-12 cursor-pointer place-items-center rounded-full border border-white/10 bg-chrome text-white shadow-overlay transition-[background-color,transform] duration-150 hover:-translate-y-0.5 hover:bg-signal"
        >
          <Icon name="messages" />
          <span className="sr-only">Shipping chat (demo)</span>
        </button>
        )
      )}
    </section>
  )
}
