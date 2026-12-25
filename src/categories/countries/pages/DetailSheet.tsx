// "Read more" panel (spec layer 3) for a city, a person or a wonder. It slides over the
// country page, so closing it returns to exactly the same spot. Address:
// #/countries/country/{ISO3}/{kind}/{id}, e.g. …/JPN/wonder/3 or …/GEO/artists/0.
import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation, useNavigate, useOutletContext, useParams } from 'react-router'
import type { Country } from '../schema'
import { mediaUrl } from '../data'
import { CountryOutline } from '../../../maps/CountryOutline'
import { useViewer } from '../../../components/Viewer'
import { SourcesButton, Src } from '../../../sources/Sources'
import { capitalTag, citiesOf, Credit, Facts, fmt, initials, NativeLine, Pictures, toViewer, WONDER_ICONS } from './parts'
import styles from './DetailSheet.module.css'
import page from './CountryPage.module.css'

export const PEOPLE = {
  artists: { one: 'Artist', many: 'Artists', works: 'Famous paintings' },
  writers: { one: 'Writer', many: 'Writers', works: 'Key works' },
  composers: { one: 'Composer', many: 'Composers', works: 'Key works' },
  directors: { one: 'Film director', many: 'Film directors', works: 'Films' },
  historical: {
    one: 'Historical figure',
    many: 'Historical figures',
    works: 'Known for',
  },
} as const
type PersonKind = keyof typeof PEOPLE

const WONDER_LABELS = {
  castle: 'Castle',
  religious: 'Religious site',
  monument: 'Monument',
  ancient: 'Ancient site',
  oldtown: 'Old town',
  mountain: 'Mountain',
  water: 'Water',
  nature: 'Nature',
} as const

interface Entry {
  id: string
  name: string
  body: ReactNode
}

export function DetailSheet() {
  const c = useOutletContext<Country>()
  const { kind = '', id = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const scroller = useRef<HTMLDivElement>(null)
  const fromPage = !!(location.state as { fromPage?: boolean } | null)?.fromPage

  const close = () => (fromPage ? navigate(-1) : navigate(`/countries/country/${c.iso3}`, { replace: true }))

  // The page underneath stays where it was; only the panel scrolls.
  useEffect(() => {
    const html = document.documentElement
    const before = html.style.overflow
    html.style.overflow = 'hidden'
    return () => {
      html.style.overflow = before
    }
  }, [])

  useEffect(() => {
    scroller.current?.scrollTo(0, 0)
  }, [kind, id])

  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && !history.state?.usr?.viewer && close()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  const { label, list } = entries(c, kind)
  const at = list.findIndex((e) => e.id === id)
  if (at < 0) return null
  const entry = list[at]
  const prev = list[at - 1]
  const next = list[at + 1]
  const link = (e: Entry) => `/countries/country/${c.iso3}/${kind}/${e.id}`

  // Drawn at the top of the document so it covers the app's top and bottom bars.
  return createPortal(
    <div className={styles.sheet} role="dialog" aria-modal="true" aria-label={entry.name}>
      <div className={styles.bar}>
        <button className={styles.back} onClick={close}>
          <span aria-hidden>‹</span> {c.names.en}
        </button>
        <span className={styles.where}>
          {label} {list.length > 1 && `· ${at + 1} of ${list.length}`}
        </span>
        <SourcesButton />
      </div>
      <div ref={scroller} className={styles.scroll}>
        <div key={entry.id} className={`${styles.content} page-enter`}>
          {entry.body}
          <nav className={styles.prevNext}>
            {prev ? (
              <Link to={link(prev)} replace state={location.state} className={styles.prev}>
                <small>‹ Previous</small>
                {prev.name}
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link to={link(next)} replace state={location.state} className={styles.next}>
                <small>Next ›</small>
                {next.name}
              </Link>
            )}
          </nav>
        </div>
      </div>
    </div>,
    document.body,
  )
}

function entries(c: Country, kind: string): { label: string; list: Entry[] } {
  if (kind === 'city') {
    return {
      label: 'Cities',
      list: citiesOf(c).map(({ city, capital, path }, i) => ({
        id: String(i),
        name: city.name,
        body: (
          <>
            <Pictures media={city.media} look="gallery" name={city.name} />
            <h1 className={styles.title}>
              {capital && <span className={page.star}>★ </span>}
              <Src p={`${path}.name`}>{city.name}</Src>
              {capital && (
                <span className={page.tag}>
                  <Src p={`${path}.role`}>{capitalTag(city.role)}</Src>
                </span>
              )}
            </h1>
            <NativeLine n={city.native} en={city.name} p={`${path}.native`} />
            <p className={styles.lead}>
              <Src p={`${path}.about`}>{city.about}</Src>
            </p>
            <Facts
              rows={[
                ['Population', <Src p={[`${path}.population`, `${path}.year`]}>{`${fmt(city.population)} (${city.year})`}</Src>],
                ...(city.founded ? [['Founded', <Src p={`${path}.founded`}>{city.founded}</Src>] as [string, ReactNode]] : []),
                ['Where', <Src p={[`${path}.location`, `${path}.lat`]}>{city.location}</Src>],
              ]}
            />
            <CountryOutline
              iso3={c.iso3}
              mapBounds={c.mapBounds}
              // This city, plus the capital(s) for orientation.
              cities={[
                { name: city.name, lat: city.lat, lon: city.lon, capital },
                ...c.capitals.filter((x) => x !== city).map((x) => ({ name: x.name, lat: x.lat, lon: x.lon, capital: true })),
              ]}
              label={`Where ${city.name} is in ${c.names.en}`}
            />
          </>
        ),
      })),
    }
  }

  if (kind in PEOPLE) {
    const k = kind as PersonKind
    return {
      label: PEOPLE[k].many,
      list: c.people[k].map((p, i) => ({
        id: String(i),
        name: p.name,
        body: (
          <>
            <div className={styles.personHead}>
              <PortraitButton p={p} />
              <div>
                <h1 className={styles.title}>
                  <Src p={`people.${k}.${i}.name`}>{p.name}</Src>
                </h1>
                <p className={page.muted}>
                  <Src p={`people.${k}.${i}.years`}>{p.years}</Src>
                </p>
              </div>
            </div>
            <NativeLine n={p.native} en={p.name} p={`people.${k}.${i}.native`} />
            <p className={styles.knownFor}>
              <Src p={`people.${k}.${i}.knownFor`}>{p.knownFor}</Src>
            </p>
            <p className={styles.lead}>
              <Src p={`people.${k}.${i}.about`}>{p.about}</Src>
            </p>
            {p.works.length > 0 && !(k === 'artists' && p.media.length > 0) && (
              <>
                <h2 className={styles.h2}>{PEOPLE[k].works}</h2>
                <ul className={styles.works}>
                  {p.works.map((w, j) => (
                    <li key={w.title}>
                      <Src p={[`people.${k}.${i}.works.${j}.title`, `people.${k}.${i}.works.${j}.year`]}>
                        {w.title} {w.year && <span className={page.muted}>{w.year}</span>}
                      </Src>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {p.media.length > 0 && (
              <>
                <h2 className={styles.h2}>{k === 'artists' ? 'Paintings' : 'Pictures'}</h2>
                <Pictures media={p.media} look="gallery" name={p.name} />
              </>
            )}
            <Credit m={p.portrait} label="Portrait" />
          </>
        ),
      })),
    }
  }

  if (kind === 'wonder') {
    return {
      label: 'Wonders',
      list: c.wonders.map((w, i) => ({
        id: String(w.rank),
        name: w.name,
        body: (
          <>
            <Pictures media={w.media} look="gallery" name={w.name} />
            <h1 className={styles.title}>
              <span className={page.rank}>{w.rank}</span>
              <Src p={`wonders.${i}.name`}>{w.name}</Src>
            </h1>
            <NativeLine n={w.native} en={w.name} p={`wonders.${i}.native`} />
            <p className={styles.tags}>
              <span>
                {WONDER_ICONS[w.type]} {WONDER_LABELS[w.type]}
              </span>
              {w.unesco.listed && (
                <span className={styles.unesco}>
                  <Src p={[`wonders.${i}.unesco.listed`, `wonders.${i}.unesco.year`]}>
                    UNESCO World Heritage
                    {w.unesco.year ? ` · ${w.unesco.year}` : ''}
                  </Src>
                </span>
              )}
            </p>
            <p className={styles.lead}>
              <Src p={`wonders.${i}.about`}>{w.about}</Src>
            </p>
            <Facts
              rows={
                w.natural
                  ? w.keyFact
                    ? [['Key fact', <Src p={`wonders.${i}.keyFact`}>{w.keyFact}</Src>]]
                    : []
                  : [
                      ...(w.built ? [['Built', <Src p={`wonders.${i}.built`}>{w.built}</Src>] as [string, ReactNode]] : []),
                      ...(w.builtBy ? [['By', <Src p={`wonders.${i}.builtBy`}>{w.builtBy}</Src>] as [string, ReactNode]] : []),
                    ]
              }
            />
            <p className={page.muted}>
              <Src p={[`wonders.${i}.location`, `wonders.${i}.lat`]}>{w.location}</Src>
            </p>
            <CountryOutline
              iso3={c.iso3}
              mapBounds={c.mapBounds}
              pins={[{ n: w.rank, lat: w.lat, lon: w.lon, label: w.name }]}
              label={`Where ${w.name} is in ${c.names.en}`}
            />
          </>
        ),
      })),
    }
  }

  return { label: '', list: [] }
}

function PortraitButton({ p }: { p: Country['people']['artists'][number] }) {
  const open = useViewer()
  if (!p.portrait) return <span className={`${styles.portrait} ${styles.initials}`}>{initials(p.name)}</span>
  return (
    <button type="button" className={styles.portraitButton} onClick={() => open(toViewer([p.portrait!], p.name))} aria-label={`View portrait of ${p.name}`}>
      <img className={styles.portrait} src={mediaUrl(p.portrait)} alt="" />
    </button>
  )
}
