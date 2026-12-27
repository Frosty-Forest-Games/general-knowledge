// The main screen: the year, the slider, the four switches, and what belongs to the year.
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { usePageSources } from '../../../sources/Sources'
import { earlier, FIRST, goingOn, inYear, kinds, LAST, regions } from '../data'
import { KINDS, type IndexItem, type Kind } from '../schema'
import { currentYear, setYear, useSwitches, useYear } from '../state'
import { useYearSteps } from '../swipe'
import { Lifelines } from './Lifelines'
import { ItemRow, OngoingRow, Switches } from './parts'
import { YearSlider } from './YearSlider'
import styles from '../Timeline.module.css'

export function SliderPage() {
  const [params, setParams] = useSearchParams()
  const asked = Number(params.get('year'))
  const year = useYear()
  const switches = useSwitches()
  const steps = useYearSteps((s) => setYear(currentYear() + s))
  usePageSources('timeline', String(year))

  // A link to one year: go there once, then the slider is free again.
  useEffect(() => {
    if (!asked) return
    setYear(asked)
    setParams({}, { replace: true })
  }, [asked, setParams])

  const lasting = goingOn(year)
  return (
    <div {...steps} className={styles.sliderPage}>
      <div className={styles.dial}>
        <div className={styles.yearRow}>
          <button type="button" onClick={() => setYear(year - 1)} disabled={year === FIRST} aria-label="Previous year">
            ‹
          </button>
          <h1 aria-live="polite">{year}</h1>
          <button type="button" onClick={() => setYear(year + 1)} disabled={year === LAST} aria-label="Next year">
            ›
          </button>
        </div>
        <YearSlider year={year} onYear={setYear} on={switches.on} />
      </div>

      <Switches value={switches} />
      <Link to={`/timeline/year/${year}`} className={styles.openYear}>
        Open {year}, region by region <span aria-hidden>›</span>
      </Link>

      {switches.on.size === 0 && <p className={styles.nothing}>Everything is switched off. Tap a switch above to see something.</p>}
      {kinds.map((k) => switches.on.has(k) && <Highlights key={k} kind={k} year={year} />)}

      {switches.on.has('event') && lasting.length > 0 && <GoingOn list={lasting} />}
      {switches.on.has('people') && <Lifelines year={year} />}
    </div>
  )
}

function Highlights({ kind, year }: { kind: Kind; year: number }) {
  const mine = inYear(year, kind)
  const top = mine.filter((i) => i.highlight)
  // Nothing of this kind in the year: the last one before it, in grey.
  const last = mine.length ? null : earlier(year, kind)
  if (!mine.length && !last) return null
  return (
    <section>
      <h2>{KINDS[kind]}</h2>
      <ul>
        {(top.length ? top : mine).map((i) => (
          <ItemRow key={i.id} i={i} sourced />
        ))}
        {last && <ItemRow i={last.item} late={`${last.years} ${last.years === 1 ? 'year' : 'years'} earlier`} />}
      </ul>
    </section>
  )
}

/** What lasts several years: first one from each region (the shortest, so the one that belongs to this time most), the others on a tap. */
function GoingOn({ list }: { list: IndexItem[] }) {
  const [all, setAll] = useState(false)
  const length = (i: IndexItem) => i.span!.to - i.span!.from
  const sorted = [...list].sort((a, b) => regions.indexOf(a.region) - regions.indexOf(b.region) || length(a) - length(b))
  const first = sorted.filter((i, n) => i.region !== sorted[n - 1]?.region)
  const more = list.length - first.length
  return (
    <section>
      <h2>Going on at the time</h2>
      <ul>
        {(all ? sorted : first).map((i) => (
          <OngoingRow key={i.id} i={i} />
        ))}
      </ul>
      {more > 0 && (
        <button type="button" className={styles.more} aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? 'Show fewer' : `${more} more`}
        </button>
      )}
    </section>
  )
}
