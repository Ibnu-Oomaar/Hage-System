import { PHOTOS } from '../../constants/photos.js'
import {
  Advisors, Assessment, Campus, Compare, Contact, Guidance, Journey, Library, Lost, Questions, Secure,
} from './scenes.jsx'

/* name: [drawing, viewBox] */
const SCENES = {
  campus: [Campus, '-256 -212 512 388'],
  assessment: [Assessment, '-232 -252 464 422'],
  guidance: [Guidance, '-232 -232 464 400'],
  compare: [Compare, '-240 -214 480 386'],
  advisors: [Advisors, '-232 -196 464 366'],
  journey: [Journey, '-244 -212 488 386'],
  library: [Library, '-232 -202 464 372'],
  questions: [Questions, '-232 -222 464 392'],
  contact: [Contact, '-232 -206 464 376'],
  secure: [Secure, '-228 -204 456 368'],
  lost: [Lost, '-214 -222 428 380'],
}

/**
 * One of HAGE's illustrations, or your own photo when one is named in
 * constants/photos.js. Give a `title` only when the picture says something the
 * text around it does not.
 */
export default function Artwork({ name, title, className = '' }) {
  if (PHOTOS[name]) {
    return <img src={PHOTOS[name]} alt={title || ''} loading="lazy" className={`aspect-[4/3] w-full rounded-3xl object-cover ${className}`} />
  }

  const [Scene, viewBox] = SCENES[name] || SCENES.campus
  return (
    <svg
      className={`art ${className}`}
      viewBox={viewBox}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      xmlns="http://www.w3.org/2000/svg"
    >
      <Scene />
    </svg>
  )
}
