// Extracts detailed (10m) outlines for small countries, where the 50m shapes are too
// rough (Vatican, Malta, Singapore…) or missing (Tuvalu). Run: node scripts/build-maps.ts
// Output: src/maps/small-10m.json, used by the country outline maps.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { feature } from 'topojson-client'
import { geoArea } from 'd3-geo'

const require = createRequire(import.meta.url)
const topo = require('world-atlas/countries-10m.json')
const index = JSON.parse(readFileSync(new URL('../src/categories/countries/data/index.json', import.meta.url), 'utf8'))

const MAX_KM2 = 25_000
const EARTH_KM2 = 4 * Math.PI * 6371 ** 2 / (4 * Math.PI) // geoArea returns steradians; × R² gives km²
const byNumeric = new Map<string, string>(index.filter((e: any) => e.numericCode).map((e: any) => [e.numericCode, e.iso3]))
const NAME_TO_ISO: Record<string, string> = { Kosovo: 'XKX' }

const round = (c: any): any => (typeof c[0] === 'number' ? [+c[0].toFixed(4), +c[1].toFixed(4)] : c.map(round))

const fc: any = feature(topo, topo.objects.countries)
// Some codes are shared (Australia and Ashmore & Cartier Is. are both 036): the largest wins.
const largest = new Map<string, any>()
for (const f of fc.features) {
  const iso = byNumeric.get(String(f.id)) ?? NAME_TO_ISO[f.properties.name]
  if (iso && (!largest.has(iso) || geoArea(f) > geoArea(largest.get(iso)))) largest.set(iso, f)
}
const out: any[] = []
for (const [iso, f] of largest) {
  const km2 = geoArea(f) * EARTH_KM2
  if (km2 > MAX_KM2) continue
  out.push({ type: 'Feature', id: iso, properties: { name: f.properties.name }, geometry: { type: f.geometry.type, coordinates: round(f.geometry.coordinates) } })
}
// Hand-picked replacements where Natural Earth's shape is broken (scripts/map-overrides/*.json).
for (const file of readdirSync(new URL('./map-overrides/', import.meta.url))) {
  const iso = file.replace('.json', '')
  const { geometry } = JSON.parse(readFileSync(new URL(`./map-overrides/${file}`, import.meta.url), 'utf8'))
  const i = out.findIndex((f) => f.id === iso)
  const f = { type: 'Feature', id: iso, properties: { name: iso }, geometry }
  if (i >= 0) out[i] = f
  else out.push(f)
}
out.sort((a, b) => a.id.localeCompare(b.id))
const json = JSON.stringify({ type: 'FeatureCollection', features: out })
writeFileSync(new URL('../src/maps/small-10m.json', import.meta.url), json)
const missing = index.filter((e: any) => !out.some((f) => f.id === e.iso3) && !fc.features.some((f: any) => byNumeric.get(String(f.id)) === e.iso3 || NAME_TO_ISO[f.properties.name] === e.iso3))
console.log(`${out.length} small countries, ${(json.length / 1024).toFixed(0)} KB:`, out.map((f) => f.id).join(' '))
console.log('not in 10m at all:', missing.map((e: any) => e.iso3).join(' ') || 'none')
