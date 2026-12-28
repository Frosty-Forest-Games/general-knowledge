// One year, region by region. Closing it returns to the same year on the slider.
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Src, usePageSources } from '../../../sources/Sources'
import { ageIn, clampYear, dateText, FIRST, goingOn, inYear, isAlive, itemOf, kinds, LAST, loadYear, people, personOf, regions } from '../data'
import { REGIONS, type IndexItem, type IndexPerson, type Region, type YearFile } from '../schema'
import { setYear, usePins, useSwitches } from '../state'
import { useYearSteps } from '../swipe'
import { ageText, ItemRow, OngoingRow, PersonRow, Switches } from './parts'
import styles from '../Timeline.module.css'

/** Of the living, the first this many of a region are shown at once; the others with "Show everything". */
const PEOPLE = 2

export function YearPage() {
  const year = clampYear(Number(useParams().year) || FIRST)
  const navigate = useNavigate()
  const switches = useSwitches()
  const { pins } = usePins()
  const [all, setAll] = useState(false)
  const [file, setFile] = useState<YearFile | null>(null)
  // The year view replaces itself, so Back always closes it.
  const go = (s: 1 | -1) => clampYear(year + s) !== year && navigate(`/timeline/year/${year + s}`, { replace: true })
  const steps = useYearSteps(go)
  usePageSources('timeline', String(year))
  useEffect(() => setYear(year), [year])
  useEffect(() => {
    let live = true
    loadYear(year).then((f) => live && setFile(f))
    return () => {
      live = false
    }
  }, [year])

  const shown = kinds.filter((k) => switches.on.has(k))
  const lasting = switches.on.has('event') ? goingOn(year) : []
  const alive = switches.on.has('people') ? people.filter((p) => isAlive(p, year)) : []
  const groups = regions.map((region) => {
    const mine = inYear(year).filter((i) => i.region === region && switches.on.has(i.kind))
    const here = alive.filter((p) => p.region === region)
    const marked = (p: IndexPerson) => p.born === year || p.died === year || pins.includes(p.id)
    const known = here.filter((p) => ageIn(p, year) >= 20).sort((a, b) => Number(ageIn(a, year) < 30) - Number(ageIn(b, year) < 30) || b.wikis - a.wikis)
    const first = [...here.filter(marked), ...known.filter((p) => !marked(p)).slice(0, PEOPLE)]
    return {
      region,
      items: mine.filter((i) => i.highlight),
      more: mine.filter((i) => !i.highlight),
      lasting: lasting.filter((i) => i.region === region),
      people: first,
      morePeople: here.filter((p) => !first.includes(p)),
    }
  })
  const hidden = groups.reduce((n, g) => n + g.more.length + g.morePeople.length, 0)

  return (
    <div {...steps}>
      <div className={`${styles.yearRow} ${styles.yearTitle}`}>
        <button type="button" onClick={() => go(-1)} disabled={year === FIRST} aria-label="Previous year">
          ‹
        </button>
        <h1>{year}</h1>
        <button type="button" onClick={() => go(1)} disabled={year === LAST} aria-label="Next year">
          ›
        </button>
      </div>
      <Switches value={switches} />
      {file?.pair && shown.length > 0 && <Pair pair={file.pair} />}
      {switches.on.size === 0 && <p className={styles.nothing}>Everything is switched off. Tap a switch above to see something.</p>}
      {groups.map((g) => (
        <Group key={g.region} g={g} year={year} all={all} />
      ))}
      {hidden > 0 && (
        <button type="button" className={styles.showAll} aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? 'Show highlights only' : `Show everything (${hidden} more)`}
        </button>
      )}
    </div>
  )
}

interface GroupData {
  region: Region
  items: IndexItem[]
  more: IndexItem[]
  lasting: IndexItem[]
  people: IndexPerson[]
  morePeople: IndexPerson[]
}

function Group({ g, year, all }: { g: GroupData; year: number; all: boolean }) {
  const list = all ? [...g.items, ...g.more].sort((a, b) => a.date!.localeCompare(b.date!)) : g.items
  const faces = all ? [...g.people, ...g.morePeople] : g.people
  if (!list.length && !g.lasting.length && !faces.length) return null
  return (
    <section className={styles.region} data-region={g.region}>
      <h2>{REGIONS[g.region]}</h2>
      {list.length > 0 && (
        <ul>
          {list.map((i) => (
            <ItemRow
              key={i.id}
              i={i}
              sourced
              label={
                <>
                  {i.form} · <Src p={`items.${i.id}.date`}>{dateText(i.date!, i.approx)}</Src>
                </>
              }
            />
          ))}
        </ul>
      )}
      {g.lasting.length > 0 && (
        <>
          <h3 className={styles.minor}>Going on at the time</h3>
          <ul>
            {g.lasting.map((i) => (
              <OngoingRow key={i.id} i={i} />
            ))}
          </ul>
        </>
      )}
      {faces.length > 0 && (
        <>
          <h3 className={styles.minor}>People</h3>
          <ul>
            {faces.map((p) => (
              <PersonRow key={p.id} p={p}>
                {ageText(p, year)}
              </PersonRow>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

/** A surprising coincidence of the year. */
function Pair({ pair }: { pair: NonNullable<YearFile['pair']> }) {
  const navigate = useNavigate()
  return (
    <aside className={styles.pair}>
      <h2>The same year</h2>
      <p>
        <Src p="pair.text">{pair.text}</Src>
      </p>
      <div>
        {pair.of.map((id) => {
          const name = itemOf(id)?.title ?? personOf(id)?.name
          return (
            name && (
              <button key={id} type="button" onClick={() => navigate(itemOf(id) ? `/timeline/item/${id}` : `/timeline/person/${id}`)}>
                {name} ›
              </button>
            )
          )
        })}
      </div>
    </aside>
  )
}
