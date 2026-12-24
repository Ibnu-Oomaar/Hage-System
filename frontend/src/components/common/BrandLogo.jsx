/*
 * The official HAGE logo files have wide empty margins around the artwork, so
 * they are cropped with CSS to stay legible at small sizes. The artwork and its
 * proportions are unchanged.
 */
const SOURCES = {
  light: { src: '/logo.svg', naturalWidth: 758, naturalHeight: 694 },
  dark: { src: '/hagedark.svg', naturalWidth: 770, naturalHeight: 694 },
}

// y/height/width are in artwork pixels; `center` is the horizontal middle of the art.
const CROPS = {
  nav: { y: 140, width: 480, height: 382, center: { light: 385, dark: 392 } },
  lockup: { y: 135, width: 480, height: 440, center: { light: 385, dark: 392 } },
}

export default function BrandLogo({ variant = 'nav', height = 48, className = '' }) {
  const crop = CROPS[variant]
  const scale = height / crop.height

  return (
    <span
      className={`brand-logo relative inline-block shrink-0 overflow-hidden ${className}`}
      style={{ width: crop.width * scale, height }}
      role="img"
      aria-label="HAGE, discover your future"
    >
      {Object.entries(SOURCES).map(([theme, source]) => (
        <img
          key={theme}
          className={`brand-logo-${theme} absolute`}
          src={source.src}
          alt=""
          width={source.naturalWidth * scale}
          height={source.naturalHeight * scale}
          style={{ left: -(crop.center[theme] - crop.width / 2) * scale, top: -crop.y * scale }}
        />
      ))}
    </span>
  )
}
