import { useEffect, useState } from 'react'

/** Live countdown to `endsAt`. Ticks every second; returns parts + flags. */
export default function useCountdown(endsAt) {
  const target = endsAt ? new Date(endsAt).getTime() : 0
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!target) return undefined
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [target])

  const ms = Math.max(0, target - now)
  const totalSec = Math.floor(ms / 1000)
  return {
    ms,
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
    ended: !!target && ms === 0,
    urgent: ms > 0 && ms < 5 * 60 * 1000,
  }
}
