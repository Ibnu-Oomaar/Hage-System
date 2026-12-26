/*
 * HAGE's illustrations. Each one is drawn around the origin on the same kind of
 * slab, so they read as places in one small town.
 */
import { at, iso, onLeft, onRight, shape } from './geometry.js'
import { Box, Cap, Drum, Float, Gable, Line, Person, Platform, Pyramid, Sheet, Sparkle, Tick, Tree } from './iso.jsx'

function ChecklistSheet({ x, y, delay = 0 }) {
  return (
    <Sheet x={x} y={y} w={100} h={72}>
      {[0, 1, 2].map((row) => (
        <g key={row}>
          <Tick x={17} y={17 + row * 19} s={0.75} delay={delay + row * 0.35} />
          <Line x={31} y={14 + row * 19} w={row === 1 ? 44 : 56} />
        </g>
      ))}
    </Sheet>
  )
}

function BubbleSheet({ x, y, tone = 'sheet', w = 92 }) {
  const filled = tone === 'indigo'
  return (
    <g transform={`translate(${x} ${y})`}>
      <path className={filled ? 'art-indigo-l' : 'art-sheet'} d="M14 40 L10 60 L34 46 Z" />
      <rect className="art-sheet-shadow" x="4" y="8" width={w} height="48" rx="16" />
      <rect className={filled ? 'art-indigo-l' : 'art-sheet'} width={w} height="48" rx="16" />
      <Line x={16} y={14} w={w - 34} tone={filled ? 'white' : 'indigo'} />
      <Line x={16} y={28} w={w - 50} tone={filled ? 'white' : 'muted'} />
    </g>
  )
}

function Flag({ x, y, z = 0, h = 92, tone = 'indigo' }) {
  return (
    <g>
      <path className="art-limb" style={{ strokeWidth: 3 }} d={`M${iso(x, y, z).join(' ')}L${iso(x, y, z + h).join(' ')}`} />
      <path className={`art-${tone}-l`} d={shape([x, y, z + h], [x, y - 34, z + h - 9], [x, y, z + h - 20])} />
    </g>
  )
}

/* The main campus: a columned hall, a clock tower, a path and people on it. */
export function Campus() {
  return (
    <>
      <Platform size={260} />
      <path className="art-stone-l" d={shape([-34, 2, 0], [4, 2, 0], [4, 130, 0], [-34, 130, 0])} />
      <Tree x={-112} y={-78} s={1.1} />
      <Box x={-94} y={-94} w={158} d={96} h={8} />
      <Box x={-86} y={-90} z={8} w={142} d={66} h={70} />
      <g transform={onLeft(-86, -24, 40)}>
        <rect className="art-indigo-r" x="57" y="0" width="28" height="32" rx="3" />
        <rect className="art-teal-l" x="70" y="0" width="2" height="32" />
      </g>
      <g transform={onRight(56, -24, 62)}>
        {[9, 29, 49].map((u) => (
          <rect key={u} className="art-indigo-t" x={u} y="0" width="11" height="24" rx="5" />
        ))}
      </g>
      {[-82, -58, -34, 2, 26, 50].map((x) => (
        <Box key={x} x={x} y={-16} z={8} w={7} d={7} h={58} />
      ))}
      <Box x={-90} y={-22} z={66} w={150} d={16} h={9} />
      <Gable x={-92} y={-96} z={75} w={154} d={92} h={38} />
      <g transform={onRight(62, -28, 100)}>
        <circle className="art-stone-t" cx="22" cy="10" r="9" />
      </g>
      <Box x={-44} y={2} w={58} d={12} h={4} />

      <Box x={72} y={-112} w={42} d={42} h={116} />
      <g transform={onLeft(72, -70, 100)}>
        <rect className="art-indigo-t" x="8" y="14" width="10" height="20" rx="5" />
        <rect className="art-indigo-t" x="24" y="14" width="10" height="20" rx="5" />
        <rect className="art-indigo-t" x="8" y="48" width="10" height="20" rx="5" />
        <rect className="art-indigo-t" x="24" y="48" width="10" height="20" rx="5" />
      </g>
      <g transform={onRight(114, -70, 104)}>
        <circle className="art-sheet" cx="21" cy="14" r="13" />
        <path className="art-stroke" d="M21 6 V14 L27 17" />
      </g>
      <Pyramid x={67} y={-117} z={116} w={52} d={52} h={46} />

      <Tree x={-112} y={6} />
      <Tree x={-108} y={60} s={0.85} />
      <Tree x={104} y={-24} s={1.05} />
      <Tree x={108} y={30} s={0.8} />
      <Flag x={70} y={98} />
      <Person x={-22} y={50} tone="indigo" />
      <Person x={-2} y={76} tone="teal" flip />
      <Person x={62} y={44} tone="teal" />
      <Box x={70} y={30} w={30} d={12} h={9} tone="indigo" />

      <Float>
        <g transform="translate(-112 -150) rotate(-8)">
          <Cap s={1.05} />
        </g>
      </Float>
      <Float delay={1.4} slow>
        <ChecklistSheet x={-246} y={-104} delay={0.6} />
      </Float>
      <Float delay={0.7}>
        <BubbleSheet x={156} y={-76} tone="indigo" />
      </Float>
      <Sparkle x={-40} y={-196} s={1.1} />
      <Sparkle x={222} y={-130} s={0.8} delay={1.1} tone="indigo" />
      <Sparkle x={-214} y={40} s={0.7} delay={0.5} tone="indigo" />
    </>
  )
}

/* A tall answer sheet, a giant pencil and growing result bars. */
export function Assessment() {
  const rows = [46, 76, 106, 136]
  return (
    <>
      <Platform />
      <Tree x={44} y={-108} />
      <Box x={-92} y={-70} w={140} d={14} h={158} />
      <g transform={onLeft(-92, -56, 158)}>
        <rect className="art-ink-t" x="48" y="-9" width="44" height="20" rx="7" />
        <Line x={18} y={22} w={72} h={10} tone="indigo" />
        {rows.map((v, index) => (
          <g key={v}>
            {index < 3 ? <Tick x={28} y={v + 4} delay={0.4 + index * 0.45} /> : <circle className="art-muted-fill" cx="28" cy={v + 4} r="9" />}
            <Line x={46} y={v - 3} w={index === 2 ? 52 : 74} />
            <Line x={46} y={v + 8} w={index === 1 ? 34 : 46} h={4} />
          </g>
        ))}
      </g>

      <g transform="translate(-164 30) rotate(24)">
        <ellipse className="art-shadow" cx="0" cy="58" rx="16" ry="6" />
        <path className="art-teal-l" d="M-11 -62 H0 V34 H-11 Z" />
        <path className="art-teal-r" d="M0 -62 H11 V34 H0 Z" />
        <path className="art-stone-r" d="M-11 34 H11 L0 60 Z" />
        <path className="art-ink-t" d="M-4 51 H4 L0 60 Z" />
        <rect className="art-stone-l" x="-11" y="-70" width="22" height="9" />
        <rect className="art-indigo-l" x="-11" y="-86" width="22" height="17" rx="6" />
      </g>

      <g className="art-grow" style={{ animationDelay: '0.2s' }}>
        <Box x={52} y={6} w={28} d={28} h={34} tone="teal" />
      </g>
      <g className="art-grow" style={{ animationDelay: '0.45s' }}>
        <Box x={84} y={6} w={28} d={28} h={70} tone="indigo" />
      </g>
      <g className="art-grow" style={{ animationDelay: '0.7s' }}>
        <Box x={52} y={40} w={28} d={28} h={18} tone="indigo" />
      </g>
      <g className="art-grow" style={{ animationDelay: '0.95s' }}>
        <Box x={84} y={40} w={28} d={28} h={48} tone="teal" />
      </g>

      <Person x={-24} y={48} tone="indigo" />
      <Float>
        <Sheet x={84} y={-176} w={108} h={74}>
          <circle className="art-muted-fill" cx="32" cy="37" r="22" />
          <path className="art-teal-l" d="M32 37 V15 A22 22 0 1 1 11 44 Z" />
          <circle className="art-sheet" cx="32" cy="37" r="11" />
          <Line x={64} y={26} w={30} tone="indigo" />
          <Line x={64} y={40} w={22} />
        </Sheet>
      </Float>
      <Sparkle x={-150} y={-132} />
      <Sparkle x={196} y={-40} s={0.75} delay={0.9} tone="indigo" />
    </>
  )
}

/* A desk with a laptop, and the AI above it. */
export function Guidance() {
  return (
    <>
      <defs>
        <radialGradient id="art-orb" cx="32%" cy="28%" r="78%">
          <stop offset="0" stopColor="#40d8c0" />
          <stop offset="0.55" stopColor="#635bdb" />
          <stop offset="1" stopColor="#10182f" />
        </radialGradient>
      </defs>
      <Platform />
      <Tree x={36} y={-110} />
      {[[-78, -52], [66, -52], [-78, 28], [66, 28]].map(([x, y]) => (
        <Box key={`${x}${y}`} x={x} y={y} w={8} d={8} h={40} tone="ink" />
      ))}
      <Box x={-84} y={-58} z={40} w={164} d={100} h={8} />
      <Box x={-38} y={-28} z={48} w={82} d={6} h={60} tone="ink" />
      <g transform={onLeft(-38, -22, 108)}>
        <rect className="art-sheet" x="4" y="4" width="74" height="51" rx="4" />
        <rect className="art-muted-fill" x="10" y="11" width="40" height="10" rx="5" />
        <rect className="art-indigo-l" x="30" y="25" width="42" height="10" rx="5" />
        <rect className="art-muted-fill" x="10" y="39" width="50" height="10" rx="5" />
      </g>
      <Box x={-38} y={-20} z={48} w={82} d={48} h={4} tone="stone" />
      <Box x={48} y={-48} z={48} w={26} d={34} h={7} tone="teal" />
      <Box x={50} y={-46} z={55} w={24} d={30} h={7} tone="indigo" />
      <Drum x={-66} y={18} z={48} r={7} h={14} tone="teal" />
      <Person x={96} y={30} tone="teal" />
      <Tree x={-104} y={64} s={0.8} />

      <circle className="art-stroke art-ring" cx="0" cy="-158" r="36" />
      <circle className="art-stroke art-ring" style={{ animationDelay: '1.5s' }} cx="0" cy="-158" r="36" />
      <Float>
        <circle cx="0" cy="-158" r="36" fill="url(#art-orb)" />
        <Sparkle x={0} y={-158} s={1.2} tone="stone" />
      </Float>
      <Float delay={1} slow>
        <BubbleSheet x={-196} y={-138} />
      </Float>
      <Float delay={2}>
        <BubbleSheet x={96} y={-128} tone="indigo" w={104} />
      </Float>
      <Sparkle x={-52} y={-216} s={0.8} delay={0.6} />
      <Sparkle x={70} y={-204} s={1} delay={1.6} tone="indigo" />
    </>
  )
}

/* Two choices on two plinths, and someone weighing them. */
export function Compare() {
  return (
    <>
      <Platform size={260} />
      <Box x={20} y={-104} w={88} d={88} h={46} />
      <Box x={36} y={-88} z={46} w={56} d={50} h={50} />
      <Gable x={32} y={-92} z={96} w={64} d={58} h={28} tone="indigo" />
      <g transform={onLeft(36, -38, 82)}>
        {[8, 24, 40].map((u) => (
          <rect key={u} className="art-indigo-t" x={u} y="0" width="9" height="16" rx="4" />
        ))}
        <rect className="art-indigo-r" x="21" y="20" width="14" height="16" />
      </g>

      <Box x={-108} y={-16} w={88} d={88} h={30} />
      <Box x={-92} y={0} z={30} w={56} d={50} h={42} />
      <Gable x={-96} y={-4} z={72} w={64} d={58} h={26} tone="teal" />
      <g transform={onLeft(-92, 50, 62)}>
        {[8, 24, 40].map((u) => (
          <rect key={u} className="art-teal-t" x={u} y="0" width="9" height="14" rx="4" />
        ))}
        <rect className="art-teal-r" x="21" y="18" width="14" height="14" />
      </g>

      <Person x={50} y={60} tone="indigo" />
      <Tree x={-100} y={-90} />
      <Tree x={106} y={40} s={0.85} />

      <Float>
        <Sheet x={-28} y={-176} w={58} h={58}>
          <path className="art-stroke" d="M22 16 V42 M15 35 L22 42 L29 35 M37 42 V16 M30 23 L37 16 L44 23" />
        </Sheet>
      </Float>
      <Float delay={1.2} slow>
        <ChecklistSheet x={-228} y={-132} delay={0.4} />
      </Float>
      <Float delay={2.1} slow>
        <ChecklistSheet x={128} y={-150} delay={1.2} />
      </Float>
      <Sparkle x={-84} y={-176} s={0.8} delay={0.3} />
      <Sparkle x={92} y={-198} s={0.9} delay={1.4} tone="indigo" />
    </>
  )
}

/* A student and an advisor talking across a table. */
export function Advisors() {
  return (
    <>
      <Platform />
      <Box x={-116} y={-118} w={128} d={26} h={104} />
      <g transform={onLeft(-116, -92, 104)}>
        {[12, 44, 76].map((v, shelf) => (
          <g key={v}>
            <rect className="art-stone-r" x="8" y={v + 20} width="112" height="3" />
            {[0, 1, 2, 3, 4, 5, 6].map((book) => (
              <rect
                key={book}
                className={(book + shelf) % 3 === 0 ? 'art-teal-l' : (book + shelf) % 3 === 1 ? 'art-indigo-l' : 'art-muted-fill'}
                x={12 + book * 15}
                y={v + ((book + shelf) % 2) * 4}
                width="10"
                height={20 - ((book + shelf) % 2) * 4}
              />
            ))}
          </g>
        ))}
      </g>
      <Tree x={96} y={-100} />

      <Box x={-86} y={0} w={30} d={30} h={20} tone="indigo" />
      <Box x={0} y={-86} w={30} d={30} h={20} tone="teal" />
      <Person x={-70} y={14} z={24} tone="indigo" />
      <Person x={14} y={-70} z={24} tone="teal" flip />
      <Drum x={0} y={0} r={9} h={34} tone="ink" />
      <Drum x={0} y={0} z={34} r={44} h={7} />
      <Drum x={-14} y={6} z={41} r={6} h={9} tone="teal" />
      <Box x={2} y={-20} z={41} w={22} d={28} h={3} tone="indigo" />
      <Tree x={-100} y={76} s={0.8} />

      <Float>
        <BubbleSheet x={-176} y={-164} w={104} />
      </Float>
      <Float delay={1.5}>
        <BubbleSheet x={72} y={-170} tone="indigo" w={104} />
      </Float>
      <Sparkle x={-18} y={-148} delay={0.8} />
    </>
  )
}

/* Steps up to a goal, with a signpost showing there is more than one way. */
export function Journey() {
  const steps = [4, 3, 2, 1, 0]
  return (
    <>
      <Platform size={260} />
      <Tree x={-108} y={-104} s={1.1} />
      {steps.map((i) => (
        <g key={i} className="art-drop" style={{ animationDelay: `${i * 0.15}s` }}>
          <Box x={-24} y={60 - i * 38} w={72} d={38} h={17 * (i + 1)} tone={i === 4 ? 'indigo' : 'stone'} />
          <path className="art-teal-l" d={shape([-24, 98 - i * 38, 17 * (i + 1)], [48, 98 - i * 38, 17 * (i + 1)], [48, 92 - i * 38, 17 * (i + 1)], [-24, 92 - i * 38, 17 * (i + 1)])} />
        </g>
      ))}
      <Flag x={12} y={-74} z={85} h={66} tone="teal" />
      <Person x={14} y={44} z={34} tone="indigo" />
      <Person x={40} y={100} tone="teal" />

      <g>
        <path className="art-limb" d={`M${iso(-86, 24, 0).join(' ')}L${iso(-86, 24, 86).join(' ')}`} />
        <g transform={`translate(${iso(-86, 24, 78).join(' ')})`}>
          <path className="art-indigo-l" d="M-34 -9 H16 L28 0 L16 9 H-34 Z" />
          <Line x={-24} y={-3} w={32} tone="white" />
        </g>
        <g transform={`translate(${iso(-86, 24, 54).join(' ')})`}>
          <path className="art-teal-l" d="M34 -9 H-16 L-28 0 L-16 9 H34 Z" />
          <Line x={-6} y={-3} w={30} tone="white" />
        </g>
      </g>
      <Tree x={-106} y={84} s={0.85} />
      <Tree x={108} y={-16} />
      <Tree x={104} y={42} s={0.75} />

      <Float slow>
        <path className="art-sheet" d="M-190 -116 c-20 0 -20 -28 2 -28 c2 -24 40 -26 46 -4 c24 -4 30 32 4 32 Z" />
      </Float>
      <Float delay={2} slow>
        <path className="art-sheet" d="M132 -152 c-17 0 -17 -24 2 -24 c2 -20 34 -22 39 -3 c20 -3 25 27 3 27 Z" />
      </Float>
      <Sparkle x={24} y={-190} />
      <Sparkle x={-50} y={-150} s={0.75} delay={1.2} tone="indigo" />
    </>
  )
}

function Book({ x, y, z, w, d, h = 26, tone }) {
  return (
    <g>
      <Box x={x} y={y} z={z} w={w} d={d} h={h} tone={tone} />
      <g transform={onLeft(x, y + d, z + h - 5)}>
        <rect className="art-stone-t" x="10" y="0" width={w - 10} height={h - 10} />
        <path className="art-muted-fill" d={`M10 ${(h - 10) / 2} H${w} v1.5 H10 Z`} />
      </g>
      <g transform={onRight(x + w, y + d, z + h - 5)}>
        <rect className="art-stone-l" x="0" y="0" width={d - 8} height={h - 10} />
      </g>
    </g>
  )
}

/* Faculties: a stack of study books under a graduation cap. */
export function Library() {
  return (
    <>
      <Platform />
      <Tree x={28} y={-110} />
      <Book x={-78} y={-60} z={0} w={140} d={104} tone="indigo" />
      <Book x={-68} y={-52} z={26} w={124} d={92} tone="teal" />
      <Book x={-72} y={-56} z={52} w={130} d={98} tone="ink" />
      <Book x={-60} y={-46} z={78} w={108} d={80} h={22} tone="indigo" />
      <Float>
        <g transform={`${at(-4, -10, 134)} rotate(-6)`}>
          <Cap s={1.35} />
        </g>
      </Float>

      <path className="art-limb" d={`M${iso(92, -70, 0).join(' ')}L${iso(92, -70, 104).join(' ')}`} />
      <g transform={`translate(${iso(92, -70, 104).join(' ')})`}>
        <path className="art-teal-l" d="M-22 14 L-10 -8 H10 L22 14 Z" />
        <path className="art-teal-r" d="M0 -8 H10 L22 14 H0 Z" />
      </g>
      <Person x={96} y={36} tone="indigo" />
      <Person x={-30} y={88} tone="teal" />
      <Box x={54} y={72} w={34} d={24} h={8} tone="teal" />
      <Box x={57} y={74} z={8} w={30} d={21} h={8} tone="indigo" />
      <Tree x={-108} y={52} s={0.85} />

      <Float delay={1.3} slow>
        <g transform="translate(-176 -112) rotate(-14)">
          <rect className="art-indigo-l" width="48" height="62" rx="6" />
          <rect className="art-stone-t" x="6" y="4" width="38" height="54" rx="3" />
          <Line x={13} y={16} w={24} tone="indigo" />
          <Line x={13} y={28} w={24} />
          <Line x={13} y={40} w={16} />
        </g>
      </Float>
      <Sparkle x={-88} y={-182} />
      <Sparkle x={126} y={-168} s={0.8} delay={1} tone="indigo" />
    </>
  )
}

/* Frequent questions. */
export function Questions() {
  const mark = { fill: '#ffffff', fontWeight: 700, textAnchor: 'middle', dominantBaseline: 'central', fontFamily: 'inherit' }
  return (
    <>
      <Platform />
      <Box x={-70} y={-74} w={104} d={104} h={104} tone="indigo" />
      <g transform={onLeft(-70, 30, 104)}>
        <text x="52" y="54" fontSize="72" style={mark}>?</text>
      </g>
      <g transform={onRight(34, 30, 104)}>
        <text x="52" y="54" fontSize="56" style={mark} opacity="0.7">?</text>
      </g>
      <Person x={-18} y={-30} z={104} tone="teal" />

      <g className="art-drop" style={{ animationDelay: '0.2s' }}>
        <Box x={58} y={22} w={50} d={50} h={50} tone="teal" />
        <g transform={onLeft(58, 72, 50)}>
          <text x="25" y="26" fontSize="34" style={mark}>!</text>
        </g>
      </g>
      <g className="art-drop" style={{ animationDelay: '0.4s' }}>
        <Box x={-98} y={62} w={40} d={40} h={30} />
      </g>
      <Person x={4} y={86} tone="indigo" />
      <Tree x={108} y={-60} s={0.8} />

      <Float>
        <BubbleSheet x={-204} y={-126} tone="indigo" />
      </Float>
      <Float delay={1.6} slow>
        <ChecklistSheet x={108} y={-150} delay={0.5} />
      </Float>
      <Sparkle x={2} y={-206} />
    </>
  )
}

/* Getting in touch: a letter, a paper plane and a place on the map. */
export function Contact() {
  return (
    <>
      <Platform />
      <Tree x={40} y={-104} />
      <Box x={-92} y={-42} w={150} d={16} h={104} />
      <g transform={onLeft(-92, -26, 104)}>
        <path className="art-muted-fill" d="M0 104 L60 52 H90 L150 104 Z" opacity="0.5" />
        <path className="art-stroke" d="M4 6 L75 62 L146 6" />
        <circle className="art-teal-l" cx="75" cy="62" r="14" />
        <path className="art-tick" d="M69 62 L73 66 L81 58" />
      </g>

      <path className="art-trail" d="M-40 -116 C 10 -214, 92 -108, 158 -168" />
      <Float>
        <g transform="translate(170 -178) rotate(-14)">
          <path className="art-indigo-l" d="M-24 4 L28 -14 L4 22 L-2 8 Z" />
          <path className="art-indigo-r" d="M-2 8 L28 -14 L4 22 Z" />
        </g>
      </Float>

      <ellipse className="art-shadow" cx={iso(88, 40)[0]} cy={iso(88, 40)[1]} rx="20" ry="8" />
      <Float delay={0.6}>
        <g transform={at(88, 40, 8)}>
          <path className="art-teal-l" d="M0 0 C-8 -18 -24 -28 -24 -46 a24 24 0 1 1 48 0 C24 -28 8 -18 0 0 Z" />
          <circle className="art-sheet" cx="0" cy="-47" r="9" />
        </g>
      </Float>

      <Box x={-86} y={62} w={8} d={8} h={40} tone="ink" />
      <Box x={-102} y={52} z={40} w={40} d={28} h={26} tone="indigo" />
      <Person x={14} y={66} tone="indigo" />
      <Tree x={104} y={-54} s={0.85} />
      <Float delay={1.8} slow>
        <BubbleSheet x={-206} y={-122} />
      </Float>
      <Sparkle x={-60} y={-176} />
      <Sparkle x={206} y={-60} s={0.75} delay={1} tone="indigo" />
    </>
  )
}

/* Accounts and passwords. */
export function Secure() {
  return (
    <>
      <Platform size={240} />
      <Tree x={-98} y={-90} />
      <Box x={-46} y={-46} w={92} d={92} h={14} />
      <Float>
        <g transform="translate(0 -96)">
          <path className="art-indigo-l" d="M0 -76 L60 -54 V-6 C60 36 32 60 0 76 Z" />
          <path className="art-indigo-t" d="M0 -76 L-60 -54 V-6 C-60 36 -32 60 0 76 Z" />
          <circle className="art-sheet" cy="-4" r="30" />
          <path className="art-stroke art-draw" style={{ strokeWidth: 6, animationDelay: '0.5s' }} pathLength="1" d="M-13 -4 L-4 6 L15 -14" />
        </g>
      </Float>
      <path className="art-stroke" style={{ stroke: 'var(--art-limb)', strokeWidth: 7 }} d={`M${iso(58, 56, 38).join(' ')}c0 -30 32 -18 30 -2`} />
      <Box x={52} y={46} w={42} d={24} h={38} tone="teal" />
      <Person x={-64} y={52} tone="teal" />
      <Tree x={100} y={-36} s={0.8} />
      <Float delay={1.4} slow>
        <Sheet x={-196} y={-134} w={108} h={68}>
          <circle className="art-indigo-l" cx="24" cy="30" r="13" />
          <Line x={44} y={20} w={46} tone="indigo" />
          <Line x={44} y={34} w={34} />
          <Line x={14} y={52} w={80} h={5} />
        </Sheet>
      </Float>
      <Float delay={0.6}>
        <Sheet x={96} y={-146} w={98} h={36}>
          {[0, 1, 2, 3, 4].map((dot) => (
            <circle key={dot} className="art-indigo-l" cx={18 + dot * 16} cy="18" r="4.5" />
          ))}
        </Sheet>
      </Float>
      <Sparkle x={-84} y={-186} />
      <Sparkle x={86} y={-194} s={0.8} delay={1.1} tone="indigo" />
    </>
  )
}

/* A missing page. */
export function Lost() {
  return (
    <>
      <Platform size={220} />
      <Tree x={34} y={-92} />
      <Drum x={0} y={0} r={6} h={132} tone="ink" />
      <g transform={`translate(${iso(0, 0, 124).join(' ')})`}>
        <path className="art-indigo-l" d="M-12 -12 H62 L76 0 L62 12 H-12 Z" />
        <Line x={4} y={-3} w={42} tone="white" />
      </g>
      <g transform={`translate(${iso(0, 0, 94).join(' ')})`}>
        <path className="art-teal-l" d="M12 -12 H-62 L-76 0 L-62 12 H12 Z" />
        <Line x={-48} y={-3} w={42} tone="white" />
      </g>
      <Person x={48} y={48} tone="indigo" />
      <Box x={-70} y={40} w={34} d={34} h={20} />
      <Tree x={78} y={-30} s={0.8} />
      <Float>
        <text x="-4" y="-164" fontSize="54" fontWeight="700" textAnchor="middle" className="art-indigo-fill">?</text>
      </Float>
      <Sparkle x={-106} y={-118} />
      <Sparkle x={112} y={-134} s={0.8} delay={1} tone="indigo" />
    </>
  )
}
