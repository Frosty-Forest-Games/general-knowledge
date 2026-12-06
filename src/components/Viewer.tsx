// Full-screen picture viewer: pinch or double-tap to zoom, drag to look around,
// swipe sideways for the next picture, swipe down (or the phone's Back) to close.
// Opening it adds a history step, so Back closes the viewer instead of leaving the page.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import styles from './Viewer.module.css'

export interface ViewerItem {
  src: string
  alt?: string
  caption?: string
  credit?: { author?: string; license?: string; source?: string }
}

type Open = (items: ViewerItem[], index?: number) => void
const ViewerContext = createContext<Open>(() => {})

/** Open the full-screen viewer with a list of pictures, starting at `index`. */
export const useViewer = () => useContext(ViewerContext)

export function ViewerProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ViewerItem[]>([])
  const [start, setStart] = useState(0)
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as { viewer?: boolean } | null
  const isOpen = !!state?.viewer && items.length > 0

  const open = useCallback<Open>(
    (list, index = 0) => {
      setItems(list)
      setStart(index)
      navigate(location.pathname + location.search, {
        state: { ...(state ?? {}), viewer: true },
      })
    },
    [location.pathname, location.search, state, navigate],
  )

  // After a reload the history step can still say "viewer" without any pictures: drop it.
  useEffect(() => {
    if (state?.viewer && !items.length)
      navigate(location.pathname + location.search, {
        replace: true,
        state: null,
      })
  }, [state, items.length, location.pathname, location.search, navigate])

  return (
    <ViewerContext.Provider value={open}>
      {children}
      {isOpen && <Viewer items={items} start={start} onClose={() => navigate(-1)} />}
    </ViewerContext.Provider>
  )
}

const MAX_ZOOM = 5

function Viewer({ items, start, onClose }: { items: ViewerItem[]; start: number; onClose: () => void }) {
  const [index, setIndex] = useState(Math.min(start, items.length - 1))
  const [chrome, setChrome] = useState(true)
  const stageRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const g = useRef({
    pointers: new Map<number, { x: number; y: number }>(),
    scale: 1,
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
    mode: 'none' as 'none' | 'decide' | 'swipe' | 'dismiss' | 'pan' | 'pinch',
    p0: { x: 0, y: 0 },
    s0: 1,
    x0: 0,
    y0: 0,
    d0: 1,
    moved: false,
    lastTap: 0,
    tapTimer: 0,
  }).current

  const size = () => {
    const r = stageRef.current!.getBoundingClientRect()
    return { W: r.width, H: r.height, left: r.left, top: r.top }
  }

  // The picture's drawn box inside the stage (object-fit: contain).
  const drawn = () => {
    const { W, H } = size()
    const img = imgRef.current
    const iw = img?.naturalWidth || W
    const ih = img?.naturalHeight || H
    const k = Math.min(W / iw, H / ih)
    const dw = iw * k
    const dh = ih * k
    return { W, H, dw, dh, ox: (W - dw) / 2, oy: (H - dh) / 2 }
  }

  const clamp = () => {
    const { W, H, dw, dh, ox, oy } = drawn()
    const s = g.scale
    g.x = s * dw > W ? Math.min(-s * ox, Math.max(W - s * (ox + dw), g.x)) : (W - s * dw) / 2 - s * ox
    g.y = s * dh > H ? Math.min(-s * oy, Math.max(H - s * (oy + dh), g.y)) : (H - s * dh) / 2 - s * oy
  }

  const apply = (animate: boolean) => {
    const t = animate ? 'transform 260ms var(--ease), opacity 260ms var(--ease)' : 'none'
    if (imgRef.current) {
      imgRef.current.style.transition = t
      imgRef.current.style.transform = `translate(${g.x}px, ${g.y}px) scale(${g.scale})`
    }
    if (trackRef.current) {
      trackRef.current.style.transition = t
      trackRef.current.style.transform = `translate(${g.dx}px, ${g.dy}px)`
    }
    if (stageRef.current) stageRef.current.style.setProperty('--fade', String(1 - Math.min(1, Math.abs(g.dy) / 400)))
  }

  const reset = () => {
    Object.assign(g, { scale: 1, x: 0, y: 0, dx: 0, dy: 0 })
    apply(false)
  }

  const go = useCallback(
    (to: number) => {
      if (to < 0 || to >= items.length) return
      const { W } = size()
      g.dx = to > index ? -W : W
      apply(true)
      window.setTimeout(() => {
        setIndex(to)
      }, 240)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [index, items.length],
  )

  useEffect(reset, [index]) // eslint-disable-line react-hooks/exhaustive-deps

  // Keyboard, and no page scrolling underneath.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') go(index + 1)
      if (e.key === 'ArrowLeft') go(index - 1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [go, index, onClose])

  useEffect(() => {
    const html = document.documentElement
    const before = html.style.overflow
    html.style.overflow = 'hidden'
    return () => {
      html.style.overflow = before
    }
  }, [])

  const zoomAt = (px: number, py: number, to: number) => {
    const lx = (px - g.x) / g.scale
    const ly = (py - g.y) / g.scale
    g.scale = to
    g.x = px - to * lx
    g.y = py - to * ly
    clamp()
    apply(true)
  }

  const local = (e: { clientX: number; clientY: number }) => {
    const { left, top } = size()
    return { x: e.clientX - left, y: e.clientY - top }
  }

  const down = (e: React.PointerEvent) => {
    stageRef.current!.setPointerCapture(e.pointerId)
    g.pointers.set(e.pointerId, local(e))
    const pts = [...g.pointers.values()]
    if (pts.length === 2) {
      g.mode = 'pinch'
      g.d0 = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1
      g.s0 = g.scale
      g.p0 = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 }
      g.x0 = g.x
      g.y0 = g.y
      g.dx = g.dy = 0
    } else if (pts.length === 1) {
      g.mode = 'decide'
      g.p0 = pts[0]
      g.x0 = g.x
      g.y0 = g.y
      g.moved = false
    }
  }

  const move = (e: React.PointerEvent) => {
    if (!g.pointers.has(e.pointerId)) return
    g.pointers.set(e.pointerId, local(e))
    const pts = [...g.pointers.values()]
    if (g.mode === 'pinch' && pts.length === 2) {
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)
      const mid = {
        x: (pts[0].x + pts[1].x) / 2,
        y: (pts[0].y + pts[1].y) / 2,
      }
      const s = Math.min(MAX_ZOOM, Math.max(0.8, (g.s0 * d) / g.d0))
      const lx = (g.p0.x - g.x0) / g.s0
      const ly = (g.p0.y - g.y0) / g.s0
      g.scale = s
      g.x = mid.x - s * lx
      g.y = mid.y - s * ly
      apply(false)
      return
    }
    if (pts.length !== 1) return
    const ddx = pts[0].x - g.p0.x
    const ddy = pts[0].y - g.p0.y
    if (Math.hypot(ddx, ddy) > 8) g.moved = true
    if (g.mode === 'decide' && g.moved) {
      g.mode = g.scale > 1.01 ? 'pan' : Math.abs(ddx) > Math.abs(ddy) ? 'swipe' : ddy > 0 ? 'dismiss' : 'none'
    }
    if (g.mode === 'pan') {
      g.x = g.x0 + ddx
      g.y = g.y0 + ddy
      clamp()
      apply(false)
    } else if (g.mode === 'swipe') {
      // Resist at the first and last picture.
      const edge = (ddx > 0 && index === 0) || (ddx < 0 && index === items.length - 1)
      g.dx = edge ? ddx / 3 : ddx
      apply(false)
    } else if (g.mode === 'dismiss') {
      g.dy = Math.max(0, ddy)
      apply(false)
    }
  }

  const up = (e: React.PointerEvent) => {
    if (!g.pointers.has(e.pointerId)) return
    const p = g.pointers.get(e.pointerId)!
    g.pointers.delete(e.pointerId)
    const mode = g.mode

    if (mode === 'pinch') {
      if (g.pointers.size === 1) {
        // Carry on as a drag with the remaining finger.
        g.mode = 'pan'
        g.p0 = [...g.pointers.values()][0]
        g.x0 = g.x
        g.y0 = g.y
        return
      }
      if (g.scale < 1) g.scale = 1
      clamp()
      apply(true)
      g.mode = 'none'
      return
    }
    g.mode = 'none'

    if (mode === 'swipe') {
      const { W } = size()
      if (g.dx < -W * 0.18 && index < items.length - 1) return go(index + 1)
      if (g.dx > W * 0.18 && index > 0) return go(index - 1)
      g.dx = 0
      apply(true)
      return
    }
    if (mode === 'dismiss') {
      if (g.dy > 110) return onClose()
      g.dy = 0
      apply(true)
      return
    }
    if (mode === 'pan') return

    // A tap: two quick taps zoom in or out, one tap hides or shows the captions.
    if (!g.moved) {
      const now = performance.now()
      if (now - g.lastTap < 300) {
        window.clearTimeout(g.tapTimer)
        g.lastTap = 0
        if (g.scale > 1.01) {
          g.scale = 1
          clamp()
          apply(true)
        } else zoomAt(p.x, p.y, 2.5)
      } else {
        g.lastTap = now
        g.tapTimer = window.setTimeout(() => setChrome((c) => !c), 300)
      }
    }
  }

  const wheel = (e: React.WheelEvent) => {
    const p = local(e)
    const to = Math.min(MAX_ZOOM, Math.max(1, g.scale * Math.exp(-e.deltaY * 0.0025)))
    const lx = (p.x - g.x) / g.scale
    const ly = (p.y - g.y) / g.scale
    g.scale = to
    g.x = p.x - to * lx
    g.y = p.y - to * ly
    clamp()
    apply(false)
  }

  const item = items[index]
  const slides = [index - 1, index, index + 1].filter((i) => i >= 0 && i < items.length)

  return (
    <div className={styles.viewer} role="dialog" aria-modal="true" aria-label="Picture viewer">
      <div ref={stageRef} className={styles.stage} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={wheel}>
        <div ref={trackRef} className={styles.track}>
          {slides.map((i) => (
            <div key={i} className={styles.slide} style={{ left: `${(i - index) * 100}%` }}>
              <img
                ref={i === index ? imgRef : undefined}
                src={items[i].src}
                alt={items[i].alt ?? items[i].caption ?? ''}
                draggable={false}
                onLoad={i === index ? () => (clamp(), apply(false)) : undefined}
              />
            </div>
          ))}
        </div>
      </div>

      <div className={`${styles.top} ${chrome ? '' : styles.hidden}`}>
        <span className={styles.count}>{items.length > 1 ? `${index + 1} / ${items.length}` : ''}</span>
        <button className={styles.close} onClick={onClose} aria-label="Close">
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      {items.length > 1 && (
        <>
          <button
            className={`${styles.arrow} ${styles.prev} ${chrome ? '' : styles.hidden}`}
            onClick={() => go(index - 1)}
            disabled={index === 0}
            aria-label="Previous picture"
          >
            ‹
          </button>
          <button
            className={`${styles.arrow} ${styles.next} ${chrome ? '' : styles.hidden}`}
            onClick={() => go(index + 1)}
            disabled={index === items.length - 1}
            aria-label="Next picture"
          >
            ›
          </button>
        </>
      )}

      {(item.caption || item.credit?.license) && (
        <div className={`${styles.bottom} ${chrome ? '' : styles.hidden}`}>
          {item.caption && <p className={styles.caption}>{item.caption}</p>}
          {item.credit?.license && (
            <p className={styles.credit}>
              {item.credit.author} ·{' '}
              <a href={item.credit.source} target="_blank" rel="noreferrer">
                {item.credit.license}
              </a>
            </p>
          )}
        </div>
      )}
    </div>
  )
}
