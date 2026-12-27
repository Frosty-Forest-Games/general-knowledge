// The page of a movement, or of a school inside it.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Src, usePageSources } from '../../../sources/Sources'
import page from '../../countries/pages/CountryPage.module.css'
import { artistOf, groupOf, loadGroup, paintingsIn, schoolsOf } from '../data'
import { ArtistRow, KeepOffline, Section, Signs, Texts, Wall } from '../parts'
import type { Group } from '../schema'
import styles from '../Art.module.css'

export function GroupPage() {
  const { id = '' } = useParams()
  const [g, setG] = useState<Group | null | undefined>()
  usePageSources('art', id)
  useEffect(() => {
    let live = true
    loadGroup(id).then((x) => live && setG(x))
    return () => void (live = false)
  }, [id])
  if (g === undefined) return <p className={page.muted}>Loading…</p>
  if (!g) return <p className={page.muted}>There is no such page.</p>

  const schools = schoolsOf(g.id)
  const list = paintingsIn(g.id)
  const parent = g.parent ? groupOf(g.parent) : null
  return (
    <article>
      {parent && (
        <Link to={`/art/group/${parent.id}`} className={styles.over}>
          {parent.name}
        </Link>
      )}
      <h1 className={`${page.name} ${styles.name}`}>
        <Src p="name">{g.name}</Src>
      </h1>
      {g.ru && (
        <p className={page.alt}>
          <Src p="ru">{g.ru}</Src>
        </p>
      )}
      <p className={styles.sub}>
        <Src p="years">{g.years}</Src> · <Src p="place">{g.place}</Src>
      </p>
      <p className={page.hook}>
        <Src p="hook">{g.hook}</Src>
      </p>
      <div className={styles.lead}>
        <Texts list={g.about} p="about" />
      </div>
      {g.kind === 'movement' && <KeepOffline movement={g.id} />}

      {schools.length > 0 && (
        <Section title="Schools">
          <ul className={styles.list}>
            {schools.map((s) => (
              <li key={s.id}>
                <Link to={`/art/group/${s.id}`} className={styles.row}>
                  <span className={styles.rowText}>
                    <b>{s.name}</b> <span className={styles.years}>{s.years}</span>
                    <small>{s.hook}</small>
                  </span>
                  <span className={styles.chevron} aria-hidden>
                    ›
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Section title="How to recognise it">
        <Signs signs={g.signs} p="signs" />
      </Section>
      {g.extra?.map((x, i) => (
        <Section key={x.label} title={x.label}>
          <Texts list={x.text} p={`extra.${i}.text`} />
        </Section>
      ))}
      {(g.before.length > 0 || g.after.length > 0) && (
        <Section title="Before and after">
          {g.before.length > 0 && <h3>What it grew out of</h3>}
          <Texts list={g.before} p="before" />
          {g.after.length > 0 && <h3>What followed</h3>}
          <Texts list={g.after} p="after" />
        </Section>
      )}
      {g.artists.some((a) => artistOf(a.id)) && (
        <Section title="Main artists">
          <ul className={styles.list}>
            {g.artists.map((a, i) => (
              <ArtistRow key={a.id} id={a.id} note={<Src p={`artists.${i}.note`}>{a.note}</Src>} />
            ))}
          </ul>
        </Section>
      )}
      {list.length > 0 && (
        <Section title={list.every((p) => p.print) ? `Prints (${list.length})` : `Paintings (${list.length})`}>
          <Wall list={list} />
        </Section>
      )}
    </article>
  )
}
