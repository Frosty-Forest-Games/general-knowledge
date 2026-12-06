// A calm world map with one country highlighted. Tiny countries get a circle so they
// can be seen. "Neighbours" zooms smoothly to the country and tints its land neighbours.
import { useEffect, useMemo, useState } from 'react'
import { geoPath } from 'd3-geo'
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

interface Props {
  iso3: string
  neighbours?: string[]
  mapBounds?: Bounds
  /** Start zoomed in on the neighbours. */
  initialZoom?: boolean
  /** Show the "Show neighbours" switch. */
  toggle?: boolean
  compact?: boolean
  label?: string
}

const TINY_PX = 9 // below this size on screen (in map units), a country gets a circle

export function WorldMap({ iso3, neighbours = [], mapBounds, initialZoom = false, toggle = false, compact = false, label }: Props) {
  const [a110, setA110] = useState<Atlas | null>(null)
  const [a50, setA50] = useState<Atlas | null>(null)
  const [zoomed, setZoomed] = useState(initialZoom)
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
    const parts = main ? polygonsOf(main).map((p) => path.bounds(p)).filter(([[a], [b]]) => b - a < WORLD_W / 2) : []
    if (parts.length) {
      box = [
        [Math.min(...parts.map((b) => b[0][0])), Math.min(...parts.map((b) => b[0][1]))],
        [Math.max(...parts.map((b) => b[1][0])), Math.max(...parts.map((b) => b[1][1]))],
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
    const largestPart = Math.max(0, ...parts.map(([[a, b], [c, d]]) => Math.max(c - a, d - b)))
    const tiny = !main || largestPart < TINY_PX
    const spread = Math.hypot(x1 - x0, y1 - y0) / 2

    // Zoom: the country fills about 40% of the frame, so the neighbours show around it.
    // Big countries (Russia, Canada) are fitted almost to the frame instead.
    const fit = (share: number) => Math.min((WORLD_W * share) / Math.max(x1 - x0, 1), (WORLD_H * share) / Math.max(y1 - y0, 1))
    const k = Math.min(60, Math.max(1, fit(0.4) >= 1.6 ? fit(0.4) : fit(0.85)))
    const transform = zoomed ? `translate(${WORLD_W / 2}px, ${WORLD_H / 2}px) scale(${k}) translate(${-cx}px, ${-cy}px)` : 'none'

    const neighbourSet = new Set(neighbours)
    const base: string[] = []
    const near: string[] = []
    for (const s of detailed.all) {
      const d = paths.get(s)!
      const sIso = detailed.isoOf.get(s)
      if (sIso === iso3) continue
      if (zoomed && sIso && neighbourSet.has(sIso)) near.push(d)
      else base.push(d)
    }
    return {
      base,
      near,
      selected: shape ? path(shape) : null,
      cx,
      cy,
      // Zoomed in, the circle is only needed if the country is still too small to see.
      tiny: tiny && (!zoomed || largestPart * k < TINY_PX * 2),
      spread,
      k: zoomed ? k : 1,
      transform,
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a110, a50, smallShape, zoomed, iso3, neighbours.join(','), mapBounds])

  return (
    <figure className={`${styles.world} ${compact ? styles.compact : ''}`}>
      <svg viewBox={`0 0 ${WORLD_W} ${WORLD_H}`} role="img" aria-label={label ?? 'World map'}>
        {view && (
          <g className={styles.zoomLayer} style={{ transform: view.transform }}>
            {view.base.map((d, i) => (
              <path key={i} d={d} className={styles.land} />
            ))}
            {view.near.map((d, i) => (
              <path key={`n${i}`} d={d} className={styles.neighbour} />
            ))}
            {view.selected && <path d={view.selected} className={styles.selected} />}
            {view.tiny && (
              <circle cx={view.cx} cy={view.cy} r={Math.max((compact ? 16 : 13) / view.k, view.spread + 4 / view.k)} className={styles.marker} />
            )}
          </g>
        )}
      </svg>
      {toggle && (
        <button className={styles.toggle} aria-pressed={zoomed} onClick={() => setZoomed((z) => !z)}>
          {zoomed ? '🌍  Whole world' : '🔍  Show neighbours'}
        </button>
      )}
    </figure>
  )
}
