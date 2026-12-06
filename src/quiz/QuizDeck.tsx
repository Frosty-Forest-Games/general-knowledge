// The Quiz Yourself engine: tap-to-reveal cards, no typing and no scores.
// It knows nothing about countries: a category hands it a list of cards to load
// (src/categories/countries/quiz.tsx is one), so new categories need no changes here.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import styles from './Quiz.module.css'

export interface QuizCard {
  /** Small label at the top: "Capital", "Flag". */
  kind: string
  prompt: ReactNode
  promptImage?: ReactNode
  answer: ReactNode
  answerImage?: ReactNode
  extra?: ReactNode
  /** Pictures to fetch while the card before is on screen. */
  preload?: string[]
}

/** A card is loaded only when it is about to be shown (its data may live in another file). */
export interface DeckItem {
  id: string
  load: () => Promise<QuizCard>
}

interface Props {
  items: DeckItem[]
  /** flip: the card turns over. reveal (Flag Gallery): the answer fades in under the picture. */
  variant?: 'flip' | 'reveal'
  /** Called once a card has been on screen, so it can come last next time. */
  onSeen?: (id: string) => void
  /** Called from the last screen: shuffle and start again. */
  onRestart: () => void
  /** Shown above the card (title, scope). */
  header?: ReactNode
}

export function QuizDeck({ items, variant = 'flip', onSeen, onRestart, header }: Props) {
  const [pos, setPos] = useState(0)
  const [open, setOpen] = useState(false)
  const [ready, setReady] = useState(() => new Map<string, QuizCard>())
  const [direction, setDirection] = useState<1 | -1>(1)
  const loading = useRef(new Map<string, Promise<QuizCard>>())

  const load = useCallback(
    (i: number) => {
      const item = items[i]
      if (!item) return
      let p = loading.current.get(item.id)
      if (!p) {
        p = item.load()
        loading.current.set(item.id, p)
        p.then(
          (card) => {
            card.preload?.forEach((src) => (new Image().src = src))
            setReady((m) => new Map(m).set(item.id, card))
          },
          () => loading.current.delete(item.id),
        )
      }
    },
    [items],
  )

  // A new deck (other scope, shuffled again) starts from the top.
  useEffect(() => {
    setPos(0)
    setOpen(false)
  }, [items])

  useEffect(() => {
    load(pos)
    load(pos + 1)
    if (items[pos]) onSeen?.(items[pos].id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos, load])

  const atEnd = pos >= items.length
  const go = useCallback(
    (step: 1 | -1) => {
      const next = pos + step
      if (next < 0 || next > items.length) return
      setDirection(step)
      setOpen(false)
      setPos(next)
    },
    [pos, items.length],
  )
  const flip = useCallback(() => !atEnd && setOpen((o) => !o), [atEnd])

  // Keyboard (tablet with keyboard, computer): arrows move, space or Enter turns the card.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as Element).closest?.('input, select, textarea')) return
      if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
      else if ((e.key === ' ' || e.key === 'Enter') && !(e.target as Element).closest?.('button, a')) {
        e.preventDefault()
        flip()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, flip])

  const swipe = useSwipe(go)
  const item = items[pos]
  const card = item && ready.get(item.id)

  // A tap on a button or link inside the card (speaker, map switch) doesn't turn it.
  const onCardClick = (e: React.MouseEvent) => {
    if ((e.target as Element).closest('button, a, audio')) return
    flip()
  }

  return (
    <div className={styles.deck}>
      {header}
      <div className={styles.stage} {...swipe}>
        {atEnd ? (
          <div className={`${styles.card} ${styles.endCard}`} key="end">
            <p className={styles.endIcon} aria-hidden>
              ✨
            </p>
            <p className={styles.endText}>
              That was all {items.length} {items.length === 1 ? 'card' : 'cards'}.
            </p>
            <button type="button" className={styles.again} onClick={onRestart}>
              🔀 Shuffle and start again
            </button>
          </div>
        ) : variant === 'reveal' ? (
          <div
            key={item.id}
            className={`${styles.card} ${styles.reveal} ${direction > 0 ? styles.inRight : styles.inLeft}`}
            data-variant="reveal"
            onClick={onCardClick}
            role="button"
            tabIndex={0}
            aria-label={open ? 'Hide the name' : 'Show the name'}
          >
            {card ? (
              <>
                <div className={styles.picture}>{card.promptImage}</div>
                <div className={`${styles.revealAnswer} ${open ? styles.shown : ''}`} aria-hidden={!open}>
                  <div className={styles.answer}>{card.answer}</div>
                  {card.extra && <div className={styles.extra}>{card.extra}</div>}
                </div>
                {!open && <p className={styles.hint}>Tap to see the name</p>}
              </>
            ) : (
              <Loading />
            )}
          </div>
        ) : (
          <div
            key={item.id}
            className={`${styles.card} ${styles.flipCard} ${open ? styles.flipped : ''} ${direction > 0 ? styles.inRight : styles.inLeft}`}
            onClick={onCardClick}
            role="button"
            tabIndex={0}
            aria-pressed={open}
            aria-label={open ? 'Turn back to the question' : 'Turn over to see the answer'}
          >
            {card ? (
              <div className={styles.inner}>
                <section className={`${styles.face} ${styles.front}`} aria-hidden={open}>
                  <div className={styles.scroll}>
                    <p className={styles.kind}>{card.kind}</p>
                    {card.promptImage && <div className={styles.picture}>{card.promptImage}</div>}
                    <div className={styles.prompt}>{card.prompt}</div>
                    <p className={styles.hint}>Tap to see the answer</p>
                  </div>
                </section>
                <section className={`${styles.face} ${styles.back}`} aria-hidden={!open}>
                  <div className={styles.scroll}>
                    <p className={styles.kind}>{card.kind}</p>
                    {card.answerImage && <div className={`${styles.picture} ${styles.backPicture}`}>{card.answerImage}</div>}
                    <div className={styles.answer}>{card.answer}</div>
                    {card.extra && <div className={styles.extra}>{card.extra}</div>}
                  </div>
                </section>
              </div>
            ) : (
              <Loading />
            )}
          </div>
        )}
      </div>

      <div className={styles.controls}>
        <button type="button" className={styles.prev} onClick={() => go(-1)} disabled={pos === 0} aria-label="Previous card">
          ‹
        </button>
        <span className={styles.count}>{atEnd ? `${items.length} of ${items.length}` : `${pos + 1} of ${items.length}`}</span>
        <button type="button" className={styles.next} onClick={() => go(1)} disabled={atEnd}>
          Next <span aria-hidden>›</span>
        </button>
      </div>
    </div>
  )
}

function Loading() {
  return <div className={styles.loading} aria-label="Loading" />
}

/** Sideways swipe: left for the next card, right for the one before. */
function useSwipe(go: (step: 1 | -1) => void) {
  const start = useRef<{ x: number; y: number; t: number } | null>(null)
  return {
    onTouchStart: (e: React.TouchEvent) => {
      start.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const s = start.current
      start.current = null
      if (!s) return
      const dx = e.changedTouches[0].clientX - s.x
      const dy = e.changedTouches[0].clientY - s.y
      if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy) && Date.now() - s.t < 700) {
        e.preventDefault() // no click (and so no flip) after a swipe
        go(dx < 0 ? 1 : -1)
      }
    },
  }
}

/** Shuffled copy (Fisher–Yates). */
export function shuffle<T>(list: T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
