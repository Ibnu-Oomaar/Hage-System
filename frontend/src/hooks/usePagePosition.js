import { useEffect, useState } from 'react'

/**
 * How far down the page is scrolled (0 to 1) and the `data-section` name of the
 * section currently in the middle of the screen.
 */
export function usePagePosition(pathname) {
  const [position, setPosition] = useState({ progress: 0, section: '' })

  useEffect(() => {
    let frame = 0
    const measure = () => {
      frame = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      const current = [...document.querySelectorAll('[data-section]')]
        .filter((element) => element.getBoundingClientRect().top < window.innerHeight * 0.5)
        .pop()
      setPosition({
        progress: max > 0 ? Math.min(1, window.scrollY / max) : 0,
        section: current?.dataset.section || '',
      })
    }
    const schedule = () => {
      frame ||= window.requestAnimationFrame(measure)
    }

    schedule()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [pathname])

  return position
}
