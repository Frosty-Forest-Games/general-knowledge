// A painting that fills its box and can be zoomed on its own: pinch, double tap, mouse wheel, drag.
// The small version shows at once; the large one replaces it when it has arrived, and an even larger one when the
// reader zooms in far. Without internet and without a download the small version stays, with a quiet note.
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react'
import { smallUrl } from './data'
import { savedLarge } from './offline'
import type { PaintingEntry } from './schema'
import styles from './Zoom.module.css'

export interface Mark {
  x: number
  y: number
  label: string
}
export interface ZoomHandle {
  /** Zooms in on a place of the picture (0…1), or back out with null. */
  look: (spot: { x: number; y: number } | null, scale?: number) => void
}

interface Props {
  p: PaintingEntry
  marks?: Mark[]
  active?: number | null
  onMark?: (i: number) => void
  /** A single tap beside the marks. */
  onTap?: () => void
  /** Dragging down while not zoomed in (closes the full-screen view). */
  onDismiss?: () => void
  /** Room kept free at the bottom, for a caption. */
  bottom?: number
  ref?: Ref<ZoomHandle>
}

type Status = 'loading' | 'large' | 'small'

/** The large version: from this device if it was kept offline, otherwise from the internet. */
function useLarge(p: PaintingEntry) {
  const [src, setSrc] = useState<string | null>(null)
  const [status, setStatus] = useState<Status>('loading')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let live = true
    let own: string | null = null
    setSrc(null)
    setStatus('loading')
    savedLarge(p.large.url).then((saved) => {
      if (!live) return void (saved && URL.revokeObjectURL(saved))
      own = saved
      if (!saved && !navigator.onLine) setStatus('small')
      else setSrc(saved ?? p.large.url)
    })
    // Back online: try again.
    const again = () => setAttempt((n) => n + 1)
    window.addEventListener('online', again, { once: true })
    return () => {
      live = false
      window.removeEventListener('online', again)
      if (own) URL.revokeObjectURL(own)
    }
  }, [p, attempt])
  return { src, status, setStatus }
}

const maxZoom = (p: PaintingEntry, drawn: number) => Math.max(4, Math.min(12, ((p.zoom ?? p.large).width / Math.max(1, drawn)) * 1.5))

export function ZoomPicture({ p, marks, active, onMark, onTap, onDismiss, bottom = 0, ref }: Props) {
  const { src, status, setStatus } = useLarge(p)
  const [deep, setDeep] = useState<'no' | 'loading' | 'shown'>('no')
  const box = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const g = useRef({
    points: new Map<number, { x: number; y: number }>(),
    s: 1,
    x: 0,
    y: 0,
    mode: 'none' as 'none' | 'decide' | 'pan' | 'pinch' | 'dismiss',
    p0: { x: 0, y: 0 },
    s0: 1,
    x0: 0,
    y0: 0,
    d0: 1,
    dy: 0,
    moved: false,
    lastTap: 0,
    timer: 0,
  }).current

  /** The picture's size and place at zoom 1. */
  const fit = useCallback(() => {
    const W = box.current?.clientWidth || 1
    const H = Math.max(1, (box.current?.clientHeight || 1) - bottom)
    const k = Math.min(W / p.width, H / p.height)
    const w = p.width * k
    const h = p.height * k
    return { W, H, w, h, ox: (W - w) / 2, oy: (H - h) / 2 }
  }, [p, bottom])

  const apply = useCallback(
    (animate: boolean) => {
      const { W, H, w, h, ox, oy } = fit()
      const inside = (v: number, size: number, room: number) => (size > room ? Math.min(0, Math.max(room - size, v)) : (room - size) / 2)
      if (g.s <= 1 && g.mode !== 'pinch') Object.assign(g, { s: 1, x: ox, y: oy })
      else {
        g.x = inside(g.x, w * g.s, W)
        g.y = inside(g.y, h * g.s, H)
      }
      const el = sheet.current
      if (!el) return
      el.style.width = `${w}px`
      el.style.height = `${h}px`
      el.style.transition = animate ? '' : 'none'
      el.style.transform = `translate(${g.x}px, ${g.y + g.dy}px) scale(${g.s})`
      el.style.setProperty('--s', String(g.s))
      if (p.zoom && navigator.onLine && w * g.s * devicePixelRatio > p.large.width * 1.15) setDeep((d) => (d === 'no' ? 'loading' : d))
    },
    [fit, g, p],
  )

  const zoomTo = useCallback(
    (px: number, py: number, to: number, animate = true) => {
      const s = Math.min(maxZoom(p, fit().w), Math.max(1, to))
      g.x = px - ((px - g.x) / g.s) * s
      g.y = py - ((py - g.y) / g.s) * s
      g.s = s
      apply(animate)
    },
    [apply, fit, g, p],
  )

  useImperativeHandle(ref, () => ({
    look: (spot, scale = 3) => {
      const { W, H, w, h } = fit()
      if (!spot) g.s = 1
      else {
        g.s = Math.min(maxZoom(p, w), Math.max(scale, (Math.min(W, H) / Math.min(w, h)) * 1.4))
        g.x = W / 2 - spot.x * w * g.s
        g.y = H / 2 - spot.y * h * g.s
      }
      apply(true)
    },
  }))

  useLayoutEffect(() => {
    Object.assign(g, { s: 1, dy: 0 })
    setDeep('no')
    apply(false)
    const watch = new ResizeObserver(() => apply(false))
    watch.observe(box.current!)
    return () => watch.disconnect()
  }, [apply, g])

  // The wheel must not scroll the page: React's own wheel handler can't prevent that.
  useEffect(() => {
    const el = box.current!
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      zoomTo(e.clientX - r.left, e.clientY - r.top, g.s * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0025)), false)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [g, zoomTo])

  const local = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const start = () => {
    const pts = [...g.points.values()]
    Object.assign(g, { x0: g.x, y0: g.y, s0: g.s })
    if (pts.length === 2) {
      g.mode = 'pinch'
      g.d0 = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1
      g.p0 = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 }
      g.dy = 0
    } else g.p0 = pts[0]
  }
  const down = (e: React.PointerEvent) => {
    if ((e.target as Element).closest('button')) return
    box.current!.setPointerCapture(e.pointerId)
    g.points.set(e.pointerId, local(e))
    if (g.points.size === 1) Object.assign(g, { mode: 'decide', moved: false })
    if (g.points.size <= 2) start()
  }
  const move = (e: React.PointerEvent) => {
    if (!g.points.has(e.pointerId)) return
    g.points.set(e.pointerId, local(e))
    const pts = [...g.points.values()]
    if (g.mode === 'pinch' && pts.length === 2) {
      g.moved = true
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 }
      const s = Math.min(maxZoom(p, fit().w), Math.max(0.8, (g.s0 * Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)) / g.d0))
      g.x = mid.x - ((g.p0.x - g.x0) / g.s0) * s
      g.y = mid.y - ((g.p0.y - g.y0) / g.s0) * s
      g.s = s
      return apply(false)
    }
    if (pts.length !== 1) return
    const dx = pts[0].x - g.p0.x
    const dy = pts[0].y - g.p0.y
    if (Math.hypot(dx, dy) > 8) g.moved = true
    if (g.mode === 'decide' && g.moved) g.mode = g.s > 1.01 ? 'pan' : onDismiss && dy > Math.abs(dx) ? 'dismiss' : 'none'
    if (g.mode === 'pan') {
      g.x = g.x0 + dx
      g.y = g.y0 + dy
      apply(false)
    } else if (g.mode === 'dismiss') {
      g.dy = Math.max(0, dy)
      apply(false)
    }
  }
  const up = (e: React.PointerEvent) => {
    const at = g.points.get(e.pointerId)
    if (!at) return
    g.points.delete(e.pointerId)
    const mode = g.mode
    if (g.points.size) {
      // Carry on as a drag with the remaining finger.
      start()
      g.mode = 'pan'
      return
    }
    g.mode = 'none'
    if (mode === 'dismiss' && g.dy > 110) return onDismiss?.()
    g.dy = 0
    apply(true)
    if (g.moved || e.type === 'pointercancel') return
    const now = performance.now()
    window.clearTimeout(g.timer)
    if (now - g.lastTap < 300) {
      g.lastTap = 0
      zoomTo(at.x, at.y, g.s > 1.01 ? 1 : 2.8)
    } else {
      g.lastTap = now
      if (onTap) g.timer = window.setTimeout(onTap, 300)
    }
  }

  return (
    <div ref={box} className={styles.box} data-status={status} data-deep={deep} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div ref={sheet} className={styles.sheet}>
        <img src={smallUrl(p)} alt={p.title} draggable={false} />
        {src && (
          <img
            src={src}
            alt=""
            draggable={false}
            className={status === 'large' ? styles.in : styles.out}
            onLoad={() => setStatus('large')}
            onError={() => setStatus('small')}
          />
        )}
        {deep !== 'no' && p.zoom && (
          <img
            src={p.zoom.url}
            alt=""
            draggable={false}
            className={deep === 'shown' ? styles.in : styles.out}
            onLoad={() => setDeep('shown')}
            onError={() => setDeep('no')}
          />
        )}
        {marks?.map((m, i) => (
          <button
            key={i}
            type="button"
            className={`${styles.mark} ${active === i ? styles.on : ''}`}
            style={{ left: `${m.x * 100}%`, top: `${m.y * 100}%` }}
            aria-label={m.label}
            aria-pressed={active === i}
            onClick={() => onMark?.(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      {status === 'loading' && <span className={styles.wait} role="status" aria-label="Loading the large picture" />}
      {status === 'small' && (
        <p className={styles.note} role="status">
          {navigator.onLine ? 'Small version. The large one could not be loaded just now.' : 'Small version. The large one needs internet.'}
        </p>
      )}
    </div>
  )
}
