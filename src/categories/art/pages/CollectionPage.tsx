// The main screen: the whole collection, four ways in.
import { useState } from 'react'
import { Link } from 'react-router'
import { useSetting } from '../../../app/settings'
import { countryIndex } from '../../countries/data'
import { art, movements, paintingOf, paintingsIn, schoolsOf } from '../data'
import { ArtistRow, Choice, Small } from '../parts'
import { GENRES, type GenreId, type GroupEntry, type PaintingEntry } from '../schema'
import styles from '../Art.module.css'

const WAYS = { movements: 'Movements', places: 'Places', genres: 'Genres', artists: 'Artists' }

export function CollectionPage() {
  const [way, setWay] = useSetting<keyof typeof WAYS>('artWay', 'movements')
  return (
    <>
      <h1 className={styles.title}>Art</h1>
      <Choice label="Ways into the collection" options={WAYS} value={way} set={setWay} />
      {way === 'movements' && <Timeline />}
      {way === 'places' && <Places />}
      {way === 'genres' && <Genres />}
      {way === 'artists' && <Artists />}
    </>
  )
}

/** Paintings spread over the list, so that a preview shows different painters. */
const spread = (list: PaintingEntry[], n: number) => {
  const seen = new Set<string>()
  const first = list.filter((p) => !seen.has(p.artist) && seen.add(p.artist))
  const pool = first.length >= n ? first : list
  return Array.from({ length: Math.min(n, pool.length) }, (_, i) => pool[Math.floor((i * pool.length) / Math.min(n, pool.length))])
}

/** The paintings that stand for a movement or school. */
const picturesOf = (g: GroupEntry) => {
  const list = g.pictures.map(paintingOf).filter((p) => p !== undefined)
  return list.length ? list : paintingsIn(g.id)
}

/** Paintings chosen as signs of a movement or school: clear, typical ones, better for a small preview. */
const typical = new Set(art.groups.flatMap((g) => g.pictures))

function Preview({ list }: { list: PaintingEntry[] }) {
  const best = list.filter((p) => typical.has(p.id))
  return (
    <span className={styles.preview}>
      {spread(best.length >= 4 ? best : list, 4).map((p) => (
        <Small key={p.id} p={p} />
      ))}
    </span>
  )
}

function Timeline() {
  return (
    <ol className={styles.timeline}>
      {movements.map((m) => (
        <Movement key={m.id} m={m} />
      ))}
    </ol>
  )
}

function Movement({ m }: { m: GroupEntry }) {
  const schools = schoolsOf(m.id)
  const [open, setOpen] = useState(movements.length === 1)
  return (
    <li>
      <span className={styles.when}>{m.years}</span>
      <Link to={`/art/group/${m.id}`} className={styles.card}>
        <Preview list={picturesOf(m)} />
        <h2>{m.name}</h2>
        <p>{m.hook}</p>
      </Link>
      {schools.length > 0 && (
        <button type="button" className={styles.more} aria-expanded={open} onClick={() => setOpen(!open)}>
          {schools.length} schools <span aria-hidden>{open ? '−' : '+'}</span>
        </button>
      )}
      {open && (
        <ul className={styles.list}>
          {schools.map((s) => {
            const face = picturesOf(s)[0]
            return (
              <li key={s.id}>
                <Link to={`/art/group/${s.id}`} className={styles.row}>
                  <span className={styles.thumb}>{face && <Small p={face} />}</span>
                  <span className={styles.rowText}>
                    <b>{s.name}</b> <span className={styles.years}>{s.years}</span>
                    <small>{s.hook}</small>
                  </span>
                  <span className={styles.chevron} aria-hidden>
                    ›
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </li>
  )
}

const century = (p: PaintingEntry) => Math.floor(p.from / 100) * 100

function Places() {
  const places = [...new Set(art.paintings.map((p) => p.country))].map((iso3) => ({ iso3, name: countryIndex.find((c) => c.iso3 === iso3)?.en ?? iso3 }))
  return places
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(({ iso3, name }) => {
      const mine = art.paintings.filter((p) => p.country === iso3)
      return (
        <section key={iso3} className={styles.section}>
          <h2>{name}</h2>
          {[...new Set(mine.map(century))].sort().map((c) => {
            const list = mine.filter((p) => century(p) === c)
            return (
              <Link key={c} to={`/art/place/${iso3}/${c}`} className={styles.card}>
                <Preview list={list} />
                <h3>{c}s</h3>
                <p>{list.length} paintings</p>
              </Link>
            )
          })}
        </section>
      )
    })
}

function Genres() {
  return (
    <div className={styles.cards}>
      {(Object.keys(GENRES) as GenreId[]).map((g) => {
        const list = art.paintings.filter((p) => p.genres.includes(g))
        if (!list.length) return null
        return (
          <Link key={g} to={`/art/genre/${g}`} className={styles.card}>
            <Preview list={list} />
            <h2>{GENRES[g]}</h2>
            <p>{list.length === 1 ? '1 painting' : `${list.length} paintings`}</p>
          </Link>
        )
      })}
    </div>
  )
}

function Artists() {
  const [order, setOrder] = useSetting<'az' | 'time'>('artArtists', 'az')
  return (
    <>
      <Choice label="Order of the artists" options={{ az: 'A–Z', time: 'Alive at the same time' }} value={order} set={setOrder} />
      {order === 'az' ? (
        <ul className={styles.list}>
          {art.artists.map((a) => (
            <ArtistRow key={a.id} id={a.id} />
          ))}
        </ul>
      ) : (
        <Lives />
      )}
    </>
  )
}

/** Every artist's life as a bar; the slider picks a year and shows who was alive in it. */
function Lives() {
  const list = [...art.artists].sort((a, b) => a.born - b.born || a.died - b.died)
  const from = Math.floor(Math.min(...list.map((a) => a.born)) / 10) * 10
  const to = Math.ceil(Math.max(...list.map((a) => a.died)) / 10) * 10
  const [year, setYear] = useState(Math.min(to, Math.max(from, 1650)))
  if (!list.length) return null
  const at = (y: number) => `${((y - from) / (to - from)) * 100}%`
  const alive = list.filter((a) => a.born <= year && year <= a.died)
  return (
    <div className={styles.lives}>
      <div className={styles.year}>
        <label htmlFor="art-year">
          <b>{year}</b> {alive.length} of these {list.length} painters alive
        </label>
        <input id="art-year" type="range" min={from} max={to} value={year} onChange={(e) => setYear(Number(e.target.value))} />
      </div>
      <ul style={{ '--year': at(year) } as React.CSSProperties}>
        {list.map((a) => {
          const on = alive.includes(a)
          return (
            <li key={a.id} className={on ? '' : styles.gone}>
              <Link to={`/art/artist/${a.id}`}>
                <span>
                  {a.name}
                  <small>{on ? `${/^c\.|^\d+\//.test(a.years) ? 'about ' : ''}${year - a.born} years old` : a.years}</small>
                </span>
                <span className={styles.bar} style={{ marginLeft: at(a.born), width: `calc(${at(a.died)} - ${at(a.born)})` }} />
              </Link>
            </li>
          )
        })}
      </ul>
      <p className={styles.fine}>Ages are calculated from the years of birth, so they can be one year too high.</p>
    </div>
  )
}
