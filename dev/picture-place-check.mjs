/**
 * Compares where our place pictures were taken (the coordinates on their Commons page) with where they should be:
 * cities and wonders with the pin (more than 40 km apart is a hit), nature pictures with the country's outline.
 * Run from the project folder:  node dev/picture-place-check.mjs [ISO3 …]   (all countries: about two minutes)
 * A hit is a hint, not a proof: large parks, long rivers and wrong coordinates on Commons also show up. Open the picture's page before changing anything.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { geoContains, geoDistance } from 'd3-geo'
import { feature } from 'topojson-client'
const D = 'src/categories/countries/data/'
const only = process.argv.slice(2)
const index = JSON.parse(readFileSync(D + 'index.json', 'utf8'))
const topo = JSON.parse(readFileSync('node_modules/world-atlas/countries-50m.json', 'utf8'))
const shapes = feature(topo, topo.objects.countries).features
const nameOf = (p) => shapes.find((s) => geoContains(s, p))?.properties.name ?? 'sea'
const want = []
for (const f of readdirSync(D).filter((n) => /^[A-Z]{3}\.json$/.test(n))) {
  const c = JSON.parse(readFileSync(D + f, 'utf8'))
  if (only.length && !only.includes(c.iso3)) continue
  const add = (path, o) => {
    for (const m of [o?.image, ...(o?.media ?? [])]) if (m?.commons) want.push({ iso: c.iso3, path, file: m.commons.replace(/_/g, ' '), pin: o.lat != null ? [o.lon, o.lat] : null })
  }
  for (const k of ['capitals', 'largestCities', 'wonders']) (c[k] ?? []).forEach((o, i) => add(`${k}.${i}`, o))
  for (const [k, o] of Object.entries(c.nature ?? {})) add(`nature.${k}`, o)
}
const files = [...new Set(want.map((w) => w.file))]
const at = new Map()
const ua = 'GeneralKnowledgeApp/1.0 (https://frosty-forest-games.github.io/general-knowledge/; non-commercial learning app; picture places)'
for (let i = 0; i < files.length; i += 50) {
  const body = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', prop: 'coordinates', colimit: '500', coprimary: 'all', titles: files.slice(i, i + 50).join('|') })
  for (;;) {
    const r = await fetch('https://commons.wikimedia.org/w/api.php', { method: 'POST', body, headers: { 'User-Agent': ua } })
    if (r.status === 429) {
      await new Promise((ok) => setTimeout(ok, (Number(r.headers.get('retry-after')) || 60) * 1000 + 5000))
      continue
    }
    const q = (await r.json()).query
    const back = new Map((q.normalized ?? []).map((n) => [n.to, n.from]))
    for (const p of q.pages) if (p.coordinates) at.set(back.get(p.title) ?? p.title, p.coordinates.map((x) => [x.lon, x.lat]))
    break
  }
  await new Promise((ok) => setTimeout(ok, 1000))
}
let hits = 0
for (const w of want) {
  const spots = at.get(w.file)
  if (!spots) continue
  let why = ''
  if (w.pin) {
    const km = Math.min(...spots.map((s) => geoDistance(s, w.pin) * 6371))
    if (km > 40) why = `${Math.round(km)} km from the pin, in ${nameOf(spots[0])}`
  } else {
    const code = index.find((e) => e.iso3 === w.iso)?.numericCode
    const own = shapes.find((s) => String(s.id) === code)
    if (own && !spots.some((s) => geoContains(own, s))) why = `outside the country, in ${nameOf(spots[0])}`
  }
  if (why) hits++, console.log(w.iso, w.path, w.file, '|', why)
}
console.log(`${want.length} place pictures, ${at.size} with a location, ${hits} to look at`)
