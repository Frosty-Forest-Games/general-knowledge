// The country list: by region (A–Z inside, each region can be folded) or one A–Z list
// with a letter index down the side. Favourites come first in both.
import { useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useSetting, useStoredList } from '../../../app/settings'
import { countryIndex } from '../data'
import { byName, byRegion, norm } from '../lists'
import { RegionMap } from '../../../maps/RegionMap'
import { CountryRow } from './CountryRow'
import styles from './Read.module.css'

type Mode = 'region' | 'az'

export function ListPage() {
  const [mode, setMode] = useSetting<Mode>('listMode', 'region')
  const [collapsed, toggleRegion] = useStoredList('collapsedRegions')
  const [favourites] = useStoredList('favourites')
  const favEntries = byName.filter((e) => favourites.includes(e.iso3))
  const ready = countryIndex.filter((e) => e.hasData).length

  return (
    <>
      <h1 className={styles.title}>Countries</h1>
      <div className={styles.segmented} role="radiogroup" aria-label="List order">
        {(['region', 'az'] as const).map((m) => (
          <button key={m} role="radio" aria-checked={mode === m} className={mode === m ? styles.segOn : ''} onClick={() => setMode(m)}>
            {m === 'region' ? 'By region' : 'A–Z'}
          </button>
        ))}
      </div>
      <p className={styles.note}>
        <span className={styles.ready}>●</span> full page ready ({ready} of {countryIndex.length})
      </p>

      {favEntries.length > 0 && (
        <section className={styles.group}>
          <h2 className={styles.groupTitle}>★ Favourites</h2>
          <div className={styles.list}>
            {favEntries.map((e) => (
              <CountryRow key={e.iso3} e={e} from={mode} />
            ))}
          </div>
        </section>
      )}

      {mode === 'region' ? (
        byRegion.map(({ region, countries }) => {
          const open = !collapsed.includes(region)
          return (
            <section key={region} className={styles.group}>
              <button className={styles.regionHead} aria-expanded={open} onClick={() => toggleRegion(region)}>
                <RegionMap places={countries} />
                <span className={styles.regionName}>
                  {region}
                  <small>
                    {countries.length} {countries.length === 1 ? 'country' : 'countries'}
                  </small>
                </span>
                <span className={styles.fold} aria-hidden>
                  ›
                </span>
              </button>
              {open && (
                <div className={styles.list}>
                  {countries.map((e) => (
                    <CountryRow key={e.iso3} e={e} from="region" />
                  ))}
                </div>
              )}
            </section>
          )
        })
      ) : (
        <AZ />
      )}
    </>
  )
}

function AZ() {
  const groups = useMemo(() => {
    const m = new Map<string, typeof byName>()
    for (const e of byName) {
      const letter = norm(e.en)[0].toUpperCase()
      if (!m.has(letter)) m.set(letter, [])
      m.get(letter)!.push(e)
    }
    return [...m]
  }, [])
  const indexRef = useRef<HTMLDivElement>(null)

  const jump = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y) as HTMLElement | null
    const letter = el?.dataset.letter
    if (letter) document.getElementById(`letter-${letter}`)?.scrollIntoView({ block: 'start' })
  }

  return (
    <>
      {groups.map(([letter, list]) => (
        <section key={letter} id={`letter-${letter}`} className={styles.letterGroup}>
          <h2 className={styles.letter}>{letter}</h2>
          <div className={styles.list}>
            {list.map((e) => (
              <CountryRow key={e.iso3} e={e} from="az" />
            ))}
          </div>
        </section>
      ))}
      {/* Tap or slide a finger down the letters to jump. */}
      {createPortal(
        <div
          ref={indexRef}
          className={styles.sideIndex}
          aria-label="Jump to letter"
          onPointerDown={(e) => {
            indexRef.current?.setPointerCapture(e.pointerId)
            jump(e.clientX, e.clientY)
          }}
          onPointerMove={(e) => e.buttons && jump(indexRef.current!.getBoundingClientRect().left + 10, e.clientY)}
        >
          {groups.map(([letter]) => (
            <button key={letter} data-letter={letter} aria-label={`Letter ${letter}`} onClick={(e) => jump(e.clientX, e.clientY)}>
              {letter}
            </button>
          ))}
        </div>,
        document.body,
      )}
    </>
  )
}
