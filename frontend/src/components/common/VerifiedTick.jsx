const BUMPS = [0, 45, 90, 135, 180, 225, 270, 315].map((degrees) => {
  const angle = (degrees * Math.PI) / 180
  return [12 + 7 * Math.cos(angle), 12 + 7 * Math.sin(angle)]
})

/** The blue tick beside a person who has completed email verification. */
export default function VerifiedTick({ show, size = 16, className = '' }) {
  if (!show) return null
  return (
    <svg
      role="img"
      aria-label="Verified account"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={`inline-block shrink-0 align-[-0.15em] ${className}`}
    >
      <title>Verified account</title>
      <g fill="var(--verified)">
        <circle cx="12" cy="12" r="8.6" />
        {BUMPS.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="3.6" />
        ))}
      </g>
      <path d="m7.6 12.3 3 3 5.8-6" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
