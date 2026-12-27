// Moving by one year: a quick sideways swipe (as on the country pages) or the arrow keys.
import { useEffect, useRef } from 'react'

/** onStep(1): the next year, onStep(-1): the previous one. Spread the result on the page's element. */
export function useYearSteps(onStep: (step: 1 | -1) => void) {
  const step = useRef(onStep)
  step.current = onStep
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      // The slider moves by itself when it has the focus; an open picture or source uses the keys for itself.
      if ((e.target as Element).closest?.('input, select, textarea') || document.querySelector('[role=dialog]')) return
      e.preventDefault()
      step.current(e.key === 'ArrowRight' ? 1 : -1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  const start = useRef<{ x: number; y: number; t: number } | null>(null)
  return {
    onTouchStart: (e: React.TouchEvent) => {
      const free = e.touches.length === 1 && !(e.target as Element).closest('[role=dialog], input')
      start.current = free ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const s = start.current
      start.current = null
      if (!s) return
      const dx = e.changedTouches[0].clientX - s.x
      const dy = e.changedTouches[0].clientY - s.y
      if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy) && Date.now() - s.t < 700) step.current(dx < 0 ? 1 : -1)
    },
  }
}
