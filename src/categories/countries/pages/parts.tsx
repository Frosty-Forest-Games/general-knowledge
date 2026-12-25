// Small building blocks shared by the country page and its "read more" panels.
import { createContext, useContext } from 'react'
import { Link } from 'react-router'
import { countryIndex, mediaUrl } from '../data'
import type { Country, Media, Native, WONDER_TYPES } from '../schema'
import { Speak } from '../../../components/Speak'
import { useViewer, type ViewerItem } from '../../../components/Viewer'
import { Src } from '../../../sources/Sources'
import styles from './CountryPage.module.css'

export const fmt = (n: number) => n.toLocaleString('en-GB')

/** The country's main language (ISO 639-1), used to say its words aloud. */
export const LangContext = createContext('en')

export const WONDER_ICONS: Record<(typeof WONDER_TYPES)[number], string> = {
  castle: '🏰',
  religious: '⛪',
  monument: '🗿',
  ancient: '🏛',
  oldtown: '🏙',
  mountain: '⛰',
  water: '🌊',
  nature: '🌲',
}

export function humanNumber(n: number) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1).replace(/\.0$/, '')} billion`
  if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace(/\.0$/, '')} million`
  return fmt(n)
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
}

/** The capital(s) first, then the biggest cities. Panel links use the index in this list. */
export function citiesOf(c: Country) {
  return [
    ...c.capitals.map((city, i) => ({ city, capital: true, path: `capitals.${i}` })),
    ...c.largestCities.map((city, i) => ({ city, capital: false, path: `largestCities.${i}` })),
  ]
}

/** The tag next to a capital: "Capital", or its role when a country has several ("Seat of government"). */
export const capitalTag = (role?: string) => (role ? role[0].toUpperCase() + role.slice(1) : 'Capital')

/** Same word, ignoring case, accents, punctuation and up to `typos` letter differences. */
export function alike(a: string, b: string, typos: number) {
  const norm = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[^\p{L}\p{N}]/gu, '')
      .toLowerCase()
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

/** The original-language name (only if spelled differently from the English), then its sounds. `p`: its place in the data file, for the sources. */
export function NativeLine({ n, en, p = '' }: { n: Native; en: string; p?: string }) {
  const lang = useContext(LangContext)
  const same = alike(n.text, en, 0)
  // Owner's rule: never repeat the English name, so a transliteration that is only a
  // spelling variant of it (Tōkyō, Davit Kakabadze) is left out.
  const showLatin = n.latin && !alike(n.latin, en, 2)
  return (
    <p className={styles.native}>
      {!same && (
        <span className={styles.nativeText}>
          <Src p={`${p}.text`}>{n.text}</Src>
        </span>
      )}
      {!same && showLatin && <span className={styles.muted}> ({n.latin})</span>}
      {!same && ' · '}
      <Sounds n={n} p={p} />
      <Speak text={n.say ?? n.text} lang={n.lang?.split('/')[0] ?? lang} audio={n.audio ? mediaUrl({ commons: null, file: n.audio }) : null} />
    </p>
  )
}

export function Phonetics({ n, p }: { n: Native; p?: string }) {
  const lang = useContext(LangContext)
  return (
    <p className={styles.native}>
      <Sounds n={n} p={p} />
      <Speak text={n.say ?? n.text} lang={n.lang?.split('/')[0] ?? lang} audio={n.audio ? mediaUrl({ commons: null, file: n.audio }) : null} />
    </p>
  )
}

export function Sounds({ n, p = '' }: { n: Native; p?: string }) {
  return (
    <span className={styles.sounds}>
      <Src p={[`${p}.simpleEn`, `${p}.simpleRu`]}>
        {n.simpleEn} <span className={styles.dot}>·</span> {n.simpleRu}
      </Src>
      {n.stressUnknown && ' (stress not known)'}
    </span>
  )
}

export function CountryLinks({ codes }: { codes: string[] }) {
  return (
    <>
      {codes.map((code, i) => {
        const e = countryIndex.find((x) => x.iso3 === code)
        const name = e?.en ?? code
        return (
          <span key={code}>
            {i > 0 && ', '}
            {e?.hasData ? (
              <Link className={styles.link} to={`/countries/country/${code}`}>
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

export function Facts({ rows }: { rows: [string, React.ReactNode][] }) {
  if (!rows.length) return null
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

export function caption(m: Media) {
  return m.title ? `${m.title}${m.year ? `, ${m.year}` : ''}` : undefined
}

export function toViewer(media: Media[], fallbackCaption?: string): ViewerItem[] {
  return media.map((m) => ({
    src: mediaUrl(m)!,
    caption: caption(m) ?? fallbackCaption,
    credit: { author: m.author, license: m.license, source: m.source },
  }))
}

/**
 * Pictures that open full-screen when tapped.
 * "stack": full-width pictures one under another (nature, dishes, banknotes).
 * "strip": a row of small squares (an artist's paintings).
 * "gallery": a sideways-swiping row of large pictures (the "read more" panels).
 */
export function Pictures({ media, look = 'stack', name }: { media: Media[]; look?: 'stack' | 'strip' | 'gallery'; name?: string }) {
  const open = useViewer()
  if (!media.length) return null
  return (
    <div className={styles[look]}>
      {media.map((m, i) => (
        <figure key={m.file}>
          <button
            type="button"
            className={styles.pictureButton}
            onClick={() => open(toViewer(media, name), i)}
            aria-label={`View ${caption(m) ?? name ?? 'picture'} full-screen`}
          >
            <img src={mediaUrl(m, look === 'strip' ? 'thumb' : 'large')} alt={m.title ?? ''} loading="lazy" />
          </button>
          {m.title && <figcaption>{caption(m)}</figcaption>}
          {look !== 'strip' && <Credit m={m} />}
        </figure>
      ))}
    </div>
  )
}

export function Credit({ m, label }: { m: Media | null | undefined; label?: string }) {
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

/** A tappable list row that opens a "read more" panel. (The link covers the row;
 * speaker buttons sit on top of it.) */
export function Row({
  to,
  label,
  thumb,
  round,
  badge,
  children,
}: {
  to: string
  label: string
  thumb?: string
  round?: boolean
  badge?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className={styles.row}>
      <span className={`${styles.rowThumb} ${round ? styles.round : ''}`}>
        {thumb ? <img src={thumb} alt="" loading="lazy" /> : null}
        {badge}
      </span>
      <div className={styles.rowText}>{children}</div>
      <span className={styles.chevron} aria-hidden>
        ›
      </span>
      <Link to={to} state={{ fromPage: true }} className={styles.rowLink} aria-label={label} />
    </div>
  )
}

/** Who recorded the words' sounds (data:audio): real people from Wikimedia Commons need their credit. */
export function SoundCredits({ data }: { data: unknown }) {
  const people = new Set<string>()
  let computer = false
  const walk = (o: unknown): void => {
    if (Array.isArray(o)) o.forEach(walk)
    else if (o && typeof o === 'object') {
      const by = (o as { audioBy?: unknown }).audioBy
      if (typeof by === 'string')
        for (const b of by.split('; '))
          if (b.startsWith('Computer voice')) computer = true
          else people.add(b)
      Object.values(o).forEach(walk)
    }
  }
  walk(data)
  if (!people.size && !computer) return null
  return (
    <p className={styles.soundCredits}>
      Sounds: {people.size ? `recordings by ${[...people].join(', ')}` : ''}
      {people.size && computer ? '; other words by a computer voice (Microsoft).' : computer ? 'computer voice (Microsoft).' : '.'}
    </p>
  )
}
