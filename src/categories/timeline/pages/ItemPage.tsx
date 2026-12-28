// The short article about an event, a discovery, an invention, a creation, or something that lasted several years.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useViewer } from '../../../components/Viewer'
import { Src, usePageSources } from '../../../sources/Sources'
import { mediaUrl } from '../../countries/data'
import { CountryLinks, Credit, NativeLine, toViewer } from '../../countries/pages/parts'
import page from '../../countries/pages/CountryPage.module.css'
import { ageIn, clampYear, dateText, isAlive, itemOf, loadItem, pageOf, personOf, spanText } from '../data'
import type { IndexItem, IndexPerson, Item, Ongoing } from '../schema'
import { currentYear } from '../state'
import { PersonRow } from './parts'
import styles from '../Timeline.module.css'

export function ItemPage() {
  const { id = '' } = useParams()
  const entry = itemOf(id)
  const [item, setItem] = useState<Item | Ongoing | null | undefined>(undefined)
  usePageSources('timeline', entry && pageOf(entry))
  useEffect(() => {
    let live = true
    setItem(undefined)
    if (entry) loadItem(entry).then((x) => live && setItem(x))
    return () => {
      live = false
    }
  }, [entry])
  if (!entry || item === null) return <p className={page.muted}>There is no such page.</p>
  if (!item) return <p className={page.muted}>Loading…</p>
  return <Article entry={entry} i={item} />
}

function Article({ entry, i }: { entry: IndexItem; i: Item | Ongoing }) {
  const view = useViewer()
  const p = `items.${entry.id}`
  const work = 'kind' in i ? i : null
  const people = (i.people ?? []).flatMap((id) => personOf(id) ?? [])
  // One maker, whose name is also in the list of names: said right under the name, not written twice.
  const maker = work?.by ? (i.names ?? []).findIndex((x) => x.label === work.by) : -1
  // Something that lasted: the year the reader came from, if it lies inside.
  const year = entry.year ?? clampYear(Math.min(i.span!.to, Math.max(i.span!.from, currentYear())))
  return (
    <article>
      {i.picture && (
        <figure className={styles.hero}>
          <button type="button" onClick={() => view(toViewer([i.picture!], i.title))} aria-label={`View the picture full-screen: ${i.picture.title}`}>
            <img src={mediaUrl(i.picture)} width={i.picture.width} height={i.picture.height} alt={i.picture.title ?? ''} />
          </button>
          <figcaption>
            <Src p={`${p}.picture.title`}>{i.picture.title}</Src>
          </figcaption>
          <Credit m={i.picture} />
        </figure>
      )}
      <p className={styles.eyebrow}>
        {i.form} ·{' '}
        {work ? <Src p={`${p}.date`}>{dateText(work.date, work.approx)}</Src> : <Src p={[`${p}.span.from`, `${p}.span.to`]}>{spanText(i.span!)}</Src>}
      </p>
      <h1 className={styles.title}>
        <Src p={`${p}.title`}>{i.title}</Src>
      </h1>
      {i.original && <NativeLine n={i.original} en={i.title} p={`${p}.original`} />}
      {work?.by && (
        <p className={styles.by}>
          <Src p={`${p}.by`}>{work.by}</Src>
        </p>
      )}
      {maker >= 0 && <NativeLine n={i.names![maker].native} en={i.names![maker].label} p={`${p}.names.${maker}.native`} />}
      {i.names && i.names.length > (maker >= 0 ? 1 : 0) && (
        <ul className={styles.names} aria-label="How the names are said">
          {i.names.map(
            (x, n) =>
              n !== maker && (
                <li key={x.label}>
                  <b>{x.label}</b>
                  <NativeLine n={x.native} en={x.label} p={`${p}.names.${n}.native`} />
                </li>
              ),
          )}
        </ul>
      )}
      <p className={page.hook}>
        <Src p={`${p}.line`}>{i.line}</Src>
      </p>
      <h2 className={styles.part}>{work?.kind === 'event' ? 'What happened' : 'What it is'}</h2>
      <Texts list={i.what} p={`${p}.what`} />
      <h2 className={styles.part}>Why it mattered</h2>
      <Texts list={i.why} p={`${p}.why`} />
      {work && i.span && (
        <p className={page.muted}>
          <Src p={`${p}.span.what`}>{i.span.what}</Src>: <Src p={[`${p}.span.from`, `${p}.span.to`]}>{spanText(i.span)}</Src>
        </p>
      )}

      {people.length > 0 && (
        <>
          <h2 className={styles.part}>People</h2>
          <ul>
            {people.map((x) => (
              <PersonRow key={x.id} p={x} say>
                {ageThen(x, year)}
              </PersonRow>
            ))}
          </ul>
        </>
      )}
      <h2 className={styles.part}>More</h2>
      <p className={styles.links}>
        <span>
          {i.country.length > 1 ? 'Countries today: ' : 'Country today: '}
          <CountryLinks codes={i.country} />
        </span>
        <Link className={page.link} to={`/timeline/year/${year}`}>
          Everything in {year} ›
        </Link>
      </p>
    </article>
  )
}

const ageThen = (p: IndexPerson, year: number) => (isAlive(p, year) ? `aged ${ageIn(p, year)} in ${year}` : undefined)

export function Texts({ list, p }: { list: string[]; p: string }) {
  return list.map((t, n) => (
    <p key={n} className={styles.text}>
      <Src p={`${p}.${n}`}>{t}</Src>
    </p>
  ))
}
