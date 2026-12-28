// Building blocks shared by the Timeline's pages.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Src } from '../../../sources/Sources'
import { mediaUrl } from '../../countries/data'
import { initials } from '../../countries/pages/parts'
import { ageIn, isAlive, spanText } from '../data'
import { KINDS, REGIONS, type IndexItem, type IndexPerson } from '../schema'
import { MAX_PINS, usePins, useSwitches, type Switch } from '../state'
import styles from '../Timeline.module.css'

const thumb = (file?: string) => (file ? mediaUrl({ commons: null, file }) : undefined)

const SWITCHES: [Switch, string, string][] = [
  ['event', 'Events', KINDS.event],
  ['discovery', 'Discoveries', KINDS.discovery],
  ['creation', 'Creations', KINDS.creation],
  ['people', 'People', 'People'],
]

/** The four switches, in the same state on every page. */
export function Switches({ value }: { value: ReturnType<typeof useSwitches> }) {
  return (
    <div className={styles.switches} role="group" aria-label="What to show">
      {SWITCHES.map(([id, label, full]) => (
        <button key={id} type="button" role="switch" aria-checked={value.on.has(id)} aria-label={full} className={value.on.has(id) ? styles.switchOn : ''} onClick={() => value.toggle(id)}>
          {label}
        </button>
      ))}
    </div>
  )
}

/** One item in a list: picture, title, short line, region. `sourced`: the page's sources are this item's. */
export function ItemRow({ i, sourced, label, late }: { i: IndexItem; sourced?: boolean; label?: ReactNode; late?: string }) {
  const src = (field: string, text: string) => (sourced ? <Src p={`items.${i.id}.${field}`}>{text}</Src> : text)
  const picture = thumb(i.thumb)
  return (
    <li className={`${styles.item} ${late ? styles.late : ''}`}>
      {picture && (
        <span className={styles.thumb}>
          <img src={picture} alt="" loading="lazy" />
        </span>
      )}
      <div className={styles.itemText}>
        <p className={styles.eyebrow}>{late ? <span className={styles.lateNote}>{late}</span> : (label ?? REGIONS[i.region])}</p>
        <h3>{src('title', i.title)}</h3>
        <p className={styles.line}>{src('line', i.line)}</p>
      </div>
      <Link to={`/timeline/item/${i.id}`} className={styles.cover} aria-label={i.title} />
    </li>
  )
}

/** Something that lasted several years: one small line. */
export function OngoingRow({ i }: { i: IndexItem }) {
  const picture = thumb(i.thumb)
  return (
    <li className={styles.ongoing}>
      <span className={styles.smallThumb}>{picture && <img src={picture} alt="" loading="lazy" />}</span>
      <div className={styles.itemText}>
        <h3>{i.title}</h3>
        <p className={styles.sub}>
          {i.span!.what}, {spanText(i.span!)} · {REGIONS[i.region]}
        </p>
      </div>
      <Link to={`/timeline/item/${i.id}`} className={styles.cover} aria-label={i.title} />
    </li>
  )
}

export function Face({ p }: { p: IndexPerson }) {
  const picture = thumb(p.thumb)
  return <span className={styles.face}>{picture ? <img src={picture} alt="" loading="lazy" /> : initials(p.name)}</span>
}

/** Pins a person to the top of the lifelines; the same tap unpins. */
export function PinButton({ p }: { p: IndexPerson }) {
  const { pins, toggle } = usePins()
  const [full, setFull] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const on = pins.includes(p.id)
  return (
    <span className={styles.pinPlace}>
      <button
        type="button"
        className={`${styles.pin} ${on ? styles.pinOn : ''}`}
        aria-pressed={on}
        aria-label={on ? `Unpin ${p.name}` : `Pin ${p.name}`}
        onClick={() => {
          if (toggle(p.id)) return setFull(false)
          setFull(true)
          window.clearTimeout(timer.current)
          timer.current = window.setTimeout(() => setFull(false), 3500)
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M9 3.8h6l-.8 6 3 3.2v1.6H6.8V13l3-3.2zM12 14.6v5.8" />
        </svg>
      </button>
      {full && (
        <span role="status" className={styles.pinFull}>
          {MAX_PINS} people are pinned already. Unpin one first.
        </span>
      )}
    </span>
  )
}

/** "56", "born this year", "died this year, aged 59", "not born yet", "died 1883" */
export function ageText(p: IndexPerson, year: number) {
  if (year < p.born) return 'not born yet'
  if (!isAlive(p, year)) return `died ${p.died}`
  if (p.died === year) return `died this year, aged ${ageIn(p, year)}`
  if (p.born === year) return 'born this year'
  return `aged ${ageIn(p, year)}`
}

/** A person in a list: face, name (`say`: with its pronunciation), what they are known for, a line of our own, and the pin. */
export function PersonRow({ p, say, children }: { p: IndexPerson; say?: boolean; children?: ReactNode }) {
  return (
    <li className={styles.person}>
      <Face p={p} />
      <div className={styles.itemText}>
        <h3>{p.name}</h3>
        {say && (
          <p className={styles.sub}>
            {p.say[0]} · {p.say[1]}
          </p>
        )}
        <p className={styles.sub}>{p.known}</p>
        {children && <p className={styles.sub}>{children}</p>}
      </div>
      <Link to={`/timeline/person/${p.id}`} className={styles.cover} aria-label={p.name} />
      <PinButton p={p} />
    </li>
  )
}
