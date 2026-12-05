// The country page: a glance header, then every topic either as one long scroll
// (with a jump bar) or as tabs (one topic at a time). Maps arrive in Phase 3;
// the full-screen picture viewer, pronunciation audio and polish in Phase 4.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { useSetting } from '../../../app/settings'
import { countryIndex, loadCountry, mediaUrl } from '../data'
import type { Country, Media, Native } from '../schema'
import { WorldMap } from '../../../maps/WorldMap'
import { CountryOutline } from '../../../maps/CountryOutline'
import styles from './CountryPage.module.css'

const fmt = (n: number) => n.toLocaleString('en-GB')

type ViewMode = 'scroll' | 'tabs'
interface Topic {
  id: string
  label: string
  title: string
  render: (c: Country) => ReactNode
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
    <article>
      <SampleSwitcher current={c.iso3} />

      <header className={styles.glance}>
        <h1 className={styles.name}>{c.names.en}</h1>
        <p className={styles.alt}>{[...others.map((n) => n.script), c.names.ru].join(' · ')}</p>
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
    </article>
  )
}

function Topics({ country, mode, setMode }: { country: Country; mode: ViewMode; setMode: (m: ViewMode) => void }) {
  const [active, setActive] = useState(TOPICS[0].id)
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

  // Keep the active chip visible in the bar.
  useEffect(() => {
    barRef.current?.querySelector<HTMLElement>(`[data-chip="${active}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [active])

  const go = (id: string) => {
    setActive(id)
    if (mode === 'scroll') {
      sectionRefs.current.get(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } else {
      // Bring the start of the topic into view if we're scrolled past it.
      const bar = barRef.current
      if (bar && bar.getBoundingClientRect().top <= parseFloat(getComputedStyle(bar).top) + 1)
        window.scrollTo({ top: window.scrollY + bar.parentElement!.getBoundingClientRect().top - 60, behavior: 'smooth' })
    }
  }

  const shown = mode === 'scroll' ? TOPICS : TOPICS.filter((t) => t.id === active)

  return (
    <div className={styles.topics}>
      <div className={styles.viewToggle} role="radiogroup" aria-label="Page layout">
        {(['scroll', 'tabs'] as const).map((m) => (
          <button
            key={m}
            role="radio"
            aria-checked={mode === m}
            className={mode === m ? styles.toggleOn : ''}
            onClick={() => setMode(m)}
          >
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
          {t.render(country)}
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
            {n.latin !== n.script && <span className={styles.muted}> ({n.latin})</span>}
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
    render: (c) => (
      <WorldMap
        iso3={c.iso3}
        neighbours={c.borders}
        mapBounds={c.mapBounds}
        toggle
        label={`${c.names.en} on the world map`}
      />
    ),
  },
  {
    id: 'cities',
    label: 'Cities',
    title: 'Capital & biggest cities',
    render: (c) => (
      <>
        <CountryOutline
          iso3={c.iso3}
          mapBounds={c.mapBounds}
          cities={[c.capital, ...c.largestCities].map(({ name, lat, lon }, i) => ({ name, lat, lon, capital: i === 0 }))}
          onSelect={(i) => reveal(`city-${i}`)}
          label={`Map of ${c.names.en} with its capital and biggest cities`}
        />
        {[c.capital, ...c.largestCities].map((city, i) => (
          <div key={city.name} id={`city-${i}`} className={styles.item}>
            <Pictures media={city.media} />
            <h3>
              {i === 0 && <span className={styles.star}>★ </span>}
              {city.name}
              {i === 0 && <span className={styles.tag}>Capital</span>}
            </h3>
            <NativeLine n={city.native} en={city.name} />
            <p className={styles.muted}>
              Population {fmt(city.population)} <span className={styles.year}>({city.year})</span> · {city.location}
            </p>
            <p>{city.about}</p>
          </div>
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
        <p>{c.flag.meaning}</p>
        {c.flag.adopted && <p className={styles.muted}>Adopted {c.flag.adopted}</p>}
        <div className={styles.coa}>
          {c.coatOfArms.image && <img src={mediaUrl(c.coatOfArms.image)} alt="Coat of arms" />}
          <p>{c.coatOfArms.meaning}</p>
        </div>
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
          <Pictures media={c.currency.media} />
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
                <Pictures media={n.image ? [n.image] : []} />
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
      (
        [
          ['Artists', c.people.artists],
          ['Writers', c.people.writers],
          ['Composers', c.people.composers],
          ['Film directors', c.people.directors],
          ['Historical figures', c.people.historical],
        ] as const
      ).map(([label, list]) => (
        <div key={label}>
          <h3 className={styles.group}>{label}</h3>
          {list.map((p) => (
            <div key={p.name} className={styles.person}>
              <div className={styles.personHead}>
                {p.portrait ? (
                  <img className={styles.portrait} src={mediaUrl(p.portrait, 'thumb')} alt="" loading="lazy" />
                ) : (
                  <span className={styles.portrait}>{initials(p.name)}</span>
                )}
                <div>
                  <b>{p.name}</b> <span className={styles.muted}>{p.years}</span>
                  <NativeLine n={p.native} en={p.name} />
                  <p className={styles.knownFor}>{p.knownFor}</p>
                </div>
              </div>
              <p>{p.about}</p>
              {p.works.length > 0 && (
                <p className={styles.muted}>
                  {label === 'Film directors' ? 'Films: ' : 'Works: '}
                  {p.works.map((w) => `${w.title} (${w.year})`).join(' · ')}
                </p>
              )}
              <Pictures media={p.media} strip />
              <Credit m={p.portrait} label="Portrait" />
            </div>
          ))}
        </div>
      )),
  },
  {
    id: 'wonders',
    label: 'Wonders',
    title: `10 wonders`,
    render: (c) => (
      <>
        <CountryOutline
          iso3={c.iso3}
          mapBounds={c.mapBounds}
          pins={c.wonders.map((w) => ({ n: w.rank, lat: w.lat, lon: w.lon, label: w.name }))}
          onSelect={(i) => reveal(`wonder-${i + 1}`)}
          label={`Map of the wonders of ${c.names.en}`}
        />
        {c.wonders.map((w) => (
          <div key={w.rank} id={`wonder-${w.rank}`} className={styles.item}>
            <Pictures media={w.media} />
            <h3>
              <span className={styles.rank}>{w.rank}</span>
              {w.name}
              {w.unesco.listed && <span className={styles.tag}>UNESCO {w.unesco.year}</span>}
            </h3>
            <NativeLine n={w.native} en={w.name} />
            <p className={styles.muted}>{w.location}</p>
            <p>{w.about}</p>
            <p className={styles.muted}>{w.natural ? w.keyFact : `Built ${w.built} · ${w.builtBy}`}</p>
          </div>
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
          <Pictures media={d.image ? [d.image] : []} />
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

/** The original-language name (only if spelled differently from the English), then its sounds. */
function NativeLine({ n, en }: { n: Native; en: string }) {
  const same = alike(n.text, en, 0)
  // Owner's rule: never repeat the English name, so a transliteration that is only a
  // spelling variant of it (Tōkyō, Davit Kakabadze) is left out.
  const showLatin = n.latin && !alike(n.latin, en, 2)
  return (
    <p className={styles.native}>
      {!same && <span className={styles.nativeText}>{n.text}</span>}
      {!same && showLatin && <span className={styles.muted}> ({n.latin})</span>}
      {!same && ' · '}
      <Sounds n={n} />
    </p>
  )
}

/** Same word, ignoring case, accents, punctuation and up to `typos` letter differences. */
function alike(a: string, b: string, typos: number) {
  const norm = (s: string) => s.normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase()
  const x = norm(a)
  const y = norm(b)
  if (x === y) return true
  if (!typos || Math.abs(x.length - y.length) > typos) return false
  // Edit distance, small strings only.
  let prev = Array.from({ length: y.length + 1 }, (_, j) => j)
  for (let i = 1; i <= x.length; i++) {
    const cur = [i]
    for (let j = 1; j <= y.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1))
    prev = cur
  }
  return prev[y.length] <= typos
}

function Phonetics({ n }: { n: Native }) {
  return (
    <p className={styles.native}>
      <Sounds n={n} />
    </p>
  )
}

function Sounds({ n }: { n: Native }) {
  return (
    <span className={styles.sounds}>
      {n.simpleEn} <span className={styles.dot}>·</span> {n.simpleRu}
    </span>
  )
}

function CountryLinks({ codes }: { codes: string[] }) {
  return (
    <>
      {codes.map((code, i) => {
        const e = countryIndex.find((x) => x.iso3 === code)
        const name = e?.en ?? code
        return (
          <span key={code}>
            {i > 0 && ', '}
            {e?.hasData ? (
              <Link className={styles.link} to={`../country/${code}`}>
                {name}
              </Link>
            ) : (
              name
            )}
          </span>
        )
      })}
    </>
  )
}

/** Scroll to an item on the page and briefly highlight it. */
function reveal(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  el.classList.remove(styles.flash)
  void el.offsetWidth
  el.classList.add(styles.flash)
}

function Facts({ rows }: { rows: [string, string][] }) {
  return (
    <dl className={styles.facts}>
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

function Pictures({ media, strip = false }: { media: Media[]; strip?: boolean }) {
  if (!media.length) return null
  return (
    <div className={strip ? styles.strip : styles.pictures}>
      {media.map((m) => (
        <figure key={m.file}>
          <a href={mediaUrl(m)} target="_blank" rel="noreferrer">
            <img src={mediaUrl(m, strip ? 'thumb' : 'large')} alt={m.title ?? ''} loading="lazy" />
          </a>
          {m.title && (
            <figcaption>
              {m.title}
              {m.year ? `, ${m.year}` : ''}
            </figcaption>
          )}
          {!strip && <Credit m={m} />}
        </figure>
      ))}
    </div>
  )
}

function Credit({ m, label }: { m: Media | null | undefined; label?: string }) {
  if (!m?.license) return null
  return (
    <p className={styles.credit}>
      {label ? `${label}: ` : ''}
      {m.author} ·{' '}
      <a href={m.source} target="_blank" rel="noreferrer">
        {m.license}
      </a>
    </p>
  )
}

function humanNumber(n: number) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1).replace(/\.0$/, '')} billion`
  if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace(/\.0$/, '')} million`
  return fmt(n)
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
}

