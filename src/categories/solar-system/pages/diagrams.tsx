// Simple drawings for the pages, in the app's own style. Every size and position comes from the page's data.
import { geoCircle, geoOrthographic, geoPath } from 'd3-geo'
import { useMemo, useState } from 'react'
import { Src } from '../../../sources/Sources'
import { colourOf, entryOf } from '../data'
import type { Body, Sea, Site } from '../schema'
import styles from '../Solar.module.css'

/** Two bodies side by side at one scale: a page's planet and Earth, or the two being compared. */
export function SizeCompare({ id, other = 'earth' }: { id: string; other?: string }) {
  const me = entryOf(id)!
  const two = entryOf(other)!
  const [d, d2] = [me.diameterKm!, two.diameterKm!]
  const W = 340
  const k = Math.min(200 / Math.max(d, d2), (W - 50) / (d + d2))
  const [a, b] = [(d * k) / 2, (d2 * k) / 2]
  const h = 2 * Math.max(a, b)
  const gap = 34
  const x0 = (W - 2 * a - 2 * b - gap) / 2
  const bodies = [
    { e: me, r: a, x: x0 + a },
    { e: two, r: b, x: x0 + 2 * a + gap + b },
  ]
  return (
    <figure className={styles.drawing}>
      <svg viewBox={`0 0 ${W} ${h + 40}`} role="img" aria-label={`${me.en} and ${two.en} at the same scale`}>
        {bodies.map(({ e, r, x }) => (
          <g key={e.id}>
            <circle cx={x} cy={8 + h / 2} r={r} fill={colourOf(e.id)} />
            <text x={x} y={h + 30} textAnchor="middle" className={styles.planetName} fontSize="13">
              {e.en}
            </text>
          </g>
        ))}
      </svg>
      <figcaption>Drawn to scale from their diameters.</figcaption>
    </figure>
  )
}

/** The layers, cut open: the left half shows the surface, the right half the inside, to scale. */
export function Cutaway({ body }: { body: Body }) {
  const { layers } = body.inside
  const R = 120
  const C = { x: 135, y: 130 }
  const top = layers.at(-1)!.outerKm
  const n = layers.length
  /** From a bright centre to the colour of the surface. */
  const shade = (i: number) => `color-mix(in srgb, ${colourOf(body.id)} ${Math.round((100 * i) / (n - 1))}%, #f3d27a)`
  const half = (r: number) => `M${C.x} ${C.y - r}A${r} ${r} 0 0 1 ${C.x} ${C.y + r}Z`
  return (
    <>
      <figure className={styles.drawing}>
        <svg viewBox="0 0 310 260" role="img" aria-label={`The layers inside ${body.names.en}`}>
          <circle cx={C.x} cy={C.y} r={R} fill={colourOf(body.id)} />
          {layers
            .map((l, i) => ({ l, i }))
            .reverse()
            .map(({ l, i }) => (
              <path key={l.name} d={half((R * l.outerKm) / top)} fill={shade(i)} className={styles.layer} />
            ))}
          {layers.map((l, i) => {
            const inner = i ? layers[i - 1].outerKm : 0
            const r = (R * (l.outerKm + inner)) / 2 / top
            // Numbers fan out from top (outermost) to bottom (centre).
            const a = ((-58 + (116 * (n - 1 - i)) / (n - 1)) * Math.PI) / 180
            const y = 24 + (212 * (n - 1 - i)) / (n - 1)
            return (
              <g key={l.name}>
                <path d={`M${C.x + r * Math.cos(a)} ${C.y + r * Math.sin(a)}L274 ${y}`} className={styles.pointer} />
                <circle cx={C.x + r * Math.cos(a)} cy={C.y + r * Math.sin(a)} r="2" className={styles.pointerDot} />
                <circle cx="285" cy={y} r="11" className={styles.number} />
                <text x="285" y={y + 4} textAnchor="middle" fontSize="12" className={styles.numberText}>
                  {n - i}
                </text>
              </g>
            )
          })}
        </svg>
        <figcaption>Cut open, with the layers to scale. Some of the borders are calculated.</figcaption>
      </figure>
      <ol className={styles.layers}>
        {layers
          .map((l, i) => ({ l, i }))
          .reverse()
          .map(({ l, i }) => (
            <li key={l.name}>
              <b>
                <Src p={[`inside.layers.${i}.name`, `inside.layers.${i}.outerKm`]}>{l.name}</Src>
              </b>{' '}
              <Src p={`inside.layers.${i}.about`}>{l.about}</Src>
            </li>
          ))}
      </ol>
    </>
  )
}

/** The lit part of the Moon as seen from the northern half of the Earth; `part`: 0 new, 0.5 full, 1 new again. */
function phasePath(part: number, r: number) {
  const x = r * Math.cos(2 * Math.PI * part)
  // One edge is the Moon's rim, the other the line between day and night.
  return part <= 0.5
    ? `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${Math.abs(x)} ${r} 0 0 ${x > 0 ? 0 : 1} 0 ${-r}Z`
    : `M0 ${-r}A${r} ${r} 0 0 0 0 ${r}A${Math.abs(x)} ${r} 0 0 ${x > 0 ? 1 : 0} 0 ${-r}Z`
}
const PHASES = ['New Moon', '', 'First quarter', '', 'Full Moon', '', 'Last quarter', '']
export function Phases() {
  return (
    <figure className={styles.drawing}>
      <svg viewBox="0 0 340 80" role="img" aria-label="The phases of the Moon, from new Moon to full Moon and back">
        {PHASES.map((name, i) => (
          <g key={i} transform={`translate(${24 + i * 41.7} 26)`}>
            <circle r="16" className={styles.dark} />
            {i > 0 && <path d={phasePath(i / 8, 16)} className={styles.lit} />}
            {name && (
              <text y="36" textAnchor="middle" fontSize="9.5" className={styles.planetName}>
                {name.split(' ').map((w, j) => (
                  <tspan key={w} x="0" dy={j ? 11 : 0}>
                    {w}
                  </tspan>
                ))}
              </text>
            )}
          </g>
        ))}
      </svg>
      <figcaption>As seen from the northern half of the Earth. From the southern half, left and right are swapped.</figcaption>
    </figure>
  )
}

/** Who stands in whose shadow. */
export function Eclipses() {
  const rows = [
    { name: 'Solar eclipse', order: ['sun', 'moon', 'earth'], shade: 'M172 44L172 56L262 52L262 48Z' },
    { name: 'Lunar eclipse', order: ['sun', 'earth', 'moon'], shade: 'M172 36L172 64L300 59L300 41Z' },
  ]
  const R: Record<string, number> = { sun: 30, earth: 14, moon: 6 }
  const X = [50, 172, 270]
  return (
    <figure className={styles.drawing}>
      {rows.map((row) => (
        <svg key={row.name} viewBox="0 0 340 100" role="img" aria-label={`${row.name}: ${row.order.join(', ')} in a line`}>
          <text x="172" y="14" textAnchor="middle" fontSize="12" className={styles.planetName}>
            {row.name}
          </text>
          <path d={row.shade} className={styles.shadow} />
          {row.order.map((id, i) => (
            <g key={id}>
              <circle cx={X[i]} cy="50" r={R[id]} fill={colourOf(id)} />
              <text x={X[i]} y={id === 'sun' ? 95 : 82} textAnchor="middle" fontSize="10.5" className={styles.planetName}>
                {id[0].toUpperCase() + id.slice(1)}
              </text>
            </g>
          ))}
        </svg>
      ))}
      <figcaption>Not to scale.</figcaption>
    </figure>
  )
}

/** The Moon with its "seas" and the places where people and robots landed. */
export function LandingMap({ sites, seas }: { sites: Site[]; seas: Sea[] }) {
  const [far, setFar] = useState(false)
  const [at, setAt] = useState<Site | null>(null)
  const R = 158
  const C = 170
  const { projection, path, onSide } = useMemo(() => {
    const centre = far ? 180 : 0
    const projection = geoOrthographic().rotate([-centre, 0]).scale(R).translate([C, C]).clipAngle(90)
    const onSide = (s: { lat: number; lon: number }) => Math.cos((s.lat * Math.PI) / 180) * Math.cos(((s.lon - centre) * Math.PI) / 180) > 0
    return { projection, path: geoPath(projection), onSide }
  }, [far])
  const shown = sites.filter(onSide)
  // The landings with people are drawn last, on top.
  const pins = shown.map((s) => ({ s, p: projection([s.lon, s.lat])! })).sort((a, b) => Number(a.s.kind === 'crewed') - Number(b.s.kind === 'crewed'))
  /** The landing nearest to the tapped spot; where several lie close together, tapping again goes to the next. */
  const tap = (e: React.MouseEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) * 340) / r.width
    const y = ((e.clientY - r.top) * 340) / r.height
    const near = pins
      .map(({ s, p }) => ({ s, d: Math.hypot(p[0] - x, p[1] - y) }))
      .filter((n) => n.d < 22)
      .sort((a, b) => a.d - b.d)
    const close = near.filter((n) => n.d < near[0].d + 9).map((n) => n.s)
    setAt(close.length ? close[(close.indexOf(at!) + 1) % close.length] : null)
  }
  const i = at ? sites.indexOf(at) : -1
  return (
    <div>
      <div className={styles.views} role="radiogroup" aria-label="Side of the Moon">
        {[false, true].map((f) => (
          <button key={String(f)} role="radio" aria-checked={far === f} className={far === f ? styles.viewOn : ''} onClick={() => (setFar(f), setAt(null))}>
            {f ? 'Far side' : 'Near side'} · {sites.filter((s) => Math.cos((s.lon * Math.PI) / 180) > 0 !== f).length}
          </button>
        ))}
      </div>
      <figure className={styles.drawing}>
        <svg viewBox="0 0 340 340" onClick={tap} role="group" aria-label={`Landing places on the ${far ? 'far' : 'near'} side of the Moon`}>
          <circle cx={C} cy={C} r={R} className={styles.moonDisc} />
          {seas
            .filter((s) => s.diameterKm > 0)
            .map((s) => (
              // A circle of the sea's size: its radius as an angle at the Moon's centre (1° ≈ 30.3 km).
              <path
                key={s.latin}
                d={
                  path(
                    geoCircle()
                      .center([s.lon, s.lat])
                      .radius(s.diameterKm / 2 / 30.32)(),
                  ) ?? ''
                }
                className={styles.sea}
              />
            ))}
          {pins.map(({ s, p }) => (
            <circle
              key={s.name}
              cx={p[0]}
              cy={p[1]}
              r={s === at ? 7 : 4.5}
              tabIndex={0}
              role="button"
              aria-label={s.name}
              onKeyDown={(e) => e.key === 'Enter' && setAt(s)}
              className={`${s.kind === 'crewed' ? styles.crewed : styles.robot} ${s === at ? styles.pinOn : ''}`}
            />
          ))}
        </svg>
        <figcaption>
          <span className={styles.key}>
            <i className={styles.keyCrewed} /> with people <i className={styles.keyRobot} /> robots
          </span>
          {' · '}The darker “seas” are drawn as simple circles.
        </figcaption>
      </figure>
      <p className={styles.siteCard} role="status">
        {at ? (
          <>
            <b>
              <Src p={[`landings.sites.${i}.name`, `landings.sites.${i}.lat`, `landings.sites.${i}.lon`]}>{at.name}</Src>
            </b>
            <Src p={[`landings.sites.${i}.date`, `landings.sites.${i}.who`]}>{`${at.date} · ${at.who}`}</Src>
          </>
        ) : (
          'Tap a point to see which landing it was. Where points lie close together, tap again for the next one.'
        )}
      </p>
    </div>
  )
}
