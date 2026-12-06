// One quiz deck: #/countries/quiz/capital?in=South%20America, …/mixed, …/gallery?of=coat.
// Cards already seen come last, so nothing repeats until the whole set has been shown
// (remembered on the device per deck).
import { useCallback, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router'
import { readList, useStoredList, writeList } from '../../../app/settings'
import { QuizDeck } from '../../../quiz/QuizDeck'
import { buildDeck, countCards, scopeEntries, scopeName, typeById } from '../quiz'
import s from './QuizCards.module.css'

export function QuizDeckPage() {
  const { type = '' } = useParams()
  const [params] = useSearchParams()
  const scope = params.get('in') ?? 'World'
  const gallery = type === 'gallery'
  const galleryOf = params.get('of') === 'coat' ? 'coat' : 'flag'
  const typeId = gallery ? galleryOf : type
  const known = typeId === 'mixed' || !!typeById(typeId)
  if (!known) return <Navigate to="/countries/quiz" replace />
  return <Deck key={`${type}|${typeId}|${scope}`} type={type} typeId={typeId} scope={scope} gallery={gallery} />
}

function Deck({ type, typeId, scope, gallery }: { type: string; typeId: string; scope: string; gallery: boolean }) {
  const [favourites] = useStoredList('favourites')
  // The countries are fixed when the deck opens (un-favouriting mid-deck doesn't reshuffle).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const entries = useMemo(() => scopeEntries(scope, favourites), [scope])
  const key = `quizSeen.${typeId === 'mixed' ? 'mixed' : typeId}.${scope}`
  const seen = useRef<Set<string>>(new Set())

  const build = useCallback(() => {
    const total = countCards(typeId, entries)
    let stored = readList(key)
    if (stored.length >= total) stored = [] // everything has been shown: a new round
    seen.current = new Set(stored)
    return buildDeck(typeId, entries, seen.current)
  }, [typeId, entries, key])

  const [items, setItems] = useState(build)

  const onSeen = useCallback(
    (id: string) => {
      if (seen.current.has(id)) return
      seen.current.add(id)
      writeList(key, [...seen.current])
    },
    [key],
  )

  const restart = () => {
    writeList(key, [])
    setItems(build())
  }

  const t = typeById(typeId)
  const title = gallery ? 'Flag Gallery' : t ? `${t.icon} ${t.label}` : '🔀 Mixed'
  const q = `?in=${encodeURIComponent(scope)}`

  const header = (
    <div className={s.deckHead}>
      <h1 className={s.deckTitle}>{title}</h1>
      {gallery ? (
        <nav className={s.galleryKinds} aria-label="Show">
          <Link to={`/countries/quiz/gallery${q}`} replace aria-current={typeId === 'flag'}>
            Flags
          </Link>
          <Link to={`/countries/quiz/gallery${q}&of=coat`} replace aria-current={typeId === 'coat'}>
            Coats of arms
          </Link>
        </nav>
      ) : (
        <span className={s.deckScope}>{scopeName(scope)}</span>
      )}
    </div>
  )

  if (!items.length)
    return (
      <>
        {header}
        <p className={s.empty}>
          No cards here yet.{' '}
          {gallery && typeId === 'coat' ? 'Coats of arms come with the countries written so far.' : <Link to="/countries/quiz">Choose another quiz</Link>}
        </p>
      </>
    )

  return <QuizDeck items={items} variant={gallery ? 'reveal' : 'flip'} onSeen={onSeen} onRestart={restart} header={header} key={type} />
}
