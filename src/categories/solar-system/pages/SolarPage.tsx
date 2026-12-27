// The main screen of the Solar System: the picture (two views) and a plain list of everything.
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useSetting } from '../../../app/settings'
import { Src, usePageSources } from '../../../sources/Sources'
import { colourOf, entryOf, hasPage, solarIndex } from '../data'
import type { SolarEntry } from '../schema'
import { SolarPicture, type PictureView } from './SolarPicture'
import styles from '../Solar.module.css'

const VIEWS: Record<PictureView, { label: string; note: string }> = {
  order: { label: 'Order', note: 'The Sun and planets in their order. Distances and sizes are not to scale.' },
  size: {
    label: 'True size',
    note: 'Sizes are to scale, distances are not. The Sun is so big that only its edge fits. Saturn is drawn without its rings.',
  },
}
const KINDS = { star: 'Star', planet: 'Planet', moon: 'Moon', dwarf: 'Dwarf planet' } as const

/** A moon without a page of its own is a card on its planet's page. */
const linkOf = (e: SolarEntry) => (hasPage(e.id) ? `/solar-system/${e.id}` : e.of && hasPage(e.of) ? `/solar-system/${e.of}?open=moons` : null)

export function SolarPage() {
  const [view, setView] = useSetting<PictureView>('solarView', 'order')
  const [picked, setPicked] = useState<SolarEntry | null>(null)
  const navigate = useNavigate()
  usePageSources('solar-system', 'index')

  const pick = (id: string) => {
    const e = entryOf(id)!
    const to = linkOf(e)
    if (to) navigate(to)
    else setPicked(e)
  }

  const top = solarIndex.filter((e) => !e.of && e.kind !== 'dwarf')
  return (
    <>
      <h1 className={styles.mainTitle}>Solar System</h1>
      <div className={styles.views} role="radiogroup" aria-label="View of the picture">
        {(Object.keys(VIEWS) as PictureView[]).map((v) => (
          <button key={v} role="radio" aria-checked={view === v} className={view === v ? styles.viewOn : ''} onClick={() => setView(v)}>
            {VIEWS[v].label}
          </button>
        ))}
      </div>
      <SolarPicture view={view} onPick={pick} />
      <p className={styles.note} role="status">
        {picked ? `The page about ${picked.kind === 'star' ? 'the ' : ''}${picked.en} hasn’t been written yet.` : VIEWS[view].note}
      </p>

      <ul className={styles.list}>
        {top.map((e) => (
          <Item key={e.id} e={e} />
        ))}
      </ul>
      <h2 className={styles.listTitle}>Dwarf planets</h2>
      <ul className={styles.list}>
        {solarIndex
          .filter((e) => e.kind === 'dwarf')
          .map((e) => (
            <Item key={e.id} e={e} />
          ))}
      </ul>
    </>
  )
}

function Item({ e }: { e: SolarEntry }) {
  const at = solarIndex.indexOf(e)
  const to = linkOf(e)
  const moons = solarIndex.filter((m) => m.of === e.id)
  return (
    <li>
      <div className={`${styles.item} ${to ? '' : styles.later}`}>
        <span className={styles.disc} style={{ background: colourOf(e.id) }} aria-hidden />
        <span className={styles.itemText}>
          <span className={styles.itemName}>
            <Src p={`${at}.en`}>{e.en}</Src>
          </span>
          <span className={styles.itemSub}>
            <Src p={`${at}.ru`}>{e.ru}</Src> · {KINDS[e.kind]}
            {e.diameterKm && (
              <>
                {' · '}
                <Src p={`${at}.diameterKm`}>{`${e.diameterKm.toLocaleString('en-GB')} km`}</Src>
              </>
            )}
          </span>
        </span>
        <span className={styles.itemEnd} aria-hidden={!!to}>
          {to ? '›' : 'Coming soon'}
        </span>
        {to && <Link to={to} className={styles.itemLink} aria-label={e.en} />}
      </div>
      {moons.length > 0 && (
        <ul className={styles.moons}>
          {moons.map((m) => (
            <Item key={m.id} e={m} />
          ))}
        </ul>
      )}
    </li>
  )
}
