// Paintings without names, to look at and guess for yourself. A tap reveals who painted it. Nothing is counted.
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useSetting } from '../../../app/settings'
import { art, artistOf, groupOf, makerOf, movements, paintingsIn, schoolsOf } from '../data'
import { Columns, Small } from '../parts'
import styles from '../Art.module.css'

const ON_WALL = 16

function shuffled<T>(list: T[]) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function UnlabelledPage() {
  const [scope, setScope] = useSetting<string>('artWall', 'all')
  const [round, setRound] = useState(0)
  const [seen, setSeen] = useState<Set<string>>(new Set())
  const known = scope === 'all' || groupOf(scope) ? scope : 'all'
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const wall = useMemo(() => shuffled(known === 'all' ? art.paintings : paintingsIn(known)).slice(0, ON_WALL), [known, round])
  return (
    <>
      <h1 className={styles.title}>Without labels</h1>
      <p className={styles.intro}>Who painted it? Tap a painting to see.</p>
      <div className={styles.tools}>
        <select value={known} onChange={(e) => setScope(e.target.value)} aria-label="Paintings from">
          <option value="all">Everything</option>
          {movements.map((m) => (
            <optgroup key={m.id} label={m.name}>
              <option value={m.id}>All schools</option>
              {schoolsOf(m.id).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            setSeen(new Set())
            setRound(round + 1)
            window.scrollTo(0, 0)
          }}
        >
          Other paintings
        </button>
      </div>
      <Columns list={wall}>
        {(p) =>
          seen.has(p.id) ? (
            <Link key={p.id} to={`/art/painting/${p.id}`} className={styles.tile}>
              <Small p={p} />
              <span className={`${styles.tileText} page-enter`}>
                <b>{makerOf(p) || artistOf(p.artist)?.name}</b>
                {p.title}
                <small>{p.schools.map((s) => groupOf(s)?.name).filter(Boolean).join(', ')} ›</small>
              </span>
            </Link>
          ) : (
            <button key={p.id} type="button" className={styles.tile} onClick={() => setSeen(new Set(seen).add(p.id))} aria-label="A painting without a label: tap to see who painted it">
              <Small p={p} secret />
            </button>
          )
        }
      </Columns>
    </>
  )
}
