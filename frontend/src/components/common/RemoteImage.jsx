import { useState } from 'react'
import { safeUrl } from '../../utils/format.js'
import Icon from './Icon.jsx'

/** An image from stored data. Without one, or when it fails to load, `fallback` or an icon is shown. */
export default function RemoteImage({ src, alt = '', icon = 'building', className = '', fit = 'cover', fallback }) {
  const url = safeUrl(src)
  const [failedUrl, setFailedUrl] = useState(null)

  if (!url || failedUrl === url) {
    if (fallback) return fallback
    return (
      <span className={`flex items-center justify-center bg-page text-primary ${className}`} aria-hidden="true">
        <Icon name={icon} size={24} />
      </span>
    )
  }
  return (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      className={`${fit === 'contain' ? 'object-contain' : 'object-cover'} ${className}`}
      onError={() => setFailedUrl(url)}
    />
  )
}
