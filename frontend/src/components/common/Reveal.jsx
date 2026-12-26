import { useEffect, useRef, useState } from 'react'

const canWatch = () => typeof window !== 'undefined' && 'IntersectionObserver' in window

/** Content that eases into view the first time it is scrolled to. */
export default function Reveal({ as: Element = 'div', delay = 0, from = 'below', className = '', style, children, ...rest }) {
  const ref = useRef(null)
  const [shown, setShown] = useState(() => !canWatch())

  useEffect(() => {
    if (shown) return undefined
    const watcher = new IntersectionObserver(
      (entries) => entries.some((entry) => entry.isIntersecting) && setShown(true),
      { rootMargin: '0px 0px -8% 0px' },
    )
    watcher.observe(ref.current)
    return () => watcher.disconnect()
  }, [shown])

  return (
    <Element
      ref={ref}
      className={`reveal reveal-${from} ${shown ? 'is-shown' : ''} ${className}`}
      style={delay ? { ...style, transitionDelay: `${delay}ms` } : style}
      {...rest}
    >
      {children}
    </Element>
  )
}
