// A person: a short introduction, what happened in their lifetime, their own part in the Timeline, and who lived then.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useViewer } from '../../../components/Viewer'
import { Src, usePageSources } from '../../../sources/Sources'
import { mediaUrl } from '../../countries/data'
import { CountryLinks, Credit, NativeLine, toViewer } from '../../countries/pages/parts'
import page from '../../countries/pages/CountryPage.module.css'
import { ageIn, contemporaries, COVERED, dateText, FIRST, items, LAST, loadPerson, personOf } from '../data'
import { REGIONS, type IndexItem, type IndexPerson, type Person } from '../schema'
import { Texts } from './ItemPage'
import { PersonRow, PinButton } from './parts'
import styles from '../Timeline.module.css'

export function PersonPage() {
  const { id = '' } = useParams()
  const entry = personOf(id)
  const [p, setP] = useState<Person | null | undefined>(undefined)
  usePageSources('timeline', entry?.id)
  useEffect(() => {
    let live = true
    setP(undefined)
    loadPerson(id).then((x) => live && setP(x))
    return () => {
      live = false
    }
  }, [id])
  if (!entry || p === null) return <p className={page.muted}>There is no such page.</p>
  if (!p) return <p className={page.muted}>Loading…</p>
  return <Life e={entry} p={p} />
}

function Life({ e, p }: { e: IndexPerson; p: Person }) {
  const view = useViewer()
  const own = items.filter((i) => i.people?.includes(e.id))
  const inLife = (i: IndexItem) => i.year !== null && i.year >= e.born && (e.died === null || i.year <= e.died)
  // Events felt around the world, and the most important ones of their own country.
  const through = items.filter((i) => i.kind === 'event' && inLife(i) && !own.includes(i) && (i.major || (i.highlight && i.country.some((c) => e.country.includes(c)))))
  const others = contemporaries(e)
  return (
    <article>
      <header className={styles.personTop}>
        {p.portrait && (
          <button type="button" onClick={() => view(toViewer([p.portrait!], p.name))} aria-label={`View the portrait of ${p.name} full-screen`}>
            <img src={mediaUrl(p.portrait)} alt="" />
          </button>
        )}
        <div>
          <h1 className={styles.title}>
            <Src p="name">{p.name}</Src>
          </h1>
          <NativeLine n={p.native} en={p.name} p="native" />
          <p className={page.alt}>
            <Src p="ru">{p.ru}</Src>
          </p>
          <p className={styles.known}>
            <Src p="known">{p.known}</Src>
          </p>
          <p className={styles.sub}>
            <span className={styles.date}>
              <Src p="born">{dateText(p.born, p.bornApprox)}</Src> –
            </span>{' '}
            <span className={styles.date}>{p.died && <Src p="died">{dateText(p.died)}</Src>}</span>
          </p>
          <p className={styles.sub}>
            {p.region !== 'russia' && `${REGIONS[p.region]} · `}
            <CountryLinks codes={p.country} />
          </p>
        </div>
        <PinButton p={e} />
      </header>
      {p.portrait?.title && (
        <p className={styles.caption}>
          <Src p="portrait.title">{p.portrait.title}</Src>
        </p>
      )}
      <Credit m={p.portrait} />
      <div className={styles.intro}>
        <Texts list={p.intro} p="intro" />
      </div>

      {own.length > 0 && (
        <section>
          <h2 className={styles.part}>In the Timeline</h2>
          <Moments list={own} e={e} />
        </section>
      )}
      {through.length > 0 && (
        <section>
          <h2 className={styles.part}>Lived through</h2>
          <Moments list={through} e={e} />
        </section>
      )}
      {(e.born < FIRST || (e.died ?? 9999) > LAST) && <p className={styles.hint}>The Timeline is filled in for {COVERED} so far. Events from the rest of this life will follow.</p>}
      {others.length > 0 && (
        <section>
          <h2 className={styles.part}>Contemporaries</h2>
          <ul>
            {others.map((o) => (
              <PersonRow key={o.id} p={o}>
                both alive {Math.max(o.born, e.born)}–{o.died === null || e.died === null ? (o.died ?? e.died ?? '') : Math.min(o.died, e.died)}
              </PersonRow>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}

/** Things of a lifetime: the year, what it was, and the age reached in that year. */
function Moments({ list, e }: { list: IndexItem[]; e: IndexPerson }) {
  return (
    <ol className={styles.moments}>
      {list.map((i) => {
        const year = i.year ?? i.span!.from
        const alive = year >= e.born && (e.died === null || year <= e.died)
        return (
          <li key={i.id}>
            <span className={styles.when}>{i.year ?? `${i.span!.from}–${i.span!.to}`}</span>
            <span className={styles.what}>{i.title}</span>
            <span className={styles.then}>
              {alive && i.year !== null && (
                <Src p="born" calc={`${year} − ${e.born}, the age reached in that year`}>
                  {`aged ${ageIn(e, year)}`}
                </Src>
              )}
            </span>
            <Link to={`/timeline/item/${i.id}`} className={styles.cover} aria-label={i.title} />
          </li>
        )
      })}
    </ol>
  )
}
