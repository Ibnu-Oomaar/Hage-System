import { useCallback, useState } from 'react'

/** A ref and the live pixel width of the element it is attached to. */
export function useElementWidth() {
  const [width, setWidth] = useState(0)
  const ref = useCallback((node) => {
    if (!node) return undefined
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return [ref, width]
}
