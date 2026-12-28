// Everybody in the Timeline, with a search by name (English or Russian), to open or to pin.
import { useState } from 'react'
import { useNavigate } from 'react-router'
import read from '../../countries/pages/Read.module.css'
import { findPeople, lifeText, people, personOf } from '../data'
import { usePins } from '../state'
import { PersonRow } from './parts'
import styles from '../Timeline.module.css'

let lastQuery = ''

export function PeoplePage() {
  const navigate = useNavigate()
  const { pins } = usePins()
  // Back from a person's page returns to the same search.
  const [query, setQuery] = useState(lastQuery)
  lastQuery = query
  const found = findPeople(query)
  return (
    <>
      <h1 className={styles.mainTitle}>People</h1>
      <form
        className={read.search}
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          if (query && found[0]) navigate(`/timeline/person/${found[0].id}`)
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
          placeholder="Find a person – English, русский"
          aria-label="Find a person by the English or Russian name"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
        />
        {query && (
          <button type="button" className={read.clear} onClick={() => setQuery('')} aria-label="Clear search">
            ×
          </button>
        )}
      </form>
      {!query && pins.length > 0 && (
        <>
          <h2 className={styles.part}>Pinned</h2>
          <ul>
            {pins.map((id) => (
              <PersonRow key={id} p={personOf(id)!}>
                {lifeText(personOf(id)!)}
              </PersonRow>
            ))}
          </ul>
          <h2 className={styles.part}>All {people.length}</h2>
        </>
      )}
      {found.length ? (
        <ul>
          {found.map((p) => (
            <PersonRow key={p.id} p={p}>
              {lifeText(p)}
            </PersonRow>
          ))}
        </ul>
      ) : (
        <p className={styles.nothing}>Nobody here matches “{query}”.</p>
      )}
    </>
  )
}
