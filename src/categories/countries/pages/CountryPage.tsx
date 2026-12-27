// The country page: a glance header, then every topic either as one long scroll
// (with a jump bar) or as tabs (one topic at a time). Cities, people and wonders are
// short rows here; tapping one opens its "read more" panel (DetailSheet) on top.
// Swipe sideways (or use Previous / Next at the bottom) to move through the list the
// page was opened from; a random country gets "Another" instead.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Outlet, useNavigate, useParams, useSearchParams } from 'react-router'
import { useSetting, useStoredList } from '../../../app/settings'
import { hasGovernment, loadCountry, loadOfficialName, mediaUrl } from '../data'
import { entryOf, randomCountry, stepFrom, type From } from '../lists'
import type { Country, IndexEntry, OfficialName, Region } from '../schema'
import { WorldMap } from '../../../maps/WorldMap'
import { CountryOutline } from '../../../maps/CountryOutline'
import { Flag } from '../../../components/Flag'
import { Speak } from '../../../components/Speak'
import { useViewer } from '../../../components/Viewer'
import { Src, usePageSources } from '../../../sources/Sources'
import { PEOPLE } from './DetailSheet'
import { CountryMap, useOpenMap } from './WorldMapPage'
import { ArtLink } from '../../art/countries'
import { GovernmentSection, TerritoriesSection, territoriesOf } from './Government'
import {
  alike,
  capitalTag,
  citiesOf,
  CountryLinks,
  Credit,
  Facts,
  fmt,
  humanNumber,
  initials,
  LangContext,
  NativeLine,
  SoundCredits,
  Phonetics,
  Pictures,
  Row,
  toViewer,
  WONDER_ICONS,
} from './parts'
import styles from './CountryPage.module.css'

type ViewMode = 'scroll' | 'tabs'
/** Opens a "read more" panel, e.g. open('wonder/3'). */
type OpenDetail = (path: string) => void
interface Topic {
  id: string
  label: string
  title: string | ((c: Country) => string)
  render: (c: Country, open: OpenDetail) => ReactNode
  /** Only for some countries (Territories). */
  show?: (c: Country) => boolean
}

/** Most timeline texts are stored without a final full stop. */
const withStop = (text: string) => (/[.!?…]["”»)]?$/.test(text) ? text : `${text}.`)

export function CountryPage() {
  const { iso3: raw = '' } = useParams()
  const iso3 = raw.toUpperCase()
  const [params] = useSearchParams()
  const fromParam = params.get('from')
  const from: From = fromParam === 'az' || fromParam === 'random' ? fromParam : 'region'
  const [c, setC] = useState<Country | null | undefined>(undefined)
  const [mode, setMode] = useSetting<ViewMode>('countryView', 'scroll')
  const [randomFrom] = useSetting<Region | 'World'>('randomFrom', 'World')
  const navigate = useNavigate()

  useEffect(() => {
    setC(undefined)
    loadCountry(iso3).then(setC)
  }, [iso3])

  // Next / previous country. "replace", so Back still returns to the list.
  const go = (step: 1 | -1) => {
    const e = from === 'random' ? randomCountry(randomFrom, iso3) : stepFrom(iso3, from, step)
    if (e) navigate(`/countries/country/${e.iso3}?from=${from}`, { replace: true })
  }
  const swipe = useSwipe(go)

  // Territories (later) have a data file but aren't in the index of 197 countries.
  const entry = entryOf(iso3)
  usePageSources('countries', iso3)
  if (c === undefined) return <p className={styles.muted}>Loading…</p>
  if (!entry && !c) return <p>There is no country with the code {iso3}.</p>

  return (
    <article {...swipe}>
      {c ? <FullPage c={c} mode={mode} setMode={setMode} /> : <ShortPage e={entry!} />}
      {entry && <Pager iso3={iso3} from={from} go={go} />}
      <CountryMap iso3={iso3} />
      {from === 'random' &&
        createPortal(
          <button type="button" className={styles.another} onClick={() => go(1)}>
            🎲 Another
          </button>,
          document.body,
        )}
    </article>
  )
}

function FullPage({ c, mode, setMode }: { c: Country; mode: ViewMode; setMode: (m: ViewMode) => void }) {
  const openMap = useOpenMap()
  const others = c.names.native.filter((n) => n.script !== c.names.en)
  return (
    <LangContext.Provider value={c.speechLang ?? c.names.native[0].lang}>
      <header className={styles.glance}>
        <div className={styles.glanceTop}>
          <Flag iso2={c.iso2} size="medium" alt={`Flag of ${c.names.en}`} />
          <FavouriteButton iso3={c.iso3} name={c.names.en} />
        </div>
        <h1 className={styles.name}>
          <Src p="names.en">{c.names.en}</Src>
        </h1>
        <p className={styles.alt}>
          {others.map((n) => (
            <span key={n.lang}>
              <Src p={`names.native.${c.names.native.indexOf(n)}.script`}>{n.script}</Src>
              <Speak text={n.say ?? n.script} lang={n.lang} audio={n.audioFile ? mediaUrl({ commons: null, file: n.audioFile }) : null} />
              {' · '}
            </span>
          ))}
          <Src p="names.ru">{c.names.ru}</Src>
        </p>
        <Official iso3={c.iso3} />
        <div className={styles.miniMap}>
          <WorldMap
            iso3={c.iso3}
            mapBounds={c.mapBounds}
            zoom="area"
            choices={['area', 'world']}
            onExpand={openMap}
            compact
            label={`${c.names.en} on the world map`}
          />
        </div>
        <p className={styles.hook}>
          <Src p="hook">{c.hook}</Src>
        </p>
        <dl className={styles.quick}>
          <Quick label={c.capitals.length > 1 ? 'Capitals' : 'Capital'} value={<Capitals list={c.capitals.map((x, i) => ({ name: x.name, path: `capitals.${i}` }))} />} />
          <Quick label="Population" value={<Src p="population.value">{humanNumber(c.population.value)}</Src>} note={String(c.population.year)} />
          <Quick label="Area" value={<Src p="areaKm2">{`${fmt(c.areaKm2)} km²`}</Src>} />
          <Quick label="Region" value={c.region} />
        </dl>
      </header>

      <Topics country={c} mode={mode} setMode={setMode} />
      {/* The "read more" panel, when one is open. */}
      <Outlet context={c} />
    </LangContext.Provider>
  )
}

const STATUS = { observer: 'UN observer state', partial: 'Partly recognised', un: null } as const

/** A country whose full page hasn't been written yet: flag, names, map and region. */
function ShortPage({ e }: { e: IndexEntry }) {
  const openMap = useOpenMap()
  // Owner's rule: own-language names first, then Russian; never repeat the English name.
  const natives = e.natives.filter((n) => !alike(n.text, e.en, 0) && n.text !== e.ru)
  return (
    <header className={styles.glance}>
      <div className={styles.glanceTop}>
        <Flag iso2={e.iso2} size="medium" alt={`Flag of ${e.en}`} />
        <FavouriteButton iso3={e.iso3} name={e.en} />
      </div>
      <h1 className={styles.name}>{e.en}</h1>
      <p className={styles.alt}>
        {natives.map((n) => (
          <span key={n.text}>
            {n.text}
            {n.latin && <span className={styles.latin}> ({n.latin})</span>}
            <Speak text={n.text} lang={n.lang} />
            {' · '}
          </span>
        ))}
        {e.ru}
      </p>
      <Official iso3={e.iso3} />
      <div className={styles.miniMap}>
        <WorldMap iso3={e.iso3} zoom="area" choices={['area', 'world']} onExpand={openMap} compact label={`${e.en} on the world map`} />
      </div>
      <dl className={`${styles.quick} ${styles.quickOne}`}>
        <Quick label={e.capitals.length > 1 ? 'Capitals' : 'Capital'} value={<Capitals list={e.capitals.map((x) => ({ name: x.en, role: x.role }))} />} />
        <Quick label="Region" value={e.region} />
        {STATUS[e.status] && <Quick label="Status" value={STATUS[e.status]!} />}
      </dl>
      <GovernmentSection iso3={e.iso3} heading />
      {territoriesOf(e.iso3).length > 0 && (
        <>
          <h2 className={styles.shortHeading}>Territories</h2>
          <TerritoriesSection iso3={e.iso3} />
        </>
      )}
      <p className={styles.soon}>The full page for {e.en} hasn’t been written yet: capital and cities, history, flag, people, wonders and food will follow.</p>
    </header>
  )
}

/** The official (long) name under the country's name: English, own language(s) with sounds and phonetics, Russian. */
function Official({ iso3 }: { iso3: string }) {
  const [o, setO] = useState<OfficialName | null>(null)
  useEffect(() => {
    let live = true
    setO(null)
    loadOfficialName(iso3).then((x) => live && setO(x))
    return () => {
      live = false
    }
  }, [iso3])
  if (!o || (!o.en && !o.ru && !o.native.length)) return null
  return (
    <div className={styles.official}>
      <p className={styles.officialLabel}>Official name</p>
      {o.en && (
        <p className={styles.officialEn}>
          <Src p="official:en">{o.en}</Src>
        </p>
      )}
      {o.native.map((n, i) => (
        <p key={n.text} className={styles.officialNative}>
          <Src p={`official:native.${i}.text`}>{n.text}</Src>
          {n.latin && <span className={styles.latin}> ({n.latin})</span>}
          <Speak text={n.say ?? n.text} lang={n.lang} audio={n.audio ? mediaUrl({ commons: null, file: n.audio }) : null} />
          <span className={styles.officialSounds}>
            <Src p={[`official:native.${i}.simpleEn`, `official:native.${i}.simpleRu`]}>
              {n.simpleEn}
              {n.lang !== 'ru' && ` · ${n.simpleRu}`}
            </Src>
          </span>
        </p>
      ))}
      {o.ru && !o.native.some((n) => n.text === o.ru) && (
        <p className={styles.officialRu}>
          <Src p="official:ru">{o.ru}</Src>
        </p>
      )}
    </div>
  )
}

function FavouriteButton({ iso3, name }: { iso3: string; name: string }) {
  const [favourites, toggle] = useStoredList('favourites')
  const on = favourites.includes(iso3)
  return (
    <button
      type="button"
      className={`${styles.fav} ${on ? styles.favOn : ''}`}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from favourites` : `Add ${name} to favourites`}
      onClick={() => toggle(iso3)}
    >
      <span aria-hidden>{on ? '★' : '☆'}</span> Favourite
    </button>
  )
}

function Pager({ iso3, from, go }: { iso3: string; from: From; go: (step: 1 | -1) => void }) {
  if (from === 'random') return <p className={styles.swipeHint}>Swipe sideways, or tap 🎲 Another, for the next random country.</p>
  const prev = stepFrom(iso3, from, -1)
  const next = stepFrom(iso3, from, 1)
  return (
    <>
      <nav className={styles.pager} aria-label="Other countries">
        <button type="button" onClick={() => go(-1)}>
          <small>‹ Previous</small>
          {prev.en}
        </button>
        <button type="button" onClick={() => go(1)}>
          <small>Next ›</small>
          {next.en}
        </button>
      </nav>
      <p className={styles.swipeHint}>{from === 'az' ? 'In A–Z order' : 'In list order, by region'} · you can also swipe sideways</p>
    </>
  )
}

/**
 * A quick sideways swipe on the page calls onSwipe(1) (to the left: next) or onSwipe(-1).
 * Ignored on things that scroll sideways themselves (picture strips, the topic bar)
 * and inside the "read more" panel.
 */
function useSwipe(onSwipe: (step: 1 | -1) => void) {
  const start = useRef<{ x: number; y: number; t: number } | null>(null)
  return {
    onTouchStart: (e: React.TouchEvent) => {
      start.current = e.touches.length === 1 && canSwipe(e.target as Element) ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const s = start.current
      start.current = null
      if (!s) return
      const dx = e.changedTouches[0].clientX - s.x
      const dy = e.changedTouches[0].clientY - s.y
      if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy) && Date.now() - s.t < 700) onSwipe(dx < 0 ? 1 : -1)
    },
  }
}

function canSwipe(target: Element) {
  if (target.closest('[role=dialog], input, select, audio')) return false
  for (let n: Element | null = target; n && n !== document.body; n = n.parentElement) {
    const x = getComputedStyle(n).overflowX
    if ((x === 'auto' || x === 'scroll') && n.scrollWidth > n.clientWidth + 1) return false
  }
  return true
}

function Topics({ country, mode, setMode }: { country: Country; mode: ViewMode; setMode: (m: ViewMode) => void }) {
  const topics = TOPICS.filter((t) => !t.show || t.show(country))
  const [active, setActive] = useState(topics[0].id)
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
        const first = topics.find((t) => visible.get(t.id))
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

  const shown = mode === 'scroll' ? topics : topics.filter((t) => t.id === active)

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
        {topics.map((t) => (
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
          <h2>{typeof t.title === 'string' ? t.title : t.title(country)}</h2>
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
      c.names.native.map((n, i) => (
        <div key={n.lang} className={styles.card}>
          <p className={styles.cardLabel}>{n.language}</p>
          <p className={styles.bigNative}>
            <Src p={`names.native.${i}.script`}>{n.script}</Src>
            {n.latin !== n.script && <span className={styles.muted}> ({n.latin})</span>}{' '}
            <Speak text={n.say ?? n.script} lang={n.lang} size="large" audio={n.audioFile ? mediaUrl({ commons: null, file: n.audioFile }) : null} />
          </p>
          <Facts
            rows={[
              ['English sounds', <Src p={`names.native.${i}.simpleEn`}>{n.stressUnknown ? `${n.simpleEn} (stress not known)` : n.simpleEn}</Src>],
              ['Russian sounds', <Src p={`names.native.${i}.simpleRu`}>{n.simpleRu}</Src>],
              ...(n.ipa ? [['IPA', <Src p={`names.native.${i}.ipa`}>{`/${n.ipa}/`}</Src>] as [string, ReactNode]] : []),
            ]}
          />
        </div>
      )),
  },
  {
    id: 'map',
    label: 'Map',
    title: 'On the map',
    render: (c) => <MapTopic c={c} />,
  },
  {
    id: 'cities',
    label: 'Cities',
    title: (c) => (c.capitals.length > 1 ? 'Capitals & biggest cities' : 'Capital & biggest cities'),
    render: (c, open) => (
      <>
        <CountryOutline
          iso3={c.iso3}
          mapBounds={c.mapBounds}
          cities={citiesOf(c).map(({ city: { name, lat, lon }, capital }) => ({ name, lat, lon, capital }))}
          onSelect={(i) => open(`city/${i}`)}
          label={`Map of ${c.names.en} with its ${c.capitals.length > 1 ? 'capitals' : 'capital'} and biggest cities`}
        />
        {citiesOf(c).map(({ city, capital, path }, i) => (
          <Row key={city.name} to={`city/${i}`} label={`Read about ${city.name}`} thumb={mediaUrl(city.media[0], 'thumb')}>
            <h3>
              {capital && <span className={styles.star}>★ </span>}
              <Src p={`${path}.name`}>{city.name}</Src>
              {capital && (
                <span className={styles.tag}>
                  <Src p={`${path}.role`}>{capitalTag(city.role)}</Src>
                </span>
              )}
            </h3>
            <NativeLine n={city.native} en={city.name} p={`${path}.native`} />
            <p className={styles.muted}>
              Population{' '}
              <Src p={[`${path}.population`, `${path}.year`]}>
                {fmt(city.population)} <span className={styles.year}>({city.year})</span>
              </Src>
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
    show: (c) => c.borders.length + c.seaNeighbours.length > 0,
    render: (c) => (
      <>
        <div className={styles.bordersMap}>
          <WorldMap iso3={c.iso3} neighbours={c.borders} mapBounds={c.mapBounds} zoom="near" label={`${c.names.en} and its neighbours`} />
        </div>
        <p>
          {c.borders.length ? (
            <>
              <span className={styles.muted}>
                <Src p={c.borders.map((_, i) => `borders.${i}`)}>Land</Src>:{' '}
              </span>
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
    id: 'territories',
    label: 'Territories',
    title: 'Territories',
    show: (c) => territoriesOf(c.iso3).length > 0,
    render: (c) => <TerritoriesSection iso3={c.iso3} />,
  },
  {
    id: 'government',
    label: 'Government',
    title: 'Government',
    show: (c) => hasGovernment(c.iso3),
    render: (c) => <GovernmentSection iso3={c.iso3} />,
  },
  {
    id: 'history',
    label: 'History',
    title: 'Birth of the country',
    render: (c) => (
      <>
        <ol className={styles.timeline}>
          {c.timeline.map((t, i) => (
            <li key={t.date}>
              <span className={styles.when}>
                <Src p={`timeline.${i}.date`}>{t.date}</Src>
              </span>
              <span>
                <Src p={`timeline.${i}.event`}>{withStop(t.event)}</Src>
              </span>
            </li>
          ))}
        </ol>
        <p className={styles.muted}>
          National day: <Src p="nationalDay">{c.nationalDay}</Src>
        </p>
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
          {c.flag.also ? (
            <div className={styles.flagPair}>
              <figure>
                <Flag iso2={c.iso2} size="large" alt={`Flag of ${c.names.en}`} />
                <figcaption>Internationally recognised flag</figcaption>
              </figure>
              <figure>
                <img src={mediaUrl(c.flag.also.image)} alt={c.flag.also.label} className={styles.flagAlso} />
                <figcaption>{c.flag.also.label}</figcaption>
              </figure>
            </div>
          ) : (
            <Flag iso2={c.iso2} size="large" alt={`Flag of ${c.names.en}`} />
          )}
        </div>
        <p>
          <Src p="flag.meaning">{c.flag.meaning}</Src>
        </p>
        {c.flag.adopted && (
          <p className={styles.muted}>
            Adopted <Src p="flag.adopted">{c.flag.adopted}</Src>
          </p>
        )}
        {c.flag.also && <Credit m={c.flag.also.image} label="Second flag" />}
        <CoatOfArms c={c} />
        <h3>Anthem</h3>
        <p>
          <b>
            <Src p="anthem.native.text">{c.anthem.native.text}</Src>
          </b>{' '}
          · “<Src p="anthem.en">{c.anthem.en}</Src>”
        </p>
        <Phonetics n={c.anthem.native} p="anthem.native" />
        {c.anthem.note && (
          <p className={styles.muted}>
            <Src p="anthem.note">{c.anthem.note}</Src>
          </p>
        )}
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
        <h3>
          <Src p={['currency.name', 'currency.code']}>{c.currency.name}</Src>
        </h3>
        <NativeLine n={c.currency.native} en={c.currency.name} p="currency.native" />
        <p className={styles.muted}>
          <Src p="currency.subunit">{c.currency.subunit}</Src>
        </p>
        {c.currency.notesFeature && (
          <p>
            <Src p="currency.notesFeature">{c.currency.notesFeature}</Src>
          </p>
        )}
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
          ['Population', <Src p={['population.value', 'population.year']}>{`${fmt(c.population.value)} (${c.population.year}, ${c.population.source})`}</Src>],
          ['Area', <Src p="areaKm2">{`${fmt(c.areaKm2)} km²`}</Src>],
          [
            'Density',
            <Src p={['population.value', 'areaKm2']} calc={`${fmt(c.population.value)} people divided by ${fmt(c.areaKm2)} km².`}>
              {`${fmt(Math.round(c.population.value / c.areaKm2))} people per km² (calculated)`}
            </Src>,
          ],
          ['Languages', <SrcList p="languages" items={c.languages} />],
          ['Time zone', <SrcList p="timeZones" items={c.timeZones} />],
          ['Calling code', <Src p="callingCode">{c.callingCode}</Src>],
          ['Internet', <Src p="tld">{c.tld}</Src>],
          ['Drives on the', <Src p="drivingSide">{c.drivingSide}</Src>],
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
          {c.exports.map((e, i) => (
            <li key={e.item}>
              <span>{e.icon}</span>
              <Src p={`exports.${i}.item`}>{e.item}</Src>
            </li>
          ))}
        </ul>
        <p>
          <Src p="economySummary">{c.economySummary}</Src>
        </p>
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
          {c.religion.map((r, i) => (
            <li key={r.name}>
              <Src p={[`religion.${i}.name`, `religion.${i}.percent`]}>
                {r.name} <b>{r.percent}%</b>
              </Src>
            </li>
          ))}
        </ul>
        <p className={styles.muted}>
          Religion figures from <Src p="religionYear">{c.religionYear}</Src>
        </p>
        <p style={{ marginTop: 12 }}>
          <span className={styles.muted}>Main groups: </span>
          <SrcList p="ethnicGroups" items={c.ethnicGroups} />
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
            ['Highest point', c.nature.highestPeak, 'nature.highestPeak'],
            ['Longest river', c.nature.longestRiver, 'nature.longestRiver'],
            ['Largest lake', c.nature.largestLake, 'nature.largestLake'],
          ] as const
        ).map(
          ([label, n, path]) =>
            n && (
              <div key={label} className={styles.item}>
                <Pictures media={n.image ? [n.image] : []} name={n.name} />
                <p className={styles.cardLabel}>{label}</p>
                <h3>
                  <Src p={`${path}.name`}>{n.name}</Src>{' '}
                  <span className={styles.fact}>
                    <Src p={`${path}.fact`}>{n.fact}</Src>
                  </span>
                </h3>
                <NativeLine n={n.native} en={n.name} p={`${path}.native`} />
                {n.note && (
                  <p className={styles.muted}>
                    <Src p={`${path}.note`}>{n.note}</Src>
                  </p>
                )}
              </div>
            ),
        )}
        <p>
          <span className={styles.muted}>Climate: </span>
          <Src p="nature.climate">{c.nature.climate}</Src>
        </p>
      </>
    ),
  },
  {
    id: 'culture',
    label: 'Culture',
    title: 'Culture & people to know',
    show: (c) => Object.values(c.people).some((list) => list.length > 0),
    render: (c) =>
      (['artists', 'writers', 'composers', 'directors', 'historical'] as const)
        .filter((kind) => c.people[kind].length > 0)
        .map((kind) => (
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
                    <Src p={`people.${kind}.${i}.name`}>{p.name}</Src>{' '}
                    <span className={styles.years}>
                      <Src p={`people.${kind}.${i}.years`}>{p.years}</Src>
                    </span>
                  </h3>
                  <NativeLine n={p.native} en={p.name} p={`people.${kind}.${i}.native`} />
                  <p className={styles.knownFor}>
                    <Src p={`people.${kind}.${i}.knownFor`}>{p.knownFor}</Src>
                  </p>
                </Row>
                {kind === 'artists' && <Pictures media={p.media} look="strip" name={p.name} />}
              </div>
            ))}
            {kind === 'artists' && <ArtLink iso3={c.iso3} className={styles.link} />}
          </div>
        )),
  },
  {
    id: 'wonders',
    label: 'Wonders',
    title: (c) => `${c.wonders.length} wonders`,
    show: (c) => c.wonders.length > 0,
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
        {c.wonders.map((w, i) => (
          <Row
            key={w.rank}
            to={`wonder/${w.rank}`}
            label={`Read about ${w.name}`}
            thumb={mediaUrl(w.media[0], 'thumb')}
            badge={<span className={styles.thumbRank}>{w.rank}</span>}
          >
            <h3>
              <Src p={`wonders.${i}.name`}>{w.name}</Src>
              {w.unesco.listed && (
                <span className={styles.tag}>
                  <Src p={[`wonders.${i}.unesco.listed`, `wonders.${i}.unesco.year`]}>UNESCO</Src>
                </span>
              )}
            </h3>
            <NativeLine n={w.native} en={w.name} p={`wonders.${i}.native`} />
            <p className={styles.muted}>
              {WONDER_ICONS[w.type]} <Src p={`wonders.${i}.location`}>{w.location}</Src>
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
      c.dishes.map((d, i) => (
        <div key={d.name} className={styles.item}>
          <Pictures media={d.image ? [d.image] : []} name={d.name} />
          <h3>
            <Src p={`dishes.${i}.name`}>{d.name}</Src>
          </h3>
          <NativeLine n={d.native} en={d.name} p={`dishes.${i}.native`} />
          <p>
            <Src p={`dishes.${i}.about`}>{d.about}</Src>
          </p>
        </div>
      )),
  },
  {
    id: 'extras',
    label: 'Extras',
    title: 'Extras',
    render: (c) => (
      <>
        {c.recent && (
          <div className={styles.recent}>
            <h3>
              Recent <span className={styles.muted}>(as of {c.recent.asOf})</span>
            </h3>
            <ul>
              {c.recent.items.map((r, i) => (
                <li key={r}>
                  <Src p={`recent.items.${i}`}>{r}</Src>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p>
          <span className={styles.muted}>Sport: </span>
          <Src p="extras.sport">{c.extras.sport}</Src>
        </p>
        <p>
          <span className={styles.muted}>Gift to the world: </span>
          <Src p="extras.contribution">{c.extras.contribution}</Src>
        </p>
        <h3 style={{ marginTop: 24 }}>Sources</h3>
        <ul className={styles.sources}>
          {c.sources.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <SoundCredits data={c} />
      </>
    ),
  },
]

// ---------------------------------------------------------------------------
// Small building blocks.

/** A list in one line ("Swahili, English"); each item is a fact of its own. */
function SrcList({ p, items }: { p: string; items: string[] }) {
  return items.map((x, i) => (
    <span key={x}>
      {i > 0 && ', '}
      <Src p={`${p}.${i}`}>{x}</Src>
    </span>
  ))
}

/** One capital per line; on the short page also its role (the full page has them under Cities). */
function MapTopic({ c }: { c: Country }) {
  const openMap = useOpenMap()
  return (
    <WorldMap
      iso3={c.iso3}
      neighbours={c.borders}
      mapBounds={c.mapBounds}
      zoom="area"
      choices={['world', 'area', 'near']}
      label={`${c.names.en} on the world map`}
      onExpand={openMap}
    />
  )
}

function Capitals({ list }: { list: { name: string; role?: string; path?: string }[] }) {
  if (list.length === 1) return <Src p={`${list[0].path}.name`}>{list[0].name}</Src>
  return list.map((x) => (
    <span key={x.name} className={styles.capLine}>
      <Src p={`${x.path}.name`}>{x.name}</Src>
      {x.role && <small>{x.role}</small>}
    </span>
  ))
}

function Quick({ label, value, note }: { label: string; value: ReactNode; note?: string }) {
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
        <p>
          <Src p="coatOfArms.meaning">{c.coatOfArms.meaning}</Src>
        </p>
      </div>
      <Credit m={img} label="Coat of arms" />
    </>
  )
}
