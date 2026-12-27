import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Src, usePageSources } from '../../../sources/Sources'
import page from '../../countries/pages/CountryPage.module.css'
import { artistOf, loadArtist, paintingOf, paintingsBy } from '../data'
import { GroupLinks, Section, Signs, Small, Texts, Wall } from '../parts'
import { TIES, type Artist } from '../schema'
import styles from '../Art.module.css'

export function useArtist(id: string | undefined) {
  const [a, setA] = useState<Artist | null | undefined>()
  useEffect(() => {
    let live = true
    if (id) loadArtist(id).then((x) => live && setA(x))
    else setA(null)
    return () => void (live = false)
  }, [id])
  return a
}

export function ArtistPage() {
  const { id = '' } = useParams()
  const a = useArtist(id)
  usePageSources('art', id)
  if (a === undefined) return <p className={page.muted}>Loading…</p>
  if (!a) return <p className={page.muted}>There is no such page.</p>
  const face = paintingOf(a.face)
  return (
    <article>
      <header className={styles.who}>
        {face && (
          <Link to={`/art/painting/${face.id}`} className={styles.face} aria-label={face.title}>
            <Small p={face} />
          </Link>
        )}
        <div>
          <h1 className={`${page.name} ${styles.name}`}>
            <Src p="name">{a.name}</Src>
          </h1>
          <p className={page.alt}>
            <Src p="ru">{a.ru}</Src>
          </p>
          {a.say && (
            <p className={page.sounds}>
              <Src p={['say.simpleEn', 'say.simpleRu']}>
                {a.say.simpleEn} <span className={page.dot}>·</span> {a.say.simpleRu}
              </Src>
            </p>
          )}
          <p className={styles.sub}>
            <Src p="years">{a.years}</Src>
          </p>
        </div>
      </header>
      <p className={page.hook}>
        <Src p="hook">{a.hook}</Src>
      </p>
      <GroupLinks list={a.schools} />
      <div className={styles.lead}>
        <Texts list={a.about} p="about" />
      </div>

      {a.places.length > 0 && (
        <Section title="Where they worked">
          <ul className={styles.facts}>
            {a.places.map((x, i) => (
              <li key={i}>
                <span>
                  <Src p={`places.${i}.name`}>{x.name}</Src>
                </span>
                {x.when && (
                  <span>
                    <Src p={`places.${i}.when`}>{x.when}</Src>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}
      {a.people.length > 0 && (
        <Section title="Teachers, pupils, friends, rivals">
          <ul className={styles.people}>
            {a.people.map((x, i) => (
              <li key={i}>
                <span className={styles.tie}>{TIES[x.tie]}</span>
                {x.id && artistOf(x.id) ? (
                  <Link to={`/art/artist/${x.id}`} className={page.link}>
                    {x.name}
                  </Link>
                ) : (
                  <b>
                    <Src p={`people.${i}.name`}>{x.name}</Src>
                  </b>
                )}
                {x.note && (
                  <p>
                    <Src p={`people.${i}.note`}>{x.note}</Src>
                  </p>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Section title="How to recognise the hand">
        <Signs signs={a.signs} p="signs" />
      </Section>
      <Section title="Key works">
        <Wall list={paintingsBy(a.id)} by={false} />
      </Section>
    </article>
  )
}
