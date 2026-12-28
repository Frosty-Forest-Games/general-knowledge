// A painting on the whole screen, zoomable, with its numbered marks. Opening it adds a history step (like the app's
// picture viewer), so the phone's Back closes it instead of leaving the page.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { makerOf, paintingOf } from './data'
import { ZoomPicture, type ZoomHandle } from './ZoomPicture'
import styles from './FullScreen.module.css'

export interface Note {
  x: number
  y: number
  label: string
  text: string
}
interface Shown {
  id: string
  notes: Note[]
  /** The mark it opens at. */
  at: number | null
}
const Context = createContext<(s: Shown) => void>(() => {})
/** Opens a painting full-screen: open({ id, notes, at }). */
export const useFullScreen = () => useContext(Context)

export function FullScreenProvider({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState<Shown | null>(null)
  const { pathname, search, state } = useLocation()
  const navigate = useNavigate()
  const open = !!(state as { zoom?: boolean } | null)?.zoom
  const show = useCallback(
    (s: Shown) => {
      setShown(s)
      navigate(pathname + search, { state: { zoom: true } })
    },
    [navigate, pathname, search],
  )
  // After a reload the history step can still say "zoom" without a picture: drop it.
  useEffect(() => {
    if (open && !shown) navigate(pathname + search, { replace: true, state: null })
  }, [open, shown, navigate, pathname, search])
  return (
    <Context.Provider value={show}>
      {children}
      {open && shown && <FullScreen shown={shown} close={() => navigate(-1)} />}
    </Context.Provider>
  )
}

function FullScreen({ shown, close }: { shown: Shown; close: () => void }) {
  const p = paintingOf(shown.id)!
  const { notes } = shown
  const [at, setAt] = useState(shown.at)
  const [plain, setPlain] = useState(false) // only the picture: no marks, no captions
  const zoom = useRef<ZoomHandle>(null)

  const go = useCallback(
    (i: number | null) => {
      setAt(i)
      zoom.current?.look(i === null ? null : notes[i])
    },
    [notes],
  )
  useEffect(() => {
    const t = shown.at === null ? 0 : window.setTimeout(() => zoom.current?.look(notes[shown.at!]), 350)
    return () => window.clearTimeout(t)
  }, [shown, notes])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (!notes.length) return
      if (e.key === 'ArrowRight') go(at === null ? 0 : (at + 1) % notes.length)
      if (e.key === 'ArrowLeft') go(at === null ? notes.length - 1 : (at - 1 + notes.length) % notes.length)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [at, close, go, notes])
  useEffect(() => {
    const html = document.documentElement
    const before = html.style.overflow
    html.style.overflow = 'hidden'
    return () => void (html.style.overflow = before)
  }, [])

  return (
    <div className={styles.layer} role="dialog" aria-modal="true" aria-label={p.title}>
      <div className={styles.stage}>
        <ZoomPicture
          ref={zoom}
          p={p}
          marks={plain ? [] : notes.map((n) => ({ x: n.x, y: n.y, label: n.label }))}
          active={at}
          onMark={go}
          onTap={() => setPlain((v) => !v)}
          onDismiss={close}
        />
      </div>
      <button type="button" className={styles.close} onClick={close} aria-label="Close">
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
      {!plain && (
        <div className={styles.foot}>
          {at !== null ? (
            <div className={styles.text}>
              <p>
                <b>
                  {at + 1}. {notes[at].label}
                </b>
              </p>
              <p>{notes[at].text}</p>
            </div>
          ) : (
            <p className={styles.caption}>
              {p.title}
              <small>
                {makerOf(p)}, {p.date}
              </small>
            </p>
          )}
          {notes.length > 0 && (
            <div className={styles.steps}>
              <button type="button" onClick={() => go(at === null ? notes.length - 1 : at === 0 ? null : at - 1)} aria-label="Previous mark">
                ‹
              </button>
              <button type="button" onClick={() => go(null)} disabled={at === null}>
                Whole picture
              </button>
              <button type="button" onClick={() => go(at === null ? 0 : at === notes.length - 1 ? null : at + 1)} aria-label="Next mark">
                ›
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
