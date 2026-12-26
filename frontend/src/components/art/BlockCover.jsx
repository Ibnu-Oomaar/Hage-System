import { Box, Float, Platform, Sparkle } from './iso.jsx'

/*
 * A small drawing that differs from record to record, used when a record has no
 * picture of its own. The same id always gives the same drawing.
 */
function hash(text) {
  let value = 0
  for (const letter of String(text)) value = (value * 31 + letter.charCodeAt(0)) >>> 0
  return value
}

const TONES = ['indigo', 'teal', 'stone']
// Back to front, so nearer blocks are drawn over farther ones.
const SPOTS = [[-54, -54], [-54, -6], [-6, -54], [-54, 42], [-6, -6], [42, -54], [-6, 42], [42, -6], [42, 42]]

export default function BlockCover({ seed }) {
  const n = hash(seed)
  return (
    <svg className="art !h-full !w-auto" viewBox="-150 -132 300 232" aria-hidden="true" focusable="false">
      <Platform size={132} depth={10} />
      {SPOTS.map(([x, y], index) => {
        const part = hash(`${n}-${index}`)
        if (part % 3 === 0) return null
        return <Box key={index} x={x} y={y} w={34} d={34} h={14 + (part % 56)} tone={TONES[(part >> 4) % 3]} />
      })}
      <Float delay={(n % 5) * 0.4}>
        <Sparkle x={n % 2 ? -104 : 104} y={-72} s={1.1} tone={n % 3 ? 'teal' : 'indigo'} />
      </Float>
      <Sparkle x={n % 2 ? 92 : -92} y={-28} s={0.7} delay={0.8} tone="indigo" />
    </svg>
  )
}
