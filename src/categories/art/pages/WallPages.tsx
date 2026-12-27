// Walls of paintings: a genre, or a country and century.
import { Link, useParams } from 'react-router'
import { countryIndex } from '../../countries/data'
import page from '../../countries/pages/CountryPage.module.css'
import { art } from '../data'
import { Section, Wall } from '../parts'
import { GENRES, type GenreId } from '../schema'
import styles from '../Art.module.css'

export function GenrePage() {
  const { id = '' } = useParams()
  const list = art.paintings.filter((p) => p.genres.includes(id as GenreId))
  return (
    <>
      <h1 className={styles.title}>{GENRES[id as GenreId] ?? 'Unknown genre'}</h1>
      <Wall list={list} />
    </>
  )
}

export function PlacePage() {
  const { iso3 = '', century } = useParams()
  const country = countryIndex.find((c) => c.iso3 === iso3)
  const all = art.paintings.filter((p) => p.countries.includes(iso3))
  const centuries = [...new Set(all.map((p) => Math.floor(p.from / 100) * 100))].sort().filter((c) => !century || c === Number(century))
  return (
    <>
      <h1 className={styles.title}>
        {country?.en ?? iso3}
        {century && `, ${century}s`}
      </h1>
      {country?.hasData && (
        <p className={styles.toCountry}>
          <Link to={`/countries/country/${iso3}`} className={page.link}>
            Country page: {country.en} ›
          </Link>
        </p>
      )}
      {centuries.map((c) => {
        const list = all.filter((p) => Math.floor(p.from / 100) * 100 === c)
        return century ? (
          <Wall key={c} list={list} />
        ) : (
          <Section key={c} title={`${c}s`}>
            <Wall list={list} />
          </Section>
        )
      })}
      {!all.length && <p className={page.muted}>No paintings from here yet.</p>}
    </>
  )
}
