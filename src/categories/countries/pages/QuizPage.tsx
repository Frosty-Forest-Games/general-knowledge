// Quiz Yourself, start screen: choose which countries (world, a region, favourites),
// then a kind of question, Mixed, or the Flag Gallery.
import { Link } from 'react-router'
import { useSetting, useStoredList } from '../../../app/settings'
import { countryIndex } from '../data'
import { countCards, QUIZ_TYPES, scopeEntries } from '../quiz'
import { REGIONS } from '../schema'
import r from './Read.module.css'
import s from './QuizCards.module.css'

export function QuizPage() {
  const [scope, setScope] = useSetting<string>('quizScope', 'World')
  const [favourites] = useStoredList('favourites')
  const entries = scopeEntries(scope, favourites)
  const q = `?in=${encodeURIComponent(scope)}`
  const written = countryIndex.filter((e) => e.hasData).length
  const cards = (n: number) => `${n.toLocaleString('en-GB')} ${n === 1 ? 'card' : 'cards'}`

  return (
    <>
      <h1 className={r.title}>Quiz Yourself</h1>
      <p className={s.lead}>Think of the answer, then tap the card to check. No typing, no scores.</p>

      <label className={s.scope}>
        Countries
        <select value={scope} onChange={(e) => setScope(e.target.value)}>
          <option value="World">🌍 Whole world</option>
          <option value="favourites" disabled={!favourites.length}>
            ★ Favourites{favourites.length ? ` (${favourites.length})` : ' (none yet)'}
          </option>
          {REGIONS.map((region) => (
            <option key={region} value={region}>
              {region}
            </option>
          ))}
        </select>
      </label>

      <Link to={`mixed${q}`} className={s.mixed}>
        <span className={s.tileIcon} aria-hidden>
          🔀
        </span>
        <span className={s.tileText}>
          <b>Mixed</b>
          <small>Every kind of question, shuffled · {cards(countCards('mixed', entries))}</small>
        </span>
      </Link>

      <div className={s.grid}>
        {QUIZ_TYPES.map((t) => {
          const n = countCards(t.id, entries)
          const inside = (
            <>
              <span className={s.tileIcon} aria-hidden>
                {t.icon}
              </span>
              <span className={s.tileText}>
                <b>{t.label}</b>
                <small>
                  {t.hint} · {n ? cards(n) : 'none yet'}
                </small>
              </span>
            </>
          )
          return n ? (
            <Link key={t.id} to={`${t.id}${q}`} className={s.tile}>
              {inside}
            </Link>
          ) : (
            <div key={t.id} className={`${s.tile} ${s.off}`} aria-disabled>
              {inside}
            </div>
          )
        })}
      </div>

      <h2 className={s.sectionTitle}>Browse</h2>
      <Link to={`gallery${q}`} className={s.tile}>
        <span className={s.tileIcon} aria-hidden>
          🎌
        </span>
        <span className={s.tileText}>
          <b>Flag Gallery</b>
          <small>One flag at a time, big. Tap to see whose it is.</small>
        </span>
      </Link>

      <p className={s.footnote}>
        Questions with pictures, people and wonders come from the countries written so far ({written} of {countryIndex.length}); they grow as more are added.
      </p>
    </>
  )
}
