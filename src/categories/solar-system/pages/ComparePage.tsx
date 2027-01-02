// Compare: two planets side by side, at their true sizes and with their key numbers.
// Every number is the one on the planet's own page, with the same source.
import { useEffect, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { Src, usePageSources } from '../../../sources/Sources'
import page from '../../countries/pages/CountryPage.module.css'
import { colourOf, comparable, entryOf, loadBody } from '../data'
import type { Body, Row } from '../schema'
import { SizeCompare } from './diagrams'
import styles from '../Solar.module.css'

/** The rows, in this order: the planets' pages all use these labels (scripts/validate-solar.ts checks it). */
const ROWS: { label: string; from: 'keys' | 'size' }[] = [
  { label: 'Type', from: 'keys' },
  { label: 'Diameter', from: 'keys' },
  { label: 'Mass', from: 'size' },
  { label: 'Gravity', from: 'size' },
  { label: 'Distance from the Sun', from: 'keys' },
  { label: 'Day', from: 'keys' },
  { label: 'Year', from: 'keys' },
  { label: 'Temperature', from: 'keys' },
  { label: 'Moons', from: 'keys' },
]

/** A planet's row of that label, and its place in the data file. */
function find(b: Body, { label, from }: (typeof ROWS)[number]): { r: Row; p: string } | null {
  const rows = from === 'keys' ? b.keys : (b.size.rows ?? [])
  const i = rows.findIndex((r) => r.label === label)
  return i < 0 ? null : { r: rows[i], p: `${b.id}:${from === 'keys' ? 'keys' : 'size.rows'}.${i}` }
}

export function ComparePage() {
  const [params, setParams] = useSearchParams()
  const known = (id: string | null) => comparable.some((e) => e.id === id)
  const a = known(params.get('a')) ? params.get('a')! : 'earth'
  const b = known(params.get('b')) ? params.get('b')! : a === 'jupiter' ? 'earth' : 'jupiter'
  const [bodies, setBodies] = useState<Record<string, Body>>({})
  usePageSources('solar-system', a === b ? a : `${a}+${b}`)
  useEffect(() => {
    let live = true
    for (const id of [a, b]) loadBody(id).then((x) => live && x && setBodies((old) => (old[id] ? old : { ...old, [id]: x })))
    return () => {
      live = false
    }
  }, [a, b])

  // Choosing the planet that is already on the other side swaps the two.
  const choose = (side: 'a' | 'b', id: string) => {
    const next = side === 'a' ? { a: id, b: id === b ? a : b } : { a: id === a ? b : a, b: id }
    setParams(next, { replace: true })
  }
  const two = [bodies[a], bodies[b]]
  return (
    <>
      <h1 className={styles.mainTitle}>Compare</h1>
      <div className={styles.pickers}>
        {(['a', 'b'] as const).map((side) => (
          <label key={side} className={styles.picker}>
            <span className={styles.disc} style={{ background: colourOf(side === 'a' ? a : b) }} aria-hidden />
            <select value={side === 'a' ? a : b} onChange={(e) => choose(side, e.target.value)} aria-label={side === 'a' ? 'First planet' : 'Second planet'}>
              {comparable.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.en}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <SizeCompare id={a} other={b} />
      <p className={page.muted}>{wider(a, b)}</p>
      {two[0] && two[1] ? (
        <dl className={styles.versus}>
          {ROWS.map((row) => {
            const cells = two.map((x) => find(x, row))
            return cells.some(Boolean) ? (
              <div key={row.label}>
                <dt>{row.label}</dt>
                {cells.map((c, i) => (
                  <dd key={i}>{c ? <Cell {...c} /> : '–'}</dd>
                ))}
              </div>
            ) : null
          })}
        </dl>
      ) : (
        <p className={page.muted}>Loading…</p>
      )}
    </>
  )
}

function Cell({ r, p }: { r: Row; p: string }): ReactNode {
  return (
    <>
      <Src p={`${p}.value`}>{r.value}</Src>
      {r.note && (
        <small className={styles.valueNote}>
          <Src p={`${p}.note`}>{r.note}</Src>
        </small>
      )}
    </>
  )
}

/** "Jupiter is 11.2 times as wide as Earth (calculated)." */
function wider(a: string, b: string) {
  const [big, small] = [entryOf(a)!, entryOf(b)!].sort((x, y) => y.diameterKm! - x.diameterKm!)
  const times = big.diameterKm! / small.diameterKm!
  return times < 1.1
    ? `${big.en} is only ${((times - 1) * 100).toFixed(0)}% wider than ${small.en} (calculated).`
    : `${big.en} is ${times.toFixed(1)} times as wide as ${small.en} (calculated).`
}
