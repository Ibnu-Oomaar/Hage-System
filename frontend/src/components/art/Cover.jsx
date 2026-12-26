import RemoteImage from '../common/RemoteImage.jsx'
import Artwork from './Artwork.jsx'
import BlockCover from './BlockCover.jsx'

/**
 * The picture at the top of a record: its stored image when there is one,
 * otherwise a drawing (`art` names a scene, `seed` makes one up).
 */
export default function Cover({ src, art, seed, alt = '', className = '' }) {
  const drawing = (
    <span className={`cover-art flex items-center justify-center overflow-hidden ${className}`} aria-hidden="true">
      {art ? <Artwork name={art} className="!h-[112%] !w-auto max-w-full" /> : <BlockCover seed={seed} />}
    </span>
  )
  return <RemoteImage src={src} alt={alt} className={className} fallback={drawing} />
}
