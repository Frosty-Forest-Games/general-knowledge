// One page of the Solar System (a planet, the Moon, the Sun): a short first screen,
// then sections that open when tapped. A section with nothing to show is left out.
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { useViewer } from '../../../components/Viewer'
import { Src, usePageSources } from '../../../sources/Sources'
import { mediaUrl } from '../../countries/data'
import type { Media } from '../../countries/schema'
import { Credit, Facts, initials, Pictures, toViewer } from '../../countries/pages/parts'
import page from '../../countries/pages/CountryPage.module.css'
import { entryOf, hasPage, loadBody, solarIndex } from '../data'
import type { Block, Body, Mission, Row } from '../schema'
import { Cutaway, Eclipses, LandingMap, Phases, SizeCompare } from './diagrams'
import styles from '../Solar.module.css'

interface Section {
  id: string
  title: string
  render: (b: Body) => ReactNode
}

/** 2026-12-27 → 27 December 2026 */
const day = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

/** Which sections were open on each page, so that Back returns to the page as it was left. */
const remembered = new Map<string, Set<string>>()

export function BodyPage() {
  const { id = '' } = useParams()
  const [params] = useSearchParams()
  const [b, setB] = useState<Body | null | undefined>(undefined)
  usePageSources('solar-system', id)
  useEffect(() => {
    let live = true
    setB(undefined)
    loadBody(id).then((x) => live && setB(x))
    return () => {
      live = false
    }
  }, [id])

  if (b === undefined) return <p className={page.muted}>Loading…</p>
  if (!b) return <p className={page.muted}>{entryOf(id) ? `The page about ${entryOf(id)!.en} hasn’t been written yet.` : 'There is no such page.'}</p>
  return (
    <article>
      <Top b={b} />
      <Sections key={b.id} b={b} first={params.get('open')} card={params.get('card')} />
    </article>
  )
}

function Top({ b }: { b: Body }) {
  const view = useViewer()
  return (
    <header>
      <button
        type="button"
        className={styles.hero}
        onClick={() => view(toViewer([b.photo], b.names.en))}
        aria-label={`View the photo of ${b.names.en} full-screen`}
      >
        <img src={mediaUrl(b.photo)} alt="" />
      </button>
      <p className={styles.heroCaption}>
        <Src p="photo.title">{b.photo.title}</Src>
      </p>
      <Credit m={b.photo} />
      <h1 className={`${page.name} ${styles.name}`}>
        <Src p="names.en">{b.names.en}</Src>
        {b.symbol && (
          <span className={styles.symbol} aria-label="Symbol">
            {/* The text form of the sign, never the coloured emoji. */}
            {b.symbol + '\uFE0E'}
          </span>
        )}
      </h1>
      <p className={page.alt}>
        <Src p="names.ru">{b.names.ru}</Src>
      </p>
      <p className={page.hook}>
        <Src p="hook">{b.hook}</Src>
      </p>
      <dl className={`${page.quick} ${b.keys.length % 2 ? styles.odd : ''}`}>
        {b.keys.map((k, i) => (
          <div key={k.label}>
            <dt>{k.label}</dt>
            <dd>
              <Value r={k} p={`keys.${i}`} />
            </dd>
          </div>
        ))}
      </dl>
    </header>
  )
}

function Sections({ b, first, card }: { b: Body; first: string | null; card: string | null }) {
  const list = sectionsOf(b)
  const [open, setOpen] = useState(() => remembered.get(b.id) ?? new Set(first ? [first] : []))
  useEffect(() => void remembered.set(b.id, open), [b.id, open])
  // Opened from a moon's row in the list: go straight to that moon's card.
  useEffect(() => {
    if (!first) return
    setOpen((o) => new Set(o).add(first))
    requestAnimationFrame(() => ((card && document.getElementById(`c-${card}`)) || document.getElementById(`s-${first}`))?.scrollIntoView({ block: 'start' }))
  }, [first, card])
  const all = open.size >= list.length
  const toggle = (id: string) =>
    setOpen((o) => {
      const n = new Set(o)
      if (!n.delete(id)) n.add(id)
      return n
    })
  return (
    <div className={styles.sections}>
      <button type="button" className={styles.all} onClick={() => setOpen(all ? new Set() : new Set(list.map((s) => s.id)))}>
        {all ? 'Close all' : 'Open all'}
      </button>
      {list.map((s) => {
        const on = open.has(s.id)
        return (
          <section key={s.id} id={`s-${s.id}`} className={styles.section}>
            <h2>
              <button type="button" aria-expanded={on} onClick={() => toggle(s.id)}>
                {s.title}
                <span className={`${styles.arrow} ${on ? styles.arrowOn : ''}`} aria-hidden>
                  ›
                </span>
              </button>
            </h2>
            {on && <div className={`${styles.body} page-enter`}>{s.render(b)}</div>}
          </section>
        )
      })}
    </div>
  )
}

/** The page's sections in the order of the spec; the ones without content are dropped. */
function sectionsOf(b: Body): Section[] {
  const has = (x?: Block) => !!x && !!(x.rows?.length || x.text.length || x.media?.length)
  const s = (on: unknown, id: string, title: string, render: Section['render']) => (on ? [{ id, title, render }] : [])
  const block = (id: 'distance' | 'dayYear' | 'surface' | 'rings' | 'seeing' | 'name' | 'formed', title: string) =>
    s(has(b[id]), id, title, () => <Blocks b={b[id]!} p={id} />)
  const moon = b.kind === 'moon'
  const sun = b.kind === 'star'
  return [
    ...s(b.now, 'now', 'Now and next', () => (
      <>
        <p className={page.muted}>As of {day(b.now!.asOf)}</p>
        <Bullets list={b.now!.items} p="now.items" />
      </>
    )),
    ...s(has(b.size), 'size', 'Size', () => (
      <>
        {b.id !== 'earth' && <SizeCompare id={b.id} />}
        <Blocks b={b.size} p="size" />
      </>
    )),
    ...block('distance', 'Distance'),
    ...block('dayYear', moon ? 'Day and month' : sun ? 'How it turns' : 'Day and year'),
    ...s(b.how, 'how', 'How it works', () => <How how={b.how!} />),
    ...s(true, 'inside', 'Inside', () => (
      <>
        <Cutaway body={b} />
        <Texts list={b.inside.text} p="inside.text" />
      </>
    )),
    ...block('surface', moon ? 'Surface' : sun ? 'Surface and atmosphere' : 'Surface, air and weather'),
    ...s(b.seas, 'seas', 'The “seas”', () => <Seas seas={b.seas!} />),
    ...block('formed', 'How it formed'),
    ...s(b.moons, 'moons', 'Moons', () => <Moons moons={b.moons!} of={b.id} />),
    ...block('rings', 'Rings'),
    ...s(b.missions.list.length, 'missions', 'Missions', () => <Missions m={b.missions} />),
    ...s(b.people?.length, 'people', 'People on the Moon', () => <Walkers people={b.people!} />),
    ...s(b.landings, 'landings', 'Landing map', () => (
      <>
        <LandingMap sites={b.landings!.sites} seas={b.seas?.list ?? []} />
        <Texts list={b.landings!.text} p="landings.text" />
      </>
    )),
    ...s(b.discovered?.length, 'discovered', 'What we discovered there', () => <Bullets list={b.discovered!} p="discovered" />),
    ...block('seeing', 'Seeing it from Earth'),
    ...s(b.records.length, 'records', 'Records', () => <Bullets list={b.records} p="records" />),
    ...block('name', 'Name'),
    ...s(b.actually.length, 'actually', 'Actually…', () =>
      b.actually.map((a, i) => (
        <div key={i} className={styles.actually}>
          <p className={styles.belief}>
            <Src p={`actually.${i}.belief`}>{a.belief}</Src>
          </p>
          <p>
            <Src p={`actually.${i}.truth`}>{a.truth}</Src>
          </p>
        </div>
      )),
    ),
    ...s(b.open.length, 'open', 'Open questions', () => <Bullets list={b.open} p="open" />),
    ...s(b.photos.length, 'photos', 'Photos', () => <Gallery photos={b.photos} />),
  ]
}

function Value({ r, p }: { r: Row; p: string }) {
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

export function Texts({ list, p }: { list: string[]; p: string }) {
  return list.map((t, i) => (
    <p key={i} className={styles.text}>
      <Src p={`${p}.${i}`}>{t}</Src>
    </p>
  ))
}

function Bullets({ list, p }: { list: string[]; p: string }) {
  return (
    <ul className={styles.bullets}>
      {list.map((t, i) => (
        <li key={i}>
          <Src p={`${p}.${i}`}>{t}</Src>
        </li>
      ))}
    </ul>
  )
}

function Blocks({ b, p }: { b: Block; p: string }) {
  return (
    <>
      <Facts rows={(b.rows ?? []).map((r, i) => [r.label, <Value r={r} p={`${p}.rows.${i}`} />])} />
      <Texts list={b.text} p={`${p}.text`} />
      <Gallery photos={b.media ?? []} />
    </>
  )
}

/** Photos in full (a planet must not be cropped), swiped sideways, each with its caption. */
function Gallery({ photos }: { photos: Media[] }) {
  if (!photos.length) return null
  return (
    <div className={styles.space}>
      <Pictures media={photos} look="gallery" />
    </div>
  )
}

function How({ how }: { how: NonNullable<Body['how']> }) {
  return (
    <>
      <h3>Phases</h3>
      <Phases />
      <Blocks b={how.phases} p="how.phases" />
      <h3>Eclipses</h3>
      <Eclipses />
      <Blocks b={how.eclipses} p="how.eclipses" />
      <h3>Tides</h3>
      <Blocks b={how.tides} p="how.tides" />
      <h3>Always the same side</h3>
      <Blocks b={how.sameSide} p="how.sameSide" />
    </>
  )
}

export function Say({ say, p }: { say?: { word: string; simpleEn: string; simpleRu: string }; p: string }) {
  if (!say) return null
  return (
    <p className={page.native}>
      {say.word}:{' '}
      <span className={page.sounds}>
        <Src p={[`${p}.simpleEn`, `${p}.simpleRu`]}>
          {say.simpleEn} <span className={page.dot}>·</span> {say.simpleRu}
        </Src>
      </span>
    </p>
  )
}

function Seas({ seas }: { seas: NonNullable<Body['seas']> }) {
  return (
    <>
      <Texts list={seas.text} p="seas.text" />
      <Say say={seas.say} p="seas.say" />
      <ul className={styles.seaList}>
        {seas.list.map((s, i) => (
          <li key={s.latin}>
            <span>
              <b>
                <Src p={`seas.list.${i}.en`}>{s.en}</Src>
              </b>
              <small>
                <Src p={`seas.list.${i}.latin`}>{s.latin}</Src> · <Src p={`seas.list.${i}.ru`}>{s.ru}</Src>
              </small>
            </span>
            <span className={styles.km}>
              <Src p={`seas.list.${i}.diameterKm`}>{`${s.diameterKm.toLocaleString('en-GB')} km`}</Src>
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}

function Moons({ moons, of }: { moons: NonNullable<Body['moons']>; of: string }) {
  const view = useViewer()
  // A moon with a page of its own (ours).
  const pages = solarIndex.filter((e) => e.of === of && hasPage(e.id))
  return (
    <>
      <Texts list={moons.text} p="moons.text" />
      {pages.map((e) => (
        <Link key={e.id} to={`/solar-system/${e.id}`} className={styles.compareLink}>
          The page about {e.en.replace(/^The/, 'the')} <span aria-hidden>›</span>
        </Link>
      ))}
      {moons.cards.map((m, i) => {
        const p = `moons.cards.${i}`
        return (
          <div key={m.id} id={`c-${m.id}`} className={styles.moonCard}>
            {m.photo && (
              <button type="button" onClick={() => view(toViewer([m.photo!], m.name.en))} aria-label={`View the photo of ${m.name.en} full-screen`}>
                <img src={mediaUrl(m.photo)} alt="" loading="lazy" />
              </button>
            )}
            <div>
              <h3>
                <Src p={`${p}.name.en`}>{m.name.en}</Src>{' '}
                <span className={page.fact}>
                  <Src p={`${p}.name.ru`}>{m.name.ru}</Src>
                </span>
              </h3>
              <p>
                <Src p={`${p}.fact`}>{m.fact}</Src>
              </p>
              <Facts
                rows={[
                  ['Discovered', <Src p={`${p}.discovered`}>{m.discovered}</Src>],
                  ['Diameter', <Src p={`${p}.diameter`}>{m.diameter}</Src>],
                  ['Distance', <Src p={`${p}.distance`}>{m.distance}</Src>],
                  ['Once round', <Src p={`${p}.orbit`}>{m.orbit}</Src>],
                ]}
              />
              {m.photo?.title && (
                <p className={page.credit}>
                  <Src p={`${p}.photo.title`}>{m.photo.title}</Src>
                </p>
              )}
              <Credit m={m.photo} />
            </div>
          </div>
        )
      })}
      {moons.others && (
        <details className={styles.others}>
          <summary>
            All other known moons: {moons.others.list.length} (as of {day(moons.others.asOf)})
          </summary>
          <p className={page.muted}>Diameter (calculated from NASA’s radii; left out where NASA gives none) and year of discovery.</p>
          <ul>
            {moons.others.list.map((m, i) => (
              <li key={m.name}>
                <Src p={`moons.others.list.${i}.name`}>{m.name}</Src>
                <span className={styles.km}>
                  {m.km !== null && (
                    <>
                      <Src p={`moons.others.list.${i}.km`}>{`${m.km.toLocaleString('en-GB')} km`}</Src>
                      {m.year !== null && ' · '}
                    </>
                  )}
                  {m.year !== null && <Src p={`moons.others.list.${i}.year`}>{String(m.year)}</Src>}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  )
}

/** The timeline: the main missions first (each opens for more), the whole list on request. */
function Missions({ m }: { m: Body['missions'] }) {
  const main = m.list.filter((x) => x.more).length
  const [all, setAll] = useState(false)
  return (
    <>
      <Texts list={m.text} p="missions.text" />
      {main > 0 && main < m.list.length && (
        <div className={styles.views} role="radiogroup" aria-label="Which missions">
          {[false, true].map((v) => (
            <button key={String(v)} role="radio" aria-checked={all === v} className={all === v ? styles.viewOn : ''} onClick={() => setAll(v)}>
              {v ? `All ${m.list.length}` : `The main ${main}`}
            </button>
          ))}
        </div>
      )}
      <ol className={`${page.timeline} ${styles.missions}`}>
        {m.list.map((x, i) => (all || !main || x.more ? <MissionItem key={`${x.date}${x.name}`} x={x} p={`missions.list.${i}`} /> : null))}
      </ol>
    </>
  )
}

function MissionItem({ x, p }: { x: Mission; p: string }) {
  const [open, setOpen] = useState(false)
  return (
    <li className={x.more ? undefined : styles.minor}>
      <span className={page.when}>
        <Src p={`${p}.date`}>{x.date}</Src>
      </span>
      <h3>
        {x.more ? (
          <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
            {x.name}
            <span className={`${styles.arrow} ${open ? styles.arrowOn : ''}`} aria-hidden>
              ›
            </span>
          </button>
        ) : (
          <Src p={`${p}.name`}>{x.name}</Src>
        )}
      </h3>
      <p className={page.muted}>
        <Src p={`${p}.who`}>{x.who}</Src>
      </p>
      <Say say={x.say} p={`${p}.say`} />
      {x.crew && (
        <p className={page.muted}>
          Crew: <Src p={`${p}.crew`}>{x.crew}</Src>
        </p>
      )}
      <p>
        <Src p={`${p}.result`}>{x.result}</Src>
      </p>
      {open && x.more && (
        <div className={`${styles.more} page-enter`}>
          <Texts list={x.more.text} p={`${p}.more.text`} />
          <Gallery photos={x.more.media} />
        </div>
      )}
    </li>
  )
}

function Walkers({ people }: { people: NonNullable<Body['people']> }) {
  const view = useViewer()
  return (
    <ul className={styles.people}>
      {people.map((w, i) => {
        const p = `people.${i}`
        return (
          <li key={w.name}>
            {w.portrait ? (
              <button type="button" onClick={() => view(toViewer([w.portrait!], w.name))} aria-label={`View the portrait of ${w.name}`}>
                <img src={mediaUrl(w.portrait)} alt="" loading="lazy" />
              </button>
            ) : (
              <span className={styles.noPortrait}>{initials(w.name)}</span>
            )}
            <div>
              <h3>
                <Src p={`${p}.name`}>{w.name}</Src>{' '}
                <span className={page.years}>
                  <Src p={`${p}.life`}>{w.life}</Src>
                </span>
              </h3>
              <p className={page.muted}>
                <Src p={`${p}.mission`}>{w.mission}</Src> · <Src p={`${p}.dates`}>{w.dates}</Src>
              </p>
              {w.fact && (
                <p>
                  <Src p={`${p}.fact`}>{w.fact}</Src>
                </p>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
