// The country's own outline, centred, with the capital ★, city dots (labelled) or
// numbered pins (wonders). Tapping a city or pin calls onSelect.
import { useEffect, useMemo, useState } from 'react'
import { geoAzimuthalEqualArea, geoCentroid, geoPath } from 'd3-geo'
import { loadBestShape, mainPart, polygonsOf, type Bounds, type Shape } from './geo'
import { placeLabels, spreadPins } from './labels'
import styles from './maps.module.css'

export interface MapCity {
  name: string
  lat: number
  lon: number
  capital?: boolean
}
export interface MapPin {
  n: number | string
  lat: number
  lon: number
  label: string
}

interface Props {
  iso3: string
  mapBounds?: Bounds
  cities?: MapCity[]
  pins?: MapPin[]
  onSelect?: (index: number) => void
  label?: string
  /** Quiz: dots without their names. */
  hideLabels?: boolean
}

const W = 600
const PAD = 46
const FONT = 19
const PIN_R = 15

export function CountryOutline({ iso3, mapBounds, cities = [], pins = [], onSelect, label, hideLabels = false }: Props) {
  const [shape, setShape] = useState<Shape | null | undefined>(undefined)
  useEffect(() => {
    loadBestShape(iso3).then(setShape)
  }, [iso3])

  const view = useMemo(() => {
    if (!shape) return null
    const main = mainPart(shape, mapBounds, [...cities, ...pins].map((p) => [p.lon, p.lat] as [number, number]))
    const [lon, lat] = geoCentroid(main)
    // An equal-area projection centred on the country keeps its true shape.
    const projection = geoAzimuthalEqualArea().rotate([-lon, -lat])
    projection.fitWidth(W - PAD * 2, main)
    const [[, y0], [, y1]] = geoPath(projection).bounds(main)
    const H = Math.round(Math.min(760, Math.max(300, y1 - y0 + PAD * 2)))
    projection.fitExtent(
      [
        [PAD, PAD],
        [W - PAD, H - PAD],
      ],
      main,
    )
    const path = geoPath(projection)
    const at = (p: { lon: number; lat: number }) => projection([p.lon, p.lat]) ?? [0, 0]

    // Cities close together (Helsinki, Espoo, Vantaa) are nudged apart; a thin line
    // leads back to the true spot. The capital always keeps its true position.
    const order = cities.map((c, i) => ({ c, i })).sort((a, b) => Number(!!b.c.capital) - Number(!!a.c.capital))
    const spreadCities = spreadPins(order.map(({ c }) => { const [x, y] = at(c); return { x, y } }), 10, { w: W, h: H })
    const cityPts = cities.map((c, i) => {
      const k = order.findIndex((o) => o.i === i)
      const [tx, ty] = at(c)
      const { x, y, moved } = spreadCities[k]
      return { x, y, tx, ty, moved, r: c.capital ? 13 : 7, text: c.name, capital: !!c.capital }
    })
    const labels = placeLabels(cityPts, { w: W, h: H }, FONT)

    const truePins = pins.map((p) => {
      const [x, y] = at(p)
      return { x, y }
    })
    const spread = spreadPins(truePins, PIN_R, { w: W, h: H })

    // Scattered island nations (Tuvalu, Kiribati): ring each island so it can be seen.
    const islands = polygonsOf(main).map((p) => {
      const [[a, b], [c, d]] = path.bounds(p)
      return { x: (a + c) / 2, y: (b + d) / 2, size: Math.max(c - a, d - b) }
    })
    const scattered = Math.max(...islands.map((i) => i.size)) < 60
    const rings = scattered ? islands.filter((i) => i.size < 14) : []

    return { H, d: path(main) ?? '', cityPts, labels, truePins, spread, rings }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape, mapBounds, JSON.stringify(cities), JSON.stringify(pins)])

  if (shape === null) return null // no outline exists for this country
  if (!view) return <div className={styles.outlineLoading} />

  return (
    <figure className={styles.outline}>
      <svg viewBox={`0 0 ${W} ${view.H}`} role="img" aria-label={label ?? 'Country map'}>
        <path d={view.d} className={styles.countryShape} />
        {view.rings.map((r, i) => (
          <circle key={`r${i}`} cx={r.x} cy={r.y} r={Math.max(9, r.size / 2 + 5)} className={styles.islandRing} />
        ))}

        {/* Lines and true spots first, so markers and numbers sit on top of them. */}
        {view.cityPts.map(
          (c) =>
            c.moved && (
              <g key={`l-${c.text}`}>
                <line x1={c.tx} y1={c.ty} x2={c.x} y2={c.y} className={styles.leader} />
                <circle cx={c.tx} cy={c.ty} r={3} className={styles.pinSpot} />
              </g>
            ),
        )}
        {view.spread.map((s, i) => {
          const t = view.truePins[i]
          return (
            s.moved && (
              <g key={`p-${i}`}>
                <line x1={t.x} y1={t.y} x2={s.x} y2={s.y} className={styles.leader} />
                <circle cx={t.x} cy={t.y} r={3.5} className={styles.pinSpot} />
              </g>
            )
          )
        })}

        {[...view.cityPts.keys()].sort((a, b) => Number(view.cityPts[a].capital) - Number(view.cityPts[b].capital)).map((i) => {
          const c = view.cityPts[i]
          const l = view.labels[i]
          return (
            <g key={c.text} className={styles.city} onClick={() => onSelect?.(i)} role="button" tabIndex={0}>
              {l.leader && !hideLabels && <line x1={l.leader[0]} y1={l.leader[1]} x2={l.leader[2]} y2={l.leader[3]} className={styles.leader} />}
              {c.capital ? (
                <path d={star(c.x, c.y, c.r, c.r * 0.45)} className={styles.capital} />
              ) : (
                <circle cx={c.x} cy={c.y} r={c.r} className={styles.cityDot} />
              )}
              {!hideLabels && (
                <text x={l.x} y={l.y} textAnchor={l.anchor} className={c.capital ? styles.capitalLabel : styles.cityLabel}>
                  {c.text}
                </text>
              )}
              <circle cx={c.x} cy={c.y} r={24} className={styles.hit} />
            </g>
          )
        })}

        {view.spread.map((s, i) => {
          return (
            <g key={i} className={styles.pin} onClick={() => onSelect?.(i)} role="button" tabIndex={0} aria-label={pins[i].label}>
              <circle cx={s.x} cy={s.y} r={PIN_R} className={styles.pinCircle} />
              <text x={s.x} y={s.y + 6} textAnchor="middle" className={styles.pinNumber}>
                {pins[i].n}
              </text>
              <circle cx={s.x} cy={s.y} r={22} className={styles.hit} />
            </g>
          )
        })}
      </svg>
    </figure>
  )
}

function star(cx: number, cy: number, outer: number, inner: number) {
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`)
  }
  return `M${pts.join('L')}Z`
}
