// The picture on the main screen: the Solar System drawn simply, in two views.
// "order": the Sun and planets in their order (distances and sizes not to scale).
// "size": the Sun's edge and the planets side by side at their true relative sizes.
// Pinch, scroll or use the buttons to zoom, drag to move, tap a planet to open it.
import { useEffect, useMemo, useRef, useState } from 'react'
import { colourOf, solarIndex } from '../data'
import type { SolarEntry } from '../schema'
import styles from '../Solar.module.css'

export type PictureView = 'order' | 'size'

const W = 360
const H = 300
const MAX = 14
/** Smallest finger-sized target, in screen units of the unzoomed picture. */
const TAP = 15

interface Drawn {
  e: SolarEntry
  x: number
  y: number
  r: number
  /** Where the name goes; `line`: joined to the planet by a thin line. */
  label: { x: number; y: number; line?: boolean; start?: boolean }
}

/** Names keep their size and their distance from the planet's edge on screen, however far the picture is zoomed. */
function labelY(b: Drawn, k: number) {
  const off = b.label.y - b.y
  return b.y + Math.sign(off) * (b.r + (Math.abs(off) - b.r) / k)
}

const get = (id: string) => solarIndex.find((e) => e.id === id)!
const PLANETS = solarIndex.filter((e) => e.kind === 'planet')

/** In order from the Sun, on evenly spaced paths around it. */
const SUN = { x: -14, y: H / 2, r: 50 }
const PATHS = [74, 100, 134, 168, 212, 258, 300, 338]
const ANGLES = [30, -26, 22, -18, 14, -13, 11, -11]
const DOTS = [5, 8, 8.5, 6.5, 18, 15, 11, 11]
function orderView(): Drawn[] {
  return PLANETS.map((e, i) => {
    const a = (ANGLES[i] * Math.PI) / 180
    const x = SUN.x + PATHS[i] * Math.cos(a)
    const y = SUN.y + PATHS[i] * Math.sin(a) * 1.35
    return { e, x, y, r: DOTS[i], label: { x, y: y + DOTS[i] + 13 } }
  })
}

/** Side by side at one scale. The Sun is so big that only its edge fits. */
function sizeView() {
  const row = PLANETS.flatMap((e) => (e.id === 'earth' ? [e, get('moon')] : [e]))
  const gap = 8
  const total = row.reduce((s, e) => s + e.diameterKm!, 0)
  const sunKm = get('sun').diameterKm! / 2
  // The visible slice of the Sun is as wide as its curve needs over the height of the picture.
  let k = 0.0007
  let slice = 0
  for (let i = 0; i < 6; i++) {
    const R = sunKm * k
    slice = R - Math.sqrt(Math.max(0, R * R - (H / 2) ** 2)) + 6
    k = (W - slice - gap * (row.length + 1)) / total
  }
  let x = slice + gap
  const y = H / 2
  // Names of the small ones stand above and below in turn, joined by a line.
  const small = [-46, 40, -98, 64, -72]
  const list = row.map((e, i): Drawn => {
    const r = (e.diameterKm! * k) / 2
    // Mercury's name starts at its line, clear of the Sun; Neptune's stands above, clear of Uranus's.
    const label =
      i < small.length ? { x: x + r, y: y + small[i], line: true, start: i === 0 } : { x: x + r, y: e.id === 'neptune' ? y - r - 7 : y + r + 15 }
    const d = { e, x: x + r, y, r, label }
    x += 2 * r + gap
    return d
  })
  const R = sunKm * k
  return { list, sun: { x: slice - R, y, r: R } }
}

export function SolarPicture({ view, onPick }: { view: PictureView; onPick: (id: string) => void }) {
  const svg = useRef<SVGSVGElement>(null)
  const [cam, setCam] = useState({ k: 1, x: 0, y: 0 })
  const camera = useRef(cam)
  camera.current = cam
  const g = useRef({ pointers: new Map<number, { x: number; y: number }>(), moved: false }).current

  const { list, sun } = useMemo(() => (view === 'order' ? { list: orderView(), sun: SUN } : sizeView()), [view])
  useEffect(() => setCam({ k: 1, x: 0, y: 0 }), [view])

  /** Keeps the picture inside its frame. */
  const put = (k: number, x: number, y: number) => {
    k = Math.min(MAX, Math.max(1, k))
    setCam({ k, x: Math.min(0, Math.max(W - W * k, x)), y: Math.min(0, Math.max(H - H * k, y)) })
  }
  const zoomAt = (factor: number, px = W / 2, py = H / 2) => {
    const c = camera.current
    const k = Math.min(MAX, Math.max(1, c.k * factor))
    put(k, px - ((px - c.x) * k) / c.k, py - ((py - c.y) * k) / c.k)
  }
  const at = (e: { clientX: number; clientY: number }) => {
    const r = svg.current!.getBoundingClientRect()
    return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height }
  }

  // React adds wheel listeners as passive ones, which can't stop the page from scrolling.
  useEffect(() => {
    const el = svg.current!
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey && camera.current.k === 1 && e.deltaY > 0) return // scrolling down past the picture
      e.preventDefault()
      const p = at(e)
      zoomAt(Math.exp(-e.deltaY / 300), p.x, p.y)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])

  const down = (e: React.PointerEvent) => {
    if (!g.pointers.size) g.moved = false
    g.pointers.set(e.pointerId, at(e))
  }
  const move = (e: React.PointerEvent) => {
    const before = g.pointers.get(e.pointerId)
    if (!before) return
    const now = at(e)
    const c = camera.current
    if (g.pointers.size === 1) {
      if (!g.moved && Math.hypot(now.x - before.x, now.y - before.y) < 6) return
      if (!g.moved) svg.current!.setPointerCapture(e.pointerId)
      g.moved = true
      g.pointers.set(e.pointerId, now)
      if (c.k > 1) put(c.k, c.x + now.x - before.x, c.y + now.y - before.y)
      return
    }
    const other = [...g.pointers].find(([id]) => id !== e.pointerId)![1]
    const d0 = Math.hypot(before.x - other.x, before.y - other.y) || 1
    const d1 = Math.hypot(now.x - other.x, now.y - other.y)
    g.moved = true
    g.pointers.set(e.pointerId, now)
    zoomAt(d1 / d0, (now.x + other.x) / 2, (now.y + other.y) / 2)
  }
  const up = (e: React.PointerEvent) => g.pointers.delete(e.pointerId)

  /** The nearest planet to the tapped spot, if it is within a finger's width. */
  const tap = (e: React.MouseEvent) => {
    if (g.moved) return
    const p = at(e)
    const c = camera.current
    const X = (p.x - c.x) / c.k
    const Y = (p.y - c.y) / c.k
    let best: { id: string; d: number } | null = null
    for (const b of list) {
      const body = Math.max(0, Math.hypot(b.x - X, b.y - Y) - b.r)
      const label = Math.hypot((b.label.x - X) / 1.6, labelY(b, c.k) - 4 / c.k - Y)
      const d = Math.min(body, label) * c.k
      if (d < TAP && (!best || d < best.d)) best = { id: b.e.id, d }
    }
    if (!best && Math.hypot(sun.x - X, sun.y - Y) < sun.r + TAP / c.k) best = { id: 'sun', d: 0 }
    if (best) onPick(best.id)
  }

  const k = cam.k
  return (
    <div className={styles.picture}>
      <svg
        ref={svg}
        viewBox={`0 0 ${W} ${H}`}
        style={{ touchAction: k > 1 ? 'none' : 'pan-y' }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={up}
        onClick={tap}
        role="group"
        aria-label={view === 'order' ? 'The Sun and the planets in their order, not to scale' : 'The planets side by side at their true relative sizes'}
      >
        <g transform={`translate(${cam.x} ${cam.y}) scale(${k})`}>
          {view === 'order' && PATHS.map((r) => <ellipse key={r} cx={SUN.x} cy={SUN.y} rx={r} ry={r * 1.35} className={styles.path} strokeWidth={1 / k} />)}
          <Tappable id="sun" name="The Sun" onPick={onPick}>
            <circle cx={sun.x} cy={sun.y} r={sun.r} fill={colourOf('sun')} />
          </Tappable>
          {list.map((b) => {
            const ly = labelY(b, k)
            return (
              <Tappable key={b.e.id} id={b.e.id} name={b.e.en} onPick={onPick}>
                {b.label.line && (
                  <line x1={b.x} x2={b.x} y1={b.y} y2={ly + (b.label.y > b.y ? -9 : 3) / k} className={styles.leader} strokeWidth={0.8 / k} />
                )}
                {b.e.id === 'saturn' && view === 'order' && (
                  <ellipse cx={b.x} cy={b.y} rx={b.r * 1.75} ry={b.r * 0.5} transform={`rotate(-16 ${b.x} ${b.y})`} className={styles.ring} />
                )}
                <circle cx={b.x} cy={b.y} r={b.r} fill={colourOf(b.e.id)} />
                {b.e.id === 'saturn' && view === 'order' && (
                  <path
                    d={`M${b.x - b.r * 1.75} ${b.y}A${b.r * 1.75} ${b.r * 0.5} 0 0 0 ${b.x + b.r * 1.75} ${b.y}`}
                    transform={`rotate(-16 ${b.x} ${b.y})`}
                    className={styles.ring}
                  />
                )}
                <text x={b.label.x} y={ly} fontSize={10.5 / k} textAnchor={b.label.start ? 'start' : 'middle'} className={styles.planetName}>
                  {b.e.en.replace('The ', '')}
                </text>
              </Tappable>
            )
          })}
        </g>
      </svg>
      <div className={styles.zoom}>
        <button type="button" aria-label="Zoom in" onClick={() => (view === 'size' && k === 1 ? put(4, W / 2 - 72 * 4, H / 2 - (H / 2) * 4) : zoomAt(1.8))}>
          +
        </button>
        <button type="button" aria-label="Zoom out" disabled={k <= 1} onClick={() => zoomAt(1 / 1.8)}>
          −
        </button>
      </div>
    </div>
  )
}

/** For the keyboard and screen readers; fingers and mouse go through the nearest-planet search above. */
function Tappable({ id, name, onPick, children }: { id: string; name: string; onPick: (id: string) => void; children: React.ReactNode }) {
  return (
    <g role="button" tabIndex={0} aria-label={name} className={styles.tappable} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPick(id))}>
      {children}
    </g>
  )
}
