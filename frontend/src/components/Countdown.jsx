import useCountdown from '../hooks/useCountdown.js'

const pad = (n) => String(n).padStart(2, '0')

/**
 * Live auction timer.
 *  variant="chip"  -> compact "02h 14m 09s" pill (cards)
 *  variant="big"   -> large boxed digits (product page)
 */
export default function Countdown({ endsAt, variant = 'chip', onEnd }) {
  const t = useCountdown(endsAt)

  if (t.ended) return <span className="cd cd-ended">{onEnd || 'Ended'}</span>

  if (variant === 'big') {
    const parts = [
      ['Days', t.days],
      ['Hrs', t.hours],
      ['Min', t.minutes],
      ['Sec', t.seconds],
    ]
    return (
      <div className={`cd-big ${t.urgent ? 'urgent' : ''}`} role="timer">
        {parts.map(([label, v]) => (
          <div key={label} className="cd-box">
            <strong>{pad(v)}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>
    )
  }

  const text =
    t.days > 0
      ? `${t.days}d ${pad(t.hours)}h ${pad(t.minutes)}m`
      : t.hours > 0
        ? `${pad(t.hours)}h ${pad(t.minutes)}m ${pad(t.seconds)}s`
        : `${pad(t.minutes)}m ${pad(t.seconds)}s`
  return (
    <span className={`cd ${t.urgent ? 'cd-urgent' : ''}`} role="timer">
      <i className="cd-dot" /> {text}
    </span>
  )
}
