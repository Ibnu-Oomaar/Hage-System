import { useEffect, useState } from 'react'

/** Seconds left until the `until` timestamp, updating once a second. */
export function useCooldown(until) {
  const [now, setNow] = useState(0)

  useEffect(() => {
    if (!until) return undefined
    const initialTimer = window.setTimeout(() => setNow(Date.now()), 0)
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => {
      window.clearTimeout(initialTimer)
      window.clearInterval(timer)
    }
  }, [until])

  return until ? Math.max(0, Math.ceil((until - (now || until - 60_000)) / 1000)) : 0
}
