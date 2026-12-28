// Comparing: any two paintings, one subject by several hands, and artists who are easily confused.
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useParams, useSearchParams } from 'react-router'
import { Src, usePageSources } from '../../../sources/Sources'
import page from '../../countries/pages/CountryPage.module.css'
import { art, artistOf, loadCompare, makerOf, paintingOf } from '../data'
import { Section, Small, Texts } from '../parts'
import type { Compare, PaintingEntry } from '../schema'
import { ZoomPicture, type Mark } from '../ZoomPicture'
import styles from '../Art.module.css'
import own from './Compare.module.css'

function useCompare() {
  const [c, setC] = useState<Compare | null>(null)
  usePageSources('art', 'compare')
  useEffect(() => void loadCompare().then(setC), [])
  return c
}
const pairName = (x: { a: string; b: string }) => `${artistOf(x.a)?.name ?? ''} and ${artistOf(x.b)?.name ?? ''}`
/** Only the entries whose paintings are all in the app. */
const has = (...ids: string[]) => ids.every((id) => paintingOf(id))

export function ComparePage() {
  const c = useCompare()
  return (
    <>
      <h1 className={styles.title}>Compare</h1>
      <Link to="/art/compare/two" className={own.start}>
        <b>Any two paintings</b>
        <small>Side by side, each with its own zoom</small>
      </Link>
      <Section title="Easily confused">
        <ul className={own.pairs}>
          {c?.confused
            .filter((x) => has(...x.rounds.flatMap((r) => [r.a, r.b])))
            .map((x) => (
              <li key={x.id}>
                <Link to={`/art/compare/confused/${x.id}`}>
                  <span className={own.two}>
                    <Small p={paintingOf(x.rounds[0].a)!} />
                    <Small p={paintingOf(x.rounds[0].b)!} />
                  </span>
                  {pairName(x)}
                </Link>
              </li>
            ))}
        </ul>
      </Section>
      <Section title="Same subject, different hands">
        <ul className={own.pairs}>
          {c?.sets
            .filter((s) => has(...s.paintings.map((p) => p.id)))
            .map((s) => (
              <li key={s.id}>
                <Link to={`/art/compare/subject/${s.id}`}>
                  <span className={own.two}>
                    {s.paintings.slice(0, 3).map((p) => (
                      <Small key={p.id} p={paintingOf(p.id)!} />
                    ))}
                  </span>
                  {s.label}
                  <small>{s.paintings.length} paintings</small>
                </Link>
              </li>
            ))}
        </ul>
      </Section>
    </>
  )
}

/** One subject by several artists: the paintings one under another, any two of them side by side on request. */
export function SubjectPage() {
  const { id } = useParams()
  const c = useCompare()
  const at = c?.sets.findIndex((x) => x.id === id) ?? -1
  if (!c) return <p className={page.muted}>Loading…</p>
  const s = c.sets[at]
  if (!s) return <p className={page.muted}>There is no such page.</p>
  const list = s.paintings.map((x, i) => ({ ...x, i, p: paintingOf(x.id)! })).filter((x) => x.p)
  return (
    <>
      <h1 className={styles.title}>{s.label}</h1>
      <p className={styles.text}>
        <Src p={`sets.${at}.about`}>{s.about}</Src>
      </p>
      {list.map(({ p, note, i }, n) => (
        <figure key={p.id} className={own.subject}>
          <Link to={`/art/painting/${p.id}`}>
            <Small p={p} />
          </Link>
          <figcaption>
            <Link to={`/art/artist/${p.artist}`} className={page.link}>
              {makerOf(p)}
            </Link>
            , {p.title}, {p.date}
            <p>
              <Src p={`sets.${at}.paintings.${i}.note`}>{note}</Src>
            </p>
            {n > 0 && (
              <Link to={`/art/compare/two?a=${list[n - 1].p.id}&b=${p.id}`} className={own.with}>
                Side by side with {makerOf(list[n - 1].p)}
              </Link>
            )}
          </figcaption>
        </figure>
      ))}
    </>
  )
}

export function ConfusedPage() {
  const { id } = useParams()
  const c = useCompare()
  if (!c) return <p className={page.muted}>Loading…</p>
  const at = c.confused.findIndex((x) => x.id === id)
  const x = c.confused[at]
  if (!x) return <p className={page.muted}>There is no such page.</p>
  return (
    <>
      <h1 className={styles.title}>{pairName(x)}</h1>
      <Texts list={x.intro} p={`confused.${at}.intro`} />
      {x.rounds.map((r, i) => (
        <Round key={i} r={r} path={`confused.${at}.rounds.${i}`} />
      ))}
      <Section title="Their pages">
        <p>
          {[x.a, x.b].map((a, i) => (
            <span key={a}>
              {i > 0 && ' · '}
              <Link to={`/art/artist/${a}`} className={page.link}>
                {artistOf(a)?.name}
              </Link>
            </span>
          ))}
        </p>
      </Section>
    </>
  )
}

/** Two paintings and what sets them apart: a tap on a number shows the difference on both. */
function Round({ r, path }: { r: Compare['confused'][number]['rounds'][number]; path: string }) {
  const [on, setOn] = useState(0)
  const [a, b] = [paintingOf(r.a), paintingOf(r.b)]
  if (!a || !b) return null
  const point = r.points[on]
  const marks = (side: 'a' | 'b'): Mark[] => r.points.map((x) => ({ x: x[side].x, y: x[side].y, label: x.label }))
  return (
    <section className={own.round}>
      <div className={own.panes}>
        {([a, b] as const).map((p, i) => (
          <figure key={p.id}>
            <div className={own.pane}>
              <ZoomPicture p={p} marks={marks(i ? 'b' : 'a')} active={on} onMark={setOn} />
            </div>
            <figcaption>
              <b>{makerOf(p)}</b>
              <Link to={`/art/painting/${p.id}`}>
                {p.title}, {p.date}
              </Link>
            </figcaption>
          </figure>
        ))}
      </div>
      <div className={own.points} role="tablist" aria-label="Differences">
        {r.points.map((x, i) => (
          <button key={i} type="button" role="tab" aria-selected={on === i} className={on === i ? own.pointOn : ''} onClick={() => setOn(i)}>
            {i + 1}. {x.label}
          </button>
        ))}
      </div>
      <dl key={on} className={`${own.difference} page-enter`}>
        {(['a', 'b'] as const).map((s) => (
          <div key={s}>
            <dt>{artistOf((s === 'a' ? a : b).artist)?.name}</dt>
            <dd>
              <Src p={`${path}.points.${on}.${s}.text`}>{point[s].text}</Src>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** Any two paintings: one above the other on an upright phone, side by side on a wide screen. */
export function TwoPage() {
  const [params, setParams] = useSearchParams()
  const [picking, setPicking] = useState<'a' | 'b' | null>(null)
  const set = (side: 'a' | 'b', id: string) => {
    const n = new URLSearchParams(params)
    n.set(side, id)
    setParams(n, { replace: true })
    setPicking(null)
  }
  return (
    <div className={own.full}>
      {(['a', 'b'] as const).map((side) => {
        const p = paintingOf(params.get(side) ?? '')
        return (
          <section key={side} className={own.half}>
            {p ? (
              <>
                <div className={own.fill}>
                  <ZoomPicture p={p} />
                </div>
                <div className={own.bar}>
                  <Link to={`/art/painting/${p.id}`}>
                    <b>{makerOf(p)}</b> {p.title}
                  </Link>
                  <button type="button" onClick={() => setPicking(side)}>
                    Change
                  </button>
                </div>
              </>
            ) : (
              <button type="button" className={own.choose} onClick={() => setPicking(side)}>
                Choose a painting
              </button>
            )}
          </section>
        )
      })}
      {picking && <Picker pick={(id) => set(picking, id)} close={() => setPicking(null)} />}
    </div>
  )
}

function Picker({ pick, close }: { pick: (id: string) => void; close: () => void }) {
  const [q, setQ] = useState('')
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close()
    const html = document.documentElement
    const before = html.style.overflow
    html.style.overflow = 'hidden'
    window.addEventListener('keydown', key)
    return () => {
      html.style.overflow = before
      window.removeEventListener('keydown', key)
    }
  }, [close])
  const found = useMemo(() => {
    const flat = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    const words = flat(q).split(/\s+/).filter(Boolean)
    const text = (p: PaintingEntry) => flat(`${p.title} ${makerOf(p)} ${artistOf(p.artist)?.name} ${artistOf(p.artist)?.ru} ${p.subjects.join(' ')} ${p.genres.join(' ')}`)
    return art.artists
      .map((a) => ({ a, list: art.paintings.filter((p) => p.artist === a.id && words.every((w) => text(p).includes(w))) }))
      .filter((x) => x.list.length)
  }, [q])
  return createPortal(
    <div className={own.picker} role="dialog" aria-modal="true" aria-label="Choose a painting">
      <header>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Painter, title or subject" aria-label="Search the paintings" />
        <button type="button" onClick={close}>
          Cancel
        </button>
      </header>
      <div className={own.found}>
        {found.map(({ a, list }) => (
          <section key={a.id}>
            <h2>{a.name}</h2>
            <div>
              {list.map((p) => (
                <button key={p.id} type="button" onClick={() => pick(p.id)} aria-label={p.title}>
                  <Small p={p} />
                </button>
              ))}
            </div>
          </section>
        ))}
        {!found.length && <p className={page.muted}>Nothing found.</p>}
      </div>
    </div>,
    document.body,
  )
}
