// The country page: a glance header, then every topic either as one long scroll
// (with a jump bar) or as tabs (one topic at a time). Cities, people and wonders are
// short rows here; tapping one opens its "read more" panel (DetailSheet) on top.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, Outlet, useNavigate, useParams } from 'react-router'
import { useSetting } from '../../../app/settings'
import { countryIndex, loadCountry, mediaUrl } from '../data'
import type { Country } from '../schema'
import { WorldMap } from '../../../maps/WorldMap'
import { CountryOutline } from '../../../maps/CountryOutline'
import { Flag } from '../../../components/Flag'
import { Speak } from '../../../components/Speak'
import { useViewer } from '../../../components/Viewer'
import { PEOPLE } from './DetailSheet'
import { CountryLinks, Credit, Facts, fmt, humanNumber, initials, LangContext, NativeLine, Phonetics, Pictures, Row, toViewer, WONDER_ICONS } from './parts'
import styles from './CountryPage.module.css'

type ViewMode = 'scroll' | 'tabs'
/** Opens a "read more" panel, e.g. open('wonder/3'). */
type OpenDetail = (path: string) => void
interface Topic {
  id: string
  label: string
  title: string
  render: (c: Country, open: OpenDetail) => ReactNode
}

export function CountryPage() {
  const { iso3 = '' } = useParams()
  const [c, setC] = useState<Country | null | undefined>(undefined)
  const [mode, setMode] = useSetting<ViewMode>('countryView', 'scroll')

  useEffect(() => {
    setC(undefined)
    loadCountry(iso3).then(setC)
  }, [iso3])

  if (c === undefined) return <p className={styles.muted}>Loading…</p>
  if (c === null) return <p>No data for {iso3} yet.</p>

  const others = c.names.native.filter((n) => n.script !== c.names.en)

  return (
    <LangContext.Provider value={c.names.native[0].lang}>
      <article>
        <SampleSwitcher current={c.iso3} />

        <header className={styles.glance}>
          <Flag iso2={c.iso2} size="medium" alt={`Flag of ${c.names.en}`} />
          <h1 className={styles.name}>{c.names.en}</h1>
          <p className={styles.alt}>
            {others.map((n) => (
              <span key={n.lang}>
                {n.script}
                <Speak text={n.script} lang={n.lang} audio={n.audioFile ? mediaUrl({ commons: null, file: n.audioFile }) : null} />
                {' · '}
              </span>
            ))}
            {c.names.ru}
          </p>
          <div className={styles.miniMap}>
            <WorldMap iso3={c.iso3} mapBounds={c.mapBounds} compact label={`${c.names.en} on the world map`} />
          </div>
          <p className={styles.hook}>{c.hook}</p>
          <dl className={styles.quick}>
            <Quick label="Capital" value={c.capital.name} />
            <Quick label="Population" value={humanNumber(c.population.value)} note={String(c.population.year)} />
            <Quick label="Area" value={`${fmt(c.areaKm2)} km²`} />
            <Quick label="Region" value={c.region} />
          </dl>
        </header>

        <Topics country={c} mode={mode} setMode={setMode} />
        {/* The "read more" panel, when one is open. */}
        <Outlet context={c} />
      </article>
    </LangContext.Provider>
  )
}

function Topics({ country, mode, setMode }: { country: Country; mode: ViewMode; setMode: (m: ViewMode) => void }) {
  const [active, setActive] = useState(TOPICS[0].id)
  const navigate = useNavigate()
  const openDetail: OpenDetail = (path) =>
    navigate(`/countries/country/${country.iso3}/${path}`, {
      state: { fromPage: true },
    })
  const barRef = useRef<HTMLDivElement>(null)
  const sectionRefs = useRef(new Map<string, HTMLElement>())

  // Scroll mode: highlight the topic currently being read.
  useEffect(() => {
    if (mode !== 'scroll') return
    const visible = new Map<string, boolean>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) visible.set((e.target as HTMLElement).dataset.topic!, e.isIntersecting)
        const first = TOPICS.find((t) => visible.get(t.id))
        if (first) setActive(first.id)
      },
      { rootMargin: '-140px 0px -55% 0px' },
    )
    sectionRefs.current.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [mode, country.iso3])

  // Keep the active chip visible in the bar (sideways only: never move the page).
  useEffect(() => {
    const bar = barRef.current
    const chip = bar?.querySelector<HTMLElement>(`[data-chip="${active}"]`)
    if (bar && chip) bar.scrollTo({ left: chip.offsetLeft - (bar.clientWidth - chip.clientWidth) / 2, behavior: 'smooth' })
  }, [active])

  const go = (id: string) => {
    setActive(id)
    if (mode === 'scroll') {
      sectionRefs.current.get(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } else {
      // Bring the start of the topic into view if we're scrolled past it.
      const bar = barRef.current
      if (bar && bar.getBoundingClientRect().top <= parseFloat(getComputedStyle(bar).top) + 1)
        window.scrollTo({
          top: window.scrollY + bar.parentElement!.getBoundingClientRect().top - 60,
          behavior: 'smooth',
        })
    }
  }

  const shown = mode === 'scroll' ? TOPICS : TOPICS.filter((t) => t.id === active)

  return (
    <div className={styles.topics}>
      <div className={styles.viewToggle} role="radiogroup" aria-label="Page layout">
        {(['scroll', 'tabs'] as const).map((m) => (
          <button key={m} role="radio" aria-checked={mode === m} className={mode === m ? styles.toggleOn : ''} onClick={() => setMode(m)}>
            {m === 'scroll' ? '☰  One page' : '▤  Tabs'}
          </button>
        ))}
      </div>

      <div ref={barRef} className={styles.jumpBar} role="tablist" aria-label="Topics">
        {TOPICS.map((t) => (
          <button
            key={t.id}
            data-chip={t.id}
            role="tab"
            aria-selected={active === t.id}
            className={active === t.id ? styles.chipOn : styles.chip}
            onClick={() => go(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {shown.map((t) => (
        <section
          key={t.id}
          data-topic={t.id}
          ref={(el) => {
            if (el) sectionRefs.current.set(t.id, el)
            else sectionRefs.current.delete(t.id)
          }}
          className={`${styles.section} ${mode === 'tabs' ? 'page-enter' : ''}`}
        >
          <h2>{t.title}</h2>
          {t.render(country, openDetail)}
        </section>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Topics, in the order of the spec (section 3, layer 2).

const TOPICS: Topic[] = [
  {
    id: 'name',
    label: 'Name',
    title: 'Name & pronunciation',
    render: (c) =>
      c.names.native.map((n) => (
        <div key={n.lang} className={styles.card}>
          <p className={styles.cardLabel}>{n.language}</p>
          <p className={styles.bigNative}>
            {n.script}
            {n.latin !== n.script && <span className={styles.muted}> ({n.latin})</span>}{' '}
            <Speak text={n.script} lang={n.lang} size="large" audio={n.audioFile ? mediaUrl({ commons: null, file: n.audioFile }) : null} />
          </p>
          <Facts
            rows={[
              ['English sounds', n.simpleEn],
              ['Russian sounds', n.simpleRu],
              ['IPA', `/${n.ipa}/`],
            ]}
          />
        </div>
      )),
  },
  {
    id: 'map',
    label: 'Map',
    title: 'On the map',
    render: (c) => <WorldMap iso3={c.iso3} neighbours={c.borders} mapBounds={c.mapBounds} toggle label={`${c.names.en} on the world map`} />,
  },
  {
    id: 'cities',
    label: 'Cities',
    title: 'Capital & biggest cities',
    render: (c, open) => (
      <>
        <CountryOutline
          iso3={c.iso3}
          mapBounds={c.mapBounds}
          cities={[c.capital, ...c.largestCities].map(({ name, lat, lon }, i) => ({ name, lat, lon, capital: i === 0 }))}
          onSelect={(i) => open(`city/${i}`)}
          label={`Map of ${c.names.en} with its capital and biggest cities`}
        />
        {[c.capital, ...c.largestCities].map((city, i) => (
          <Row key={city.name} to={`city/${i}`} label={`Read about ${city.name}`} thumb={mediaUrl(city.media[0], 'thumb')}>
            <h3>
              {i === 0 && <span className={styles.star}>★ </span>}
              {city.name}
              {i === 0 && <span className={styles.tag}>Capital</span>}
            </h3>
            <NativeLine n={city.native} en={city.name} />
            <p className={styles.muted}>
              Population {fmt(city.population)} <span className={styles.year}>({city.year})</span>
            </p>
          </Row>
        ))}
      </>
    ),
  },
  {
    id: 'borders',
    label: 'Borders',
    title: 'Borders',
    render: (c) => (
      <>
        <div className={styles.bordersMap}>
          <WorldMap iso3={c.iso3} neighbours={c.borders} mapBounds={c.mapBounds} initialZoom label={`${c.names.en} and its neighbours`} />
        </div>
        <p>
          {c.borders.length ? (
            <>
              <span className={styles.muted}>Land: </span>
              <CountryLinks codes={c.borders} />
            </>
          ) : (
            <span className={styles.muted}>No land borders – an island country</span>
          )}
        </p>
        {c.seaNeighbours.length > 0 && (
          <p>
            <span className={styles.muted}>Across the sea: </span>
            <CountryLinks codes={c.seaNeighbours} />
          </p>
        )}
      </>
    ),
  },
  {
    id: 'history',
    label: 'History',
    title: 'Birth of the country',
    render: (c) => (
      <>
        <ol className={styles.timeline}>
          {c.timeline.map((t) => (
            <li key={t.date}>
              <span className={styles.when}>{t.date}</span>
              <span>{t.event}</span>
            </li>
          ))}
        </ol>
        <p className={styles.muted}>National day: {c.nationalDay}</p>
      </>
    ),
  },
  {
    id: 'symbols',
    label: 'Flag & arms',
    title: 'Flag & coat of arms',
    render: (c) => (
      <>
        <div className={styles.bigFlag}>
          <Flag iso2={c.iso2} size="large" alt={`Flag of ${c.names.en}`} />
        </div>
        <p>{c.flag.meaning}</p>
        {c.flag.adopted && <p className={styles.muted}>Adopted {c.flag.adopted}</p>}
        <CoatOfArms c={c} />
        <h3>Anthem</h3>
        <p>
          <b>{c.anthem.native.text}</b> · “{c.anthem.en}”
        </p>
        <Phonetics n={c.anthem.native} />
        {c.anthem.note && <p className={styles.muted}>{c.anthem.note}</p>}
        {c.anthem.audio && <audio controls preload="none" src={mediaUrl(c.anthem.audio)} className={styles.audio} />}
        <Credit m={c.anthem.audio} />
      </>
    ),
  },
  {
    id: 'currency',
    label: 'Currency',
    title: 'Currency',
    render: (c) => (
      <>
        {c.currency.media.length ? (
          <Pictures media={c.currency.media} name={c.currency.name} />
        ) : (
          <div className={styles.symbolCard}>
            <span>{c.currency.symbol}</span>
            <small>{c.currency.code}</small>
          </div>
        )}
        <h3>{c.currency.name}</h3>
        <NativeLine n={c.currency.native} en={c.currency.name} />
        <p className={styles.muted}>{c.currency.subunit}</p>
        {c.currency.notesFeature && <p>{c.currency.notesFeature}</p>}
      </>
    ),
  },
  {
    id: 'numbers',
    label: 'Numbers',
    title: 'Key numbers',
    render: (c) => (
      <Facts
        rows={[
          ['Population', `${fmt(c.population.value)} (${c.population.year}, ${c.population.source})`],
          ['Area', `${fmt(c.areaKm2)} km²`],
          ['Density', `${fmt(Math.round(c.population.value / c.areaKm2))} people per km²`],
          ['Languages', c.languages.join(', ')],
          ['Time zone', c.timeZones.join(', ')],
          ['Calling code', c.callingCode],
          ['Internet', c.tld],
          ['Drives on the', c.drivingSide],
        ]}
      />
    ),
  },
  {
    id: 'economy',
    label: 'Economy',
    title: 'Economy',
    render: (c) => (
      <>
        <ul className={styles.exports}>
          {c.exports.map((e) => (
            <li key={e.item}>
              <span>{e.icon}</span>
              {e.item}
            </li>
          ))}
        </ul>
        <p>{c.economySummary}</p>
      </>
    ),
  },
  {
    id: 'people',
    label: 'People & faith',
    title: 'People & religion',
    render: (c) => (
      <>
        <div className={styles.bar}>
          {c.religion.map((r) => (
            <span key={r.name} style={{ flex: r.percent }} title={r.name} />
          ))}
        </div>
        <ul className={styles.legend}>
          {c.religion.map((r) => (
            <li key={r.name}>
              {r.name} <b>{r.percent}%</b>
            </li>
          ))}
        </ul>
        <p className={styles.muted}>Religion figures from {c.religionYear}</p>
        <p style={{ marginTop: 12 }}>
          <span className={styles.muted}>Main groups: </span>
          {c.ethnicGroups.join(', ')}
        </p>
      </>
    ),
  },
  {
    id: 'nature',
    label: 'Nature',
    title: 'Nature',
    render: (c) => (
      <>
        {(
          [
            ['Highest point', c.nature.highestPeak],
            ['Longest river', c.nature.longestRiver],
            ['Largest lake', c.nature.largestLake],
          ] as const
        ).map(
          ([label, n]) =>
            n && (
              <div key={label} className={styles.item}>
                <Pictures media={n.image ? [n.image] : []} name={n.name} />
                <p className={styles.cardLabel}>{label}</p>
                <h3>
                  {n.name} <span className={styles.fact}>{n.fact}</span>
                </h3>
                <NativeLine n={n.native} en={n.name} />
                {n.note && <p className={styles.muted}>{n.note}</p>}
              </div>
            ),
        )}
        <p>
          <span className={styles.muted}>Climate: </span>
          {c.nature.climate}
        </p>
      </>
    ),
  },
  {
    id: 'culture',
    label: 'Culture',
    title: 'Culture & people to know',
    render: (c) =>
      (['artists', 'writers', 'composers', 'directors', 'historical'] as const).map((kind) => (
        <div key={kind}>
          <h3 className={styles.group}>{PEOPLE[kind].many}</h3>
          {c.people[kind].map((p, i) => (
            <div key={p.name} className={styles.person}>
              <Row
                to={`${kind}/${i}`}
                label={`Read about ${p.name}`}
                thumb={mediaUrl(p.portrait, 'thumb')}
                round
                badge={p.portrait ? null : <span>{initials(p.name)}</span>}
              >
                <h3>
                  {p.name} <span className={styles.years}>{p.years}</span>
                </h3>
                <NativeLine n={p.native} en={p.name} />
                <p className={styles.knownFor}>{p.knownFor}</p>
              </Row>
              {kind === 'artists' && <Pictures media={p.media} look="strip" name={p.name} />}
            </div>
          ))}
        </div>
      )),
  },
  {
    id: 'wonders',
    label: 'Wonders',
    title: `10 wonders`,
    render: (c, open) => (
      <>
        <CountryOutline
          iso3={c.iso3}
          mapBounds={c.mapBounds}
          pins={c.wonders.map((w) => ({
            n: w.rank,
            lat: w.lat,
            lon: w.lon,
            label: w.name,
          }))}
          onSelect={(i) => open(`wonder/${c.wonders[i].rank}`)}
          label={`Map of the wonders of ${c.names.en}`}
        />
        {c.wonders.map((w) => (
          <Row
            key={w.rank}
            to={`wonder/${w.rank}`}
            label={`Read about ${w.name}`}
            thumb={mediaUrl(w.media[0], 'thumb')}
            badge={<span className={styles.thumbRank}>{w.rank}</span>}
          >
            <h3>
              {w.name}
              {w.unesco.listed && <span className={styles.tag}>UNESCO</span>}
            </h3>
            <NativeLine n={w.native} en={w.name} />
            <p className={styles.muted}>
              {WONDER_ICONS[w.type]} {w.location}
            </p>
          </Row>
        ))}
      </>
    ),
  },
  {
    id: 'food',
    label: 'Food',
    title: 'National dishes',
    render: (c) =>
      c.dishes.map((d) => (
        <div key={d.name} className={styles.item}>
          <Pictures media={d.image ? [d.image] : []} name={d.name} />
          <h3>{d.name}</h3>
          <NativeLine n={d.native} en={d.name} />
          <p>{d.about}</p>
        </div>
      )),
  },
  {
    id: 'extras',
    label: 'Extras',
    title: 'Extras',
    render: (c) => (
      <>
        <p>
          <span className={styles.muted}>Sport: </span>
          {c.extras.sport}
        </p>
        <p>
          <span className={styles.muted}>Gift to the world: </span>
          {c.extras.contribution}
        </p>
        <h3 style={{ marginTop: 24 }}>Sources</h3>
        <ul className={styles.sources}>
          {c.sources.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </>
    ),
  },
]

// ---------------------------------------------------------------------------
// Small building blocks.

function SampleSwitcher({ current }: { current: string }) {
  const ready = countryIndex.filter((e) => e.hasData)
  if (ready.length < 2) return null
  return (
    <nav className={styles.switcher}>
      {ready.map((e) => (
        <Link key={e.iso3} to={`../country/${e.iso3}`} className={e.iso3 === current ? styles.on : ''}>
          {e.en}
        </Link>
      ))}
    </nav>
  )
}

function Quick({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {value} {note && <span className={styles.year}>{note}</span>}
      </dd>
    </div>
  )
}

function CoatOfArms({ c }: { c: Country }) {
  const open = useViewer()
  const img = c.coatOfArms.image
  return (
    <>
      <div className={styles.coa}>
        {img && (
          <button
            type="button"
            className={styles.pictureButton}
            onClick={() => open(toViewer([img], 'Coat of arms'))}
            aria-label="View the coat of arms full-screen"
          >
            <img src={mediaUrl(img)} alt="Coat of arms" />
          </button>
        )}
        <p>{c.coatOfArms.meaning}</p>
      </div>
      <Credit m={img} label="Coat of arms" />
    </>
  )
}
