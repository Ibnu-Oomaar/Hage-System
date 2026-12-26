import { useEffect, useRef } from 'react'

/** Fades a page in when the address changes, without remounting it. */
export function usePageEnter(key) {
  const ref = useRef(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    element.classList.remove('page-enter')
    // Reading the size restarts the animation when the class comes back.
    void element.offsetWidth
    element.classList.add('page-enter')
  }, [key])

  return ref
}
