// Country shapes from Natural Earth (world-atlas, public domain), matched to our ISO3 codes.
// 110m = simple outlines for the whole world; 50m = detailed outlines for zoomed views.
// Everything here is computed once and cached.
import { feature } from 'topojson-client'
import { geoArea, geoBounds, geoCentroid, geoContains, geoDistance, geoNaturalEarth1, geoPath, type GeoProjection } from 'd3-geo'
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson'
import type { Topology } from 'topojson-specification'
import { countryIndex } from '../categories/countries/data'

export type Resolution = '110m' | '50m'
export type Shape = Feature<Polygon | MultiPolygon, { name: string }>
export type Bounds = [[number, number], [number, number]] // [[west, south], [east, north]]

export interface Atlas {
  all: Shape[] // every shape on the map, including ones that aren't countries in our list
  byIso: Map<string, Shape>
  isoOf: Map<Shape, string>
}

const ANTARCTICA = '010'
const numericToIso = new Map(countryIndex.filter((e) => e.numericCode).map((e) => [e.numericCode, e.iso3]))
const NAME_TO_ISO: Record<string, string> = { Kosovo: 'XKX' }

const atlases = new Map<Resolution, Promise<Atlas>>()

export function loadAtlas(res: Resolution): Promise<Atlas> {
  let p = atlases.get(res)
  if (!p) {
    const load = res === '110m' ? import('world-atlas/countries-110m.json') : import('world-atlas/countries-50m.json')
    p = load.then((m) => buildAtlas(m.default as unknown as Topology))
    atlases.set(res, p)
  }
  return p
}

function buildAtlas(topology: Topology): Atlas {
  const fc = feature(topology, topology.objects.countries) as unknown as FeatureCollection<Polygon | MultiPolygon, { name: string }>
  const all: Shape[] = []
  const byIso = new Map<string, Shape>()
  const isoOf = new Map<Shape, string>()
  for (const f of fc.features) {
    if (f.id === ANTARCTICA) continue
    all.push(f)
    const iso = numericToIso.get(String(f.id)) ?? NAME_TO_ISO[f.properties.name]
    // Some codes are shared by a country and a tiny territory: keep the larger shape.
    if (iso && (!byIso.has(iso) || geoArea(f) > geoArea(byIso.get(iso)!))) {
      byIso.set(iso, f)
      isoOf.set(f, iso)
    }
  }
  for (const [from, to, box] of RECOGNISED) moveParts(from, to, box, all, byIso, isoOf)
  return { all, byIso, isoOf }
}

/**
 * Natural Earth draws some places with the country that controls them. The app follows
 * internationally recognised borders, so those pieces are moved to their country:
 * Crimea (with Sevastopol) is drawn as part of Russia, but recognised as Ukraine (UN GA 68/262).
 */
const RECOGNISED: [string, string, Bounds][] = [
  [
    'RUS',
    'UKR',
    [
      [32.3, 44.3],
      [36.8, 46.2],
    ],
  ],
]

function moveParts(from: string, to: string, [[w, s], [e, n]]: Bounds, all: Shape[], byIso: Map<string, Shape>, isoOf: Map<Shape, string>) {
  const a = byIso.get(from)
  const b = byIso.get(to)
  if (!a || !b || a.geometry.type !== 'MultiPolygon') return
  const inside = (p: Polygon['coordinates']) => {
    const [lon, lat] = geoCentroid({ type: 'Polygon', coordinates: p })
    return lon >= w && lon <= e && lat >= s && lat <= n
  }
  const moving = a.geometry.coordinates.filter(inside)
  if (!moving.length) return
  const bPolys = b.geometry.type === 'Polygon' ? [b.geometry.coordinates] : b.geometry.coordinates
  const newA: Shape = { ...a, geometry: { type: 'MultiPolygon', coordinates: a.geometry.coordinates.filter((p) => !inside(p)) } }
  const newB: Shape = { ...b, geometry: { type: 'MultiPolygon', coordinates: [...bPolys, ...moving] } }
  for (const [old, next, iso] of [
    [a, newA, from],
    [b, newB, to],
  ] as const) {
    all[all.indexOf(old)] = next
    byIso.set(iso, next)
    isoOf.delete(old)
    isoOf.set(next, iso)
  }
}

/**
 * The "main" part of a country, so overseas territories don't wreck the zoom
 * (France → mainland + Corsica, not French Guiana). With `override` bounds, keeps the
 * polygons whose centre lies inside them; otherwise keeps polygons near the largest one.
 */
/** `places` (cities, pins) keep the pieces they lie on, even far from the main one (Kuala Lumpur, off Borneo). */
export function mainPart(shape: Shape, override?: Bounds, places: [number, number][] = []): Shape {
  if (shape.geometry.type !== 'MultiPolygon') return shape
  const polys = shape.geometry.coordinates.map((coordinates) => ({ type: 'Polygon' as const, coordinates }))
  let keep: typeof polys
  if (override) {
    const [[w, s], [e, n]] = override
    keep = polys.filter((p) => {
      const [lon, lat] = geoCentroid(p)
      return lon >= w && lon <= e && lat >= s && lat <= n
    })
  } else {
    const largest = polys.reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a))
    const [[w, s], [e, n]] = geoBounds(largest)
    const padLon = Math.max(3, (e - w) * 0.6)
    const padLat = Math.max(3, (n - s) * 0.6)
    keep = polys.filter((p) => {
      const [lon, lat] = geoCentroid(p)
      return lon >= w - padLon && lon <= e + padLon && lat >= s - padLat && lat <= n + padLat
    })
  }
  if (!override)
    for (const point of places) {
      const home = polys.find((p) => geoContains(p, point)) ?? polys.reduce((a, b) => (geoDistance(geoCentroid(b), point) < geoDistance(geoCentroid(a), point) ? b : a))
      if (!keep.includes(home)) keep.push(home)
    }
  if (!keep.length) return shape
  return { ...shape, geometry: { type: 'MultiPolygon', coordinates: keep.map((p) => p.coordinates) } }
}

/** Detailed (10m) outlines of small countries, made by scripts/build-maps.ts. */
let small: Promise<Map<string, Shape>> | null = null
export function loadSmallShapes(): Promise<Map<string, Shape>> {
  small ??= import('./small-10m.json').then((m) => {
    const fc = m.default as unknown as FeatureCollection<Polygon | MultiPolygon, { name: string }>
    return new Map(fc.features.map((f) => [String(f.id), rewind(f)]))
  })
  return small
}

/**
 * d3 reads a ring's direction to know which side is "inside". If a tiny polygon comes out
 * the wrong way round, it would mean "the whole Earth except this island": flip it back.
 */
function rewind(f: Shape): Shape {
  const fix = (rings: Polygon['coordinates']) =>
    geoArea({ type: 'Polygon', coordinates: rings }) > 2 * Math.PI ? rings.map((r) => [...r].reverse()) : rings
  const g = f.geometry
  const geometry =
    g.type === 'Polygon'
      ? { ...g, coordinates: fix(g.coordinates) }
      : { ...g, coordinates: g.coordinates.map(fix) }
  return { ...f, geometry } as Shape
}

/** Split a shape into its separate polygons (islands). */
export function polygonsOf(shape: Shape): Polygon[] {
  return shape.geometry.type === 'Polygon'
    ? [shape.geometry]
    : shape.geometry.coordinates.map((coordinates) => ({ type: 'Polygon', coordinates }))
}

/** The best outline we have for one country: detailed for small countries, else 50m. */
export async function loadBestShape(iso3: string): Promise<Shape | null> {
  const [smallShapes, atlas] = await Promise.all([loadSmallShapes(), loadAtlas('50m')])
  return smallShapes.get(iso3) ?? atlas.byIso.get(iso3) ?? null
}

// ---------------------------------------------------------------------------
// The world map projection, fixed size, shared by every world map in the app.

export const WORLD_W = 1000
export const WORLD_H = 470

let worldProjection: GeoProjection | null = null
export function getWorldProjection(atlas110: Atlas): GeoProjection {
  if (!worldProjection) {
    const land: FeatureCollection = { type: 'FeatureCollection', features: atlas110.all }
    worldProjection = geoNaturalEarth1().fitExtent(
      [
        [4, 4],
        [WORLD_W - 4, WORLD_H - 4],
      ],
      land,
    )
  }
  return worldProjection
}

/** SVG path strings for every shape, per resolution, built once. */
const pathCache = new Map<Resolution, Map<Shape, string>>()
export function worldPaths(res: Resolution, atlas: Atlas, projection: GeoProjection): Map<Shape, string> {
  let paths = pathCache.get(res)
  if (!paths) {
    const path = geoPath(projection)
    paths = new Map(atlas.all.map((s) => [s, path(s) ?? '']))
    pathCache.set(res, paths)
  }
  return paths
}

export const centreOf = (iso3: string): [number, number] | null => {
  const e = countryIndex.find((x) => x.iso3 === iso3)
  return e ? [e.lon, e.lat] : null
}
