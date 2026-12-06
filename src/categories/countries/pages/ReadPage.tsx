// Read: start screen. Two big buttons (country list, random country) and a search box.
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useSetting, useStoredList } from '../../../app/settings'
import { countryIndex } from '../data'
import { byName, randomCountry, regionsWithPages, searchCountries } from '../lists'
import type { Region } from '../schema'
import { CountryRow } from './CountryRow'
import styles from './Read.module.css'

export function ReadPage() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [randomFrom, setRandomFrom] = useSetting<Region | 'World'>('randomFrom', 'World')
  const [favourites] = useStoredList('favourites')
  const results = useMemo(() => searchCountries(query), [query])
  const regions = regionsWithPages()
  const from = randomFrom === 'World' || regions.includes(randomFrom) ? randomFrom : 'World'
  const ready = countryIndex.filter((e) => e.hasData).length
  const favEntries = byName.filter((e) => favourites.includes(e.iso3))

  const random = () => {
    const e = randomCountry(from)
    if (e) navigate(`/countries/country/${e.iso3}?from=random`)
  }

  return (
    <>
      <h1 className={styles.title}>Read</h1>

      <div className={styles.bigButtons}>
        <Link to="list" className={styles.big}>
          <span className={styles.bigIcon} aria-hidden>
            📋
          </span>
          Country list
          <small>{countryIndex.length} countries</small>
        </Link>
        <button type="button" className={styles.big} onClick={random}>
          <span className={styles.bigIcon} aria-hidden>
            🎲
          </span>
          Random country
          <small>{from === 'World' ? 'from the whole world' : `from ${from}`}</small>
        </button>
      </div>

      {regions.length > 1 && (
        <label className={styles.randomFrom}>
          Random from
          <select value={from} onChange={(e) => setRandomFrom(e.target.value as Region | 'World')}>
            <option value="World">the whole world</option>
            {regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
      )}

      <form
        className={styles.search}
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          if (results[0]) navigate(`/countries/country/${results[0].iso3}`)
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden>
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="M15.5 15.5 20 20" />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find a country – English, русский, native"
          aria-label="Find a country by its English, Russian or native name"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
        />
        {query && (
          <button type="button" className={styles.clear} onClick={() => setQuery('')} aria-label="Clear search">
            ×
          </button>
        )}
      </form>

      {query ? (
        results.length ? (
          <div className={styles.list}>
            {results.slice(0, 40).map((e) => (
              <CountryRow key={e.iso3} e={e} />
            ))}
          </div>
        ) : (
          <p className={styles.empty}>No country matches “{query}”.</p>
        )
      ) : (
        <>
          {favEntries.length > 0 && (
            <>
              <h2 className={styles.groupTitle}>★ Favourites</h2>
              <div className={styles.list}>
                {favEntries.map((e) => (
                  <CountryRow key={e.iso3} e={e} />
                ))}
              </div>
            </>
          )}
          <p className={styles.note}>
            <span className={styles.ready}>●</span> Full pages so far: {ready} of {countryIndex.length}. The others show the flag, names and map for now.
          </p>
        </>
      )}
    </>
  )
}
