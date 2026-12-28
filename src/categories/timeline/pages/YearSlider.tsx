// The slider over the finished decades, with a dot for every year that has something of the kinds switched on.
import { useMemo } from 'react'
import { FIRST, items, LAST, people } from '../data'
import type { Switch } from '../state'
import styles from '../Timeline.module.css'

const YEARS = Array.from({ length: LAST - FIRST + 1 }, (_, n) => FIRST + n)
/** The years written under the slider: every decade, or every half century once there are many. */
const STEP = YEARS.length > 120 ? 50 : YEARS.length > 60 ? 20 : 10
const LABELS = YEARS.filter((y) => y === FIRST || y === LAST || (y % STEP === 0 && y - FIRST >= STEP / 2 && LAST - y >= STEP / 2))
const at = (y: number) => `${((y - FIRST) / (LAST - FIRST)) * 100}%`

export function YearSlider({ year, onYear, on }: { year: number; onYear: (y: number) => void; on: Set<Switch> }) {
  const dots = useMemo(() => {
    const years = new Set<number>()
    for (const i of items) if (i.year !== null && on.has(i.kind)) years.add(i.year)
    // Of people: the years in which one of them was born or died (somebody is alive in every year).
    if (on.has('people')) for (const p of people) for (const y of [p.born, p.died]) if (y !== null) years.add(y)
    return YEARS.filter((y) => years.has(y))
  }, [on])
  return (
    <div className={styles.slider}>
      <div className={styles.dots} aria-hidden>
        {dots.map((y) => (
          <span key={y} data-dot={y} className={y === year ? styles.dotNow : ''} style={{ left: at(y) }} />
        ))}
      </div>
      <input type="range" min={FIRST} max={LAST} step={1} value={year} onChange={(e) => onYear(Number(e.target.value))} aria-label="Year" />
      <div className={styles.scale} aria-hidden>
        {LABELS.map((y) => (
          <span key={y} style={{ left: at(y) }}>
            {y}
          </span>
        ))}
      </div>
    </div>
  )
}
