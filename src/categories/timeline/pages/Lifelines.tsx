// Lifelines: a bar from birth to death for each person. The current year is the line in the middle, the same for all,
// and the bars slide under it, so that everybody's age and everybody's overlap can be compared at a glance.
import { Link } from 'react-router'
import { ageIn, isAlive, lifeText, personOf } from '../data'
import type { IndexPerson } from '../schema'
import { lifelines, usePins } from '../state'
import { Face, PinButton } from './parts'
import styles from '../Timeline.module.css'

/** Years shown on each side of the current one. */
const REACH = 72
/** A part of a bar shorter than this has no room for its year inside: the year stands beside the bar. */
const ROOM = 21

export function Lifelines({ year }: { year: number }) {
  const { pins } = usePins()
  const pinned = pins.map((id) => personOf(id)!)
  const others = lifelines(year).filter((p) => !pins.includes(p.id))
  return (
    <section className={styles.lifelines} aria-labelledby="lifelines">
      <div className={styles.head}>
        <h2 id="lifelines">Alive in {year}</h2>
        <Link to="/timeline/people" className={styles.find}>
          <svg viewBox="0 0 24 24" aria-hidden>
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="M15.5 15.5 20 20" />
          </svg>
          Find a person
        </Link>
      </div>
      <ul>
        {[...pinned, ...others].map((p) => (
          <Lifeline key={p.id} p={p} year={year} />
        ))}
      </ul>
      <p className={styles.hint}>The number is the age reached in {year}. A pin keeps a person at the top, up to five.</p>
    </section>
  )
}

function Lifeline({ p, year }: { p: IndexPerson; year: number }) {
  const alive = isAlive(p, year)
  const place = (y: number) => Math.min(100, Math.max(0, ((y - year + REACH) / (2 * REACH)) * 100))
  const end = p.died ?? year + REACH
  const left = place(p.born)
  const right = place(end)
  // A year written inside the bar needs room; otherwise it stands beside it, clear of the age. The absent need no second mention.
  const inside = alive ? { born: year - p.born >= ROOM, died: end - year >= ROOM } : { born: end - p.born >= 2 * ROOM, died: end - p.born >= 2 * ROOM }
  // A pinned person from far away: the bar would lie outside the picture.
  const visible = p.born < year + REACH && end > year - REACH
  return (
    <li className={`${styles.lifeline} ${alive ? '' : styles.gone}`} data-person={p.id}>
      <Face p={p} />
      <div className={styles.itemText}>
        <h3>{p.name}</h3>
        <p className={styles.sub}>{p.known}</p>
      </div>
      <PinButton p={p} />
      <div className={styles.track} role="img" aria-label={`${lifeText(p)}: ${alive ? `aged ${ageIn(p, year)} in ${year}` : year < p.born ? 'not born yet' : `died ${p.died}`}`}>
        {visible && (
          <span className={styles.bar} style={{ left: `${left}%`, width: `${right - left}%` }} data-cut={`${p.born < year - REACH ? 'l' : ''}${end > year + REACH ? 'r' : ''}`}>
            {inside.born && <small className={styles.bornIn}>{p.born}</small>}
            {inside.died && p.died !== null && <small className={styles.diedIn}>{p.died}</small>}
          </span>
        )}
        {alive && !inside.born && (
          <small className={styles.beside} style={{ right: `calc(100% - min(${left}%, 50% - 19px) + 4px)` }}>
            {p.born}
          </small>
        )}
        {alive && !inside.died && p.died !== null && (
          <small className={styles.beside} style={{ left: `calc(max(${right}%, 50% + 19px) + 4px)` }}>
            {p.died}
          </small>
        )}
        {alive ? (
          <span className={styles.age}>{ageIn(p, year)}</span>
        ) : (
          <span className={`${styles.absent} ${year < p.born ? styles.before : styles.after}`}>{year < p.born ? 'not born yet' : `died ${p.died}`}</span>
        )}
      </div>
      <Link to={`/timeline/person/${p.id}`} className={styles.cover} aria-label={p.name} />
    </li>
  )
}
