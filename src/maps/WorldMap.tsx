// A calm world map with one country highlighted. Tiny countries get a circle so they
// can be seen. Three views: the whole world, "Zoom in" (the country in its part of the
// world) and "Neighbours" (close up, land neighbours tinted). Switching zooms smoothly.
import { useEffect, useMemo, useState } from 'react'
import { geoArea, geoPath } from 'd3-geo'
import {
  centreOf,
  getWorldProjection,
  loadAtlas,
  mainPart,
  worldPaths,
  WORLD_H,
  WORLD_W,
  loadSmallShapes,
  polygonsOf,
  type Atlas,
  type Bounds,
  type Shape,
} from './geo'
import styles from './maps.module.css'

export type MapZoom = 'world' | 'area' | 'near'

interface Props {
  iso3: string
  neighbours?: string[]
  mapBounds?: Bounds
  /** The view it starts with. */
  zoom?: MapZoom
  /** The views the reader can switch between (none: no buttons). */
  choices?: MapZoom[]
  compact?: boolean
  label?: string
  /** Show a "full screen" button (and make the map tappable) that opens a map you can zoom. */
  onExpand?: () => void
}

const CHOICE_LABEL: Record<MapZoom, string> = { world: '🌍  World', area: '🔍  Zoom in', near: 'Neighbours' }

const TINY_PX = 9 // below this size on screen (in map units), a country gets a circle

export function WorldMap({ iso3, neighbours = [], mapBounds, zoom = 'world', choices = [], compact = false, label, onExpand }: Props) {
  const [a110, setA110] = useState<Atlas | null>(null)
  const [a50, setA50] = useState<Atlas | null>(null)
  const [level, setLevel] = useState<MapZoom>(zoom)
  const zoomed = level !== 'world'
  const [smallShape, setSmallShape] = useState<Shape | undefined>(undefined)

  useEffect(() => {
    loadSmallShapes().then((m) => setSmallShape(m.get(iso3)))
  }, [iso3])

  useEffect(() => {
    loadAtlas('110m').then(setA110)
    loadAtlas('50m').then(setA50) // the detailed shape of the highlighted country, and the zoomed view
  }, [])

  const view = useMemo(() => {
    if (!a110) return null
    const projection = getWorldProjection(a110)
    const detailed = zoomed && a50 ? a50 : a110
    const res = detailed === a50 ? '50m' : '110m'
    const paths = worldPaths(res, detailed, projection)
    const path = geoPath(projection)

    const shape = smallShape ?? a50?.byIso.get(iso3) ?? a110.byIso.get(iso3)
    const main = shape ? mainPart(shape, mapBounds) : null
    const fallback = centreOf(iso3)

    // Where the country is on the map, and how big.
    let box: [[number, number], [number, number]]
    // Bounds from the separate islands, skipping any that wrap round the date line
    // (Fiji, Tuvalu) and would otherwise stretch across the whole map.
    let parts = main
      ? polygonsOf(main)
          .map((p) => ({ box: path.bounds(p), area: geoArea(p) }))
          .filter(({ box: [[a], [b]] }) => b - a < WORLD_W / 2)
      : []
    // A country across the 180° line (Fiji, Kiribati) has islands at both edges of the map:
    // frame the side that holds its largest island (the others still show coloured at the far edge).
    if (parts.length && Math.max(...parts.map((p) => p.box[1][0])) - Math.min(...parts.map((p) => p.box[0][0])) > WORLD_W / 2) {
      const largest = parts.reduce((a, b) => (b.area > a.area ? b : a))
      const west = largest.box[0][0] < WORLD_W / 2
      parts = parts.filter((p) => p.box[0][0] < WORLD_W / 2 === west)
    }
    if (parts.length) {
      const boxes = parts.map((p) => p.box)
      box = [
        [Math.min(...boxes.map((b) => b[0][0])), Math.min(...boxes.map((b) => b[0][1]))],
        [Math.max(...boxes.map((b) => b[1][0])), Math.max(...boxes.map((b) => b[1][1]))],
      ]
    } else {
      const [x, y] = projection(fallback ?? [0, 0]) ?? [0, 0]
      box = [
        [x, y],
        [x, y],
      ]
    }
    const [[x0, y0], [x1, y1]] = box
    const cx = (x0 + x1) / 2
    const cy = (y0 + y1) / 2
    // Tiny = even its largest island is too small to see (Tuvalu's atolls are spread
    // over 600 km, but each one is a speck).
    const largestPart = Math.max(0, ...parts.map(({ box: [[a, b], [c, d]] }) => Math.max(c - a, d - b)))
    const tiny = !main || largestPart < TINY_PX
    const spread = Math.hypot(x1 - x0, y1 - y0) / 2

    // "Neighbours": the country fills about 40% of the frame, so the neighbours show around it.
    // Big countries (Russia, Canada) are fitted almost to the frame instead.
    // "Zoom in": the country fills about a fifth of the frame, at most 10× (Europe-sized
    // around a small country), so it is easy to see and still placed in its part of the world.
    const fit = (share: number) => Math.min((WORLD_W * share) / Math.max(x1 - x0, 1), (WORLD_H * share) / Math.max(y1 - y0, 1))
    const kNear = Math.min(60, Math.max(1, fit(0.4) >= 1.6 ? fit(0.4) : fit(0.85)))
    const kArea = Math.min(10, kNear, Math.max(1, fit(0.2)))
    // Very big countries are clear on the world map already: "Zoom in" would change little.
    const areaUseful = kArea >= 1.6
    const k = level === 'near' ? kNear : level === 'area' && areaUseful ? kArea : 1
    // Keep the frame off the empty space past the poles. Sideways the country stays centred:
    // past the date line is only sea (New Zealand would otherwise end up in the corner).
    const ty = Math.min(WORLD_H - WORLD_H / (2 * k), Math.max(WORLD_H / (2 * k), cy))
    const tx = cx
    const transform = k > 1 ? `translate(${WORLD_W / 2}px, ${WORLD_H / 2}px) scale(${k}) translate(${-tx}px, ${-ty}px)` : 'none'

    const neighbourSet = new Set(neighbours)
    const base: string[] = []
    const near: string[] = []
    for (const s of detailed.all) {
      const d = paths.get(s)!
      const sIso = detailed.isoOf.get(s)
      if (sIso === iso3) continue
      if (level === 'near' && sIso && neighbourSet.has(sIso)) near.push(d)
      else base.push(d)
    }
    return {
      base,
      near,
      selected: shape ? path(shape) : null,
      cx,
      cy,
      // Zoomed in, the circle is only needed if the country is still too small to see.
      tiny: tiny && (k === 1 || largestPart * k < TINY_PX * 2),
      spread,
      k,
      transform,
      areaUseful,
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a110, a50, smallShape, level, iso3, neighbours.join(','), mapBounds])

  // Leave out "Zoom in" where it would look the same as the world map.
  const shown = choices.filter((c) => c !== 'area' || view?.areaUseful !== false)

  return (
    <figure className={`${styles.world} ${compact ? styles.compact : ''}`}>
      <svg
        viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
        role="img"
        aria-label={label ?? 'World map'}
        onClick={onExpand}
        style={onExpand ? { cursor: 'zoom-in' } : undefined}
      >
        {view && (
          <g className={styles.zoomLayer} style={{ transform: view.transform }}>
            {view.base.map((d, i) => (
              <path key={i} d={d} className={styles.land} />
            ))}
            {view.near.map((d, i) => (
              <path key={`n${i}`} d={d} className={styles.neighbour} />
            ))}
            {view.selected && <path d={view.selected} className={styles.selected} />}
            {view.tiny && <circle cx={view.cx} cy={view.cy} r={Math.max((compact ? 16 : 13) / view.k, view.spread + 4 / view.k)} className={styles.marker} />}
          </g>
        )}
      </svg>
      {onExpand && (
        <button className={styles.expand} onClick={onExpand} aria-label="Open a map you can zoom">
          ⤢
        </button>
      )}
      {shown.length === 2 && (
        // Two views: one button that switches to the other one.
        <button className={styles.toggle} onClick={() => setLevel(level === shown[0] ? shown[1] : shown[0])}>
          {CHOICE_LABEL[level === shown[0] ? shown[1] : shown[0]]}
        </button>
      )}
      {shown.length > 2 && (
        <div className={styles.choices} role="group" aria-label="Map view">
          {shown.map((c) => (
            <button key={c} aria-pressed={level === c} onClick={() => setLevel(c)}>
              {CHOICE_LABEL[c]}
            </button>
          ))}
        </div>
      )}
    </figure>
  )
}
