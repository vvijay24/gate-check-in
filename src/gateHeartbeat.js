import { useEffect, useState } from 'react'

// The guard shack's heartbeat, for Shipping's "Live · guard shack synced" badge.
// Dock, Shipping and Gate share one device for now, so the Gate's feed is a timestamp in local storage:
// the app writes it every 15 seconds while it is open (it stands in for the guard tablet), and Shipping
// reads it. If no beat arrives for more than 60 seconds, the badge turns amber "Reconnecting".
// When a real guard tablet feed exists, swap useGateBeat for it and keep useGateSynced as it is.

const KEY = 'gate-heartbeat'
const EVERY = 15000
const LOST_AFTER = 60000

const lastBeat = () => {
  try {
    return Number(localStorage.getItem(KEY)) || 0
  } catch {
    return 0
  }
}

// Writes the heartbeat while the app is open.
export function useGateBeat() {
  useEffect(() => {
    const beat = () => {
      try {
        localStorage.setItem(KEY, String(Date.now()))
      } catch {
        // Storage full or blocked: Shipping will show Reconnecting, which is the truth.
      }
    }
    beat()
    const t = setInterval(beat, EVERY)
    return () => clearInterval(t)
  }, [])
}

// True while a beat arrived in the last 60 seconds. Checks every 15 seconds, and at once when another
// browser tab writes a beat.
export function useGateSynced() {
  const check = () => Date.now() - lastBeat() <= LOST_AFTER
  const [synced, setSynced] = useState(check)
  useEffect(() => {
    const update = () => setSynced(check())
    const t = setInterval(update, EVERY)
    const onStorage = (ev) => ev.key === KEY && update()
    window.addEventListener('storage', onStorage)
    return () => {
      clearInterval(t)
      window.removeEventListener('storage', onStorage)
    }
  }, [])
  return synced
}
