/*
 * A small isometric drawing kit for HAGE's illustrations. Colours come from
 * styles/art.css, so every drawing follows the theme.
 */
import { at, iso, shape } from './geometry.js'

export function Box({ x = 0, y = 0, z = 0, w, d, h, tone = 'stone' }) {
  const top = z + h
  return (
    <g>
      <path className={`art-${tone}-l`} d={shape([x, y + d, z], [x + w, y + d, z], [x + w, y + d, top], [x, y + d, top])} />
      <path className={`art-${tone}-r`} d={shape([x + w, y, z], [x + w, y + d, z], [x + w, y + d, top], [x + w, y, top])} />
      <path className={`art-${tone}-t`} d={shape([x, y, top], [x + w, y, top], [x + w, y + d, top], [x, y + d, top])} />
    </g>
  )
}

/** A pitched roof whose ridge runs along x. */
export function Gable({ x, y, z, w, d, h, tone = 'indigo' }) {
  const ridge = y + d / 2
  return (
    <g>
      <path className={`art-${tone}-t`} d={shape([x, y, z], [x + w, y, z], [x + w, ridge, z + h], [x, ridge, z + h])} />
      <path className={`art-${tone}-l`} d={shape([x, y + d, z], [x + w, y + d, z], [x + w, ridge, z + h], [x, ridge, z + h])} />
      <path className={`art-${tone}-r`} d={shape([x + w, y, z], [x + w, y + d, z], [x + w, ridge, z + h])} />
    </g>
  )
}

export function Pyramid({ x, y, z, w, d, h, tone = 'teal' }) {
  const apex = [x + w / 2, y + d / 2, z + h]
  return (
    <g>
      <path className={`art-${tone}-t`} d={shape([x, y, z], [x + w, y, z], apex)} />
      <path className={`art-${tone}-t`} d={shape([x, y, z], [x, y + d, z], apex)} />
      <path className={`art-${tone}-l`} d={shape([x, y + d, z], [x + w, y + d, z], apex)} />
      <path className={`art-${tone}-r`} d={shape([x + w, y, z], [x + w, y + d, z], apex)} />
    </g>
  )
}

/** An upright cylinder of radius r. */
export function Drum({ x, y, z = 0, r, h, tone = 'stone' }) {
  const [cx, cy] = iso(x, y, z)
  const rx = Math.round(r * 122.47) / 100
  const ry = Math.round(r * 70.71) / 100
  return (
    <g>
      <path className={`art-${tone}-l`} d={`M${cx - rx} ${cy - h}V${cy}A${rx} ${ry} 0 0 0 ${cx + rx} ${cy}V${cy - h}Z`} />
      <ellipse className={`art-${tone}-t`} cx={cx} cy={cy - h} rx={rx} ry={ry} />
    </g>
  )
}

/** The slab every drawing stands on. */
export function Platform({ size = 250, depth = 16 }) {
  const half = size / 2
  return (
    <g>
      <ellipse className="art-shadow" cx="0" cy={half + depth - 6} rx={size * 0.52} ry={size * 0.085} />
      <Box x={-half} y={-half} z={-depth} w={size} d={size} h={depth} tone="ground" />
    </g>
  )
}

/** A faceless figure, about 46 units tall. */
export function Person({ x, y, z = 0, tone = 'indigo', flip = false }) {
  return (
    <g transform={at(x, y, z)}>
      <ellipse className="art-shadow" cx="0" cy="1" rx="11" ry="4.5" />
      <g transform={flip ? 'scale(-1 1)' : undefined}>
        <path className="art-limb" d="M-3.5 -15 L-4.5 -1 M3.5 -15 L5 -1" />
        <path className={`art-${tone}-l`} d="M-8 -14 C-9 -28 -6 -33 0 -33 C6 -33 9 -28 8 -14 Z" />
        <path className={`art-${tone}-r`} d="M1 -33 C6 -33 9 -28 8 -14 L2 -14 Z" />
        <circle className="art-head" cx="0" cy="-41" r="6.5" />
      </g>
    </g>
  )
}

export function Tree({ x, y, z = 0, s = 1 }) {
  return (
    <g transform={`${at(x, y, z)} scale(${s})`}>
      <ellipse className="art-shadow" cx="0" cy="1" rx="12" ry="5" />
      <path className="art-limb" d="M0 0V-16" />
      <circle className="art-teal-l" cx="0" cy="-28" r="15" />
      <circle className="art-teal-t" cx="-4" cy="-32" r="8" />
    </g>
  )
}

/** A graduation cap, centred on its own origin. */
export function Cap({ s = 1 }) {
  return (
    <g transform={`scale(${s})`}>
      <path className="art-ink-r" d="M-20 4 v13 c10 9 30 9 40 0 v-13 l-20 10 Z" />
      <path className="art-ink-t" d="M0 -18 L40 0 L0 18 L-40 0 Z" />
      <path className="art-thread" d="M0 0 L28 6 V24" />
      <circle className="art-teal-l" cx="28" cy="27" r="4" />
    </g>
  )
}

/** A floating interface card, drawn flat so it reads at a glance. */
export function Sheet({ x, y, w = 96, h = 62, children }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect className="art-sheet-shadow" x="4" y="8" width={w} height={h} rx="12" />
      <rect className="art-sheet" width={w} height={h} rx="12" />
      {children}
    </g>
  )
}

/** A short line standing for text. */
export function Line({ x, y, w, tone = 'muted', h = 6 }) {
  return <rect className={`art-${tone}-fill`} x={x} y={y} width={w} height={h} rx={h / 2} />
}

export function Tick({ x, y, s = 1, delay = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle className="art-teal-l" r="9" />
      <path className="art-tick art-draw" style={{ animationDelay: `${delay}s` }} pathLength="1" d="M-4 0.5 L-1 3.5 L4.5 -3" />
    </g>
  )
}

export function Sparkle({ x, y, s = 1, delay = 0, tone = 'teal' }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        className={`art-${tone}-l art-twinkle`}
        style={{ animationDelay: `${delay}s` }}
        d="M0 -10 C1.5 -3 3 -1.5 10 0 C3 1.5 1.5 3 0 10 C-1.5 3 -3 1.5 -10 0 C-3 -1.5 -1.5 -3 0 -10 Z"
      />
    </g>
  )
}

/** Bobs gently. Wrap a positioned group, not a transformed one. */
export function Float({ children, delay = 0, slow = false }) {
  return (
    <g className={slow ? 'art-float art-float-slow' : 'art-float'} style={{ animationDelay: `${delay}s` }}>
      {children}
    </g>
  )
}
