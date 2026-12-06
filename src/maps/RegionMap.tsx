// A small map of one region for the country list: its countries in the accent colour,
// the land around them in grey. Island countries too small for the map get a dot.
import { useEffect, useMemo, useState } from 'react'
import { geoAzimuthalEqualArea, geoPath } from 'd3-geo'
import type { Feature, Geometry } from 'geojson'
import { loadAtlas, mainPart, type Atlas } from './geo'
import styles from './maps.module.css'

interface Place {
  iso3: string
  lat: number
  lon: number
}

const W = 120
const H = 84

export function RegionMap({ places, label }: { places: Place[]; label?: string }) {
  const [atlas, setAtlas] = useState<Atlas | null>(null)
  useEffect(() => {
    loadAtlas('110m').then(setAtlas)
  }, [])

  const view = useMemo(() => {
    if (!atlas || !places.length) return null
    // Centre of the region; longitudes averaged on a circle so Oceania doesn't break at 180°.
    const rad = Math.PI / 180
    const sx = places.reduce((s, p) => s + Math.cos(p.lon * rad), 0)
    const sy = places.reduce((s, p) => s + Math.sin(p.lon * rad), 0)
    const lon = Math.atan2(sy, sx) / rad
    const lat = places.reduce((s, p) => s + p.lat, 0) / places.length

    const own = new Set(places.map((p) => p.iso3))
    const shapes = places.map((p) => atlas.byIso.get(p.iso3)).filter((s) => !!s)
    const missing = places.filter((p) => !atlas.byIso.has(p.iso3))
    const fitTo: Feature<Geometry> = {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'GeometryCollection',
        geometries: [
          ...shapes.map((s) => mainPart(s!).geometry),
          ...(missing.length ? [{ type: 'MultiPoint' as const, coordinates: missing.map((p) => [p.lon, p.lat]) }] : []),
        ],
      },
    }
    const projection = geoAzimuthalEqualArea()
      .rotate([-lon, -lat])
      .clipAngle(80)
      .fitExtent(
        [
          [6, 6],
          [W - 6, H - 6],
        ],
        fitTo,
      )
    projection.clipExtent([
      [0, 0],
      [W, H],
    ])
    const path = geoPath(projection)
    const land: string[] = []
    const region: string[] = []
    for (const s of atlas.all) {
      const d = path(s)
      if (!d) continue
      if (own.has(atlas.isoOf.get(s) ?? '')) region.push(d)
      else land.push(d)
    }
    const dots = missing.map((p) => projection([p.lon, p.lat])).filter((xy) => !!xy) as [number, number][]
    return { land, region, dots }
  }, [atlas, places])

  return (
    <svg className={styles.regionMap} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      {view?.land.map((d, i) => (
        <path key={i} d={d} className={styles.regionLand} />
      ))}
      {view?.region.map((d, i) => (
        <path key={`r${i}`} d={d} className={styles.regionOwn} />
      ))}
      {view?.dots.map(([x, y], i) => (
        <circle key={`d${i}`} cx={x} cy={y} r={1.6} className={styles.regionDot} />
      ))}
    </svg>
  )
}
