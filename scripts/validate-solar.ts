// Checks the pages of the Solar System category. Part of npm run data:check (scripts/validate-data.ts);
// on its own: node scripts/validate-solar.ts
import { existsSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { Body, Dwarfs, SolarIndex } from '../src/categories/solar-system/schema.ts'
import { FREE_LICENSES } from '../src/categories/countries/schema.ts'
import { ruleFor } from './media-rules.ts'
import { pageOf, solarIds } from './pages.ts'
import { checkSources } from './source-check.ts'

type Report = (id: string, msg: string) => void
/** Compare puts these rows of two planets side by side, so every planet's page has them under these names. */
const KEYS = ['Type', 'Diameter', 'Distance from the Sun', 'Day', 'Year', 'Temperature', 'Moons']
const SIZES = ['Mass', 'Gravity']
const words = (s: string) => s.split(/\s+/).filter(Boolean).length
const WORKING_NOTE = /not checked|could not be checked|\bfree[- ]licen[cs]|\b(we|I) (found|could|did not|have not|couldn)\b|\b(TODO|FIXME)\b/

function* nodes(node: any, path: string[] = []): Generator<{ node: any; path: string[] }> {
  yield { node, path }
  if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) yield* nodes(v, [...path, k])
}

export async function checkSolar(err: Report, warn: Report) {
  const index = SolarIndex.parse(JSON.parse(readFileSync(pageOf('index').data[0].url, 'utf8')))
  const ids = new Set(index.map((e) => e.id))
  if (ids.size !== index.length) err('index', 'an id is used twice')
  for (const e of index) if (e.of && !ids.has(e.of)) err('index', `${e.id}: "of" names an unknown planet`)

  const pages = solarIds()
  for (const id of pages) {
    const page = pageOf(id)
    const raw = JSON.parse(readFileSync(page.data[0].url, 'utf8'))
    if (id === 'dwarfs') {
      const parsed = Dwarfs.safeParse(raw)
      if (!parsed.success) {
        for (const i of parsed.error.issues) err(id, `${i.path.join('.') || '(file)'} — ${i.message}`)
        continue
      }
      const listed = index.filter((e) => e.kind === 'dwarf')
      for (const e of listed)
        if (!parsed.data.cards.some((c) => c.id === e.id && c.name.en === e.en && c.name.ru === e.ru))
          err(id, `${e.id} of index.json has no card, or another name there`)
      if (parsed.data.cards.length !== listed.length) err(id, 'the cards and the dwarf planets in index.json differ')
    } else if (id !== 'index') {
      const parsed = Body.safeParse(raw)
      if (!parsed.success) {
        for (const i of parsed.error.issues) err(id, `${i.path.join('.') || '(file)'} — ${i.message}`)
        continue
      }
      const b = parsed.data
      const entry = index.find((e) => e.id === id)
      if (b.id !== id) err(id, `id "${b.id}" doesn't match the file name`)
      if (!entry) err(id, 'not in index.json')
      else {
        if (entry.en !== b.names.en || entry.ru !== b.names.ru || entry.kind !== b.kind) err(id, 'name or kind differs from index.json')
        if (entry.diameterKm !== b.numbers.diameterKm) err(id, `diameter ${b.numbers.diameterKm} differs from index.json (${entry.diameterKm})`)
      }
      if (b.kind === 'planet') {
        for (const k of KEYS) if (!b.keys.some((r) => r.label === k)) err(id, `keys: no row "${k}" (Compare needs it)`)
        for (const k of SIZES) if (!b.size.rows?.some((r) => r.label === k)) err(id, `size: no row "${k}" (Compare needs it)`)
      }
      const other = b.moons?.others?.list ?? []
      if (new Set(other.map((m) => m.name)).size !== other.length) err(id, 'a moon is twice in the list of other moons')
      for (const m of b.moons?.cards ?? []) if (other.some((o) => o.name === m.name.en)) err(id, `moon ${m.name.en} has a card and is in the list as well`)
      const pagesOfMoons = index.filter((e) => e.of === id && !b.moons?.cards.some((m) => m.id === e.id) && pages.includes(e.id)).length
      if (b.numbers.moons && b.moons?.others && b.moons.cards.length + other.length + pagesOfMoons !== b.numbers.moons)
        err(id, `${b.numbers.moons} moons, but the cards and the list have ${b.moons.cards.length + other.length}`)
      for (const m of b.moons?.cards ?? [])
        if (!index.some((e) => e.id === m.id && e.of === id && e.ru === m.name.ru))
          err(id, `moon ${m.id} is not in index.json under ${id}, or has another name there`)
      b.inside.layers.forEach(
        (l, i) => i && l.outerKm <= b.inside.layers[i - 1].outerKm && err(id, `inside: layer "${l.name}" must reach further out than the one before`),
      )
      const top = b.inside.layers.at(-1)!.outerKm
      if (Math.abs(top - b.numbers.diameterKm / 2) > 0.02 * top)
        err(id, `inside: the outermost layer ends at ${top} km, but the radius is ${b.numbers.diameterKm / 2} km`)
      for (const p of [...(b.landings?.sites ?? []), ...(b.seas?.list ?? [])])
        if (Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180) err(id, `impossible position ${p.lat}, ${p.lon}`)
      // The missions stand in date order ("19 October 2016", "July 1969", "1976–1982": the first date counts).
      let before = -Infinity
      for (const m of b.missions.list) {
        const d = m.date.match(/(?:(?:(\d{1,2})\D*? )?(January|February|March|April|May|June|July|August|September|October|November|December) )?.*?(\d{4})/)
        if (!d) {
          err(id, `mission ${m.name}: no year in "${m.date}"`)
          continue
        }
        const month = d[2] ? new Date(`${d[2]} 1, 2000`).getMonth() : null
        const at = Date.UTC(+d[3], month ?? 0, +(d[1] ?? 1))
        // Only a year or a month is given: it fits anywhere in that year or month.
        const latest = d[1] ? at : month === null ? Date.UTC(+d[3], 11, 31) : Date.UTC(+d[3], month + 1, 0)
        if (latest < before) err(id, `mission ${m.name} (${m.date}) is not in date order`)
        before = Math.max(before, at)
      }
      if (words(b.hook) > 40) warn(id, `hook is ${words(b.hook)} words`)
      if (b.actually.some((a) => words(a.truth) > 90)) warn(id, 'an "Actually…" answer is over 90 words (two or three sentences)')
    }

    // Pictures: downloaded, freely licensed, used once, within the size rules. Every one needs a caption.
    const used = new Set<string>()
    for (const { node: m, path } of nodes(raw)) {
      const where = path.join('.')
      if (typeof m === 'string' && WORKING_NOTE.test(m)) err(id, `${where}: working note in the text: "${m.match(WORKING_NOTE)![0]}"`)
      if (m && typeof m === 'object' && 'simpleEn' in m) {
        if (!/[A-Z]{2}/.test(m.simpleEn)) err(id, `${where}: "${m.simpleEn}" has no CAPS stressed syllable`)
        if (!/\u0301/.test(m.simpleRu)) err(id, `${where}: "${m.simpleRu}" has no stress mark`)
      }
      if (!m || typeof m !== 'object' || !('commons' in m)) continue
      if (!m.file || !existsSync(new URL(m.file, page.mediaBase))) {
        err(id, `${where}: picture not downloaded (npm run data:media -- ${id})`)
        continue
      }
      if (!m.license || !m.source) err(id, `${where}: no licence or source`)
      else if (!FREE_LICENSES.test(m.license)) err(id, `${where}: licence "${m.license}" is not a free licence`)
      if ((m.author ?? '').length > 80 || /^https?:/.test(m.author ?? '')) warn(id, `${where}: author looks messy: write the real name by hand`)
      if (!m.title && !path.includes('portrait')) err(id, `${where}: a photo needs a caption (title)`)
      if (used.has(m.commons)) err(id, `${m.commons} is used twice`)
      used.add(m.commons)
      const { width = 0, height = 0 } = await sharp(new URL(m.file, page.mediaBase).pathname).metadata()
      if (m.file.endsWith('.webp') && Math.max(width, height) > ruleFor(path).px) warn(id, `${m.file} is over its size limit (npm run data:shrink -- ${id})`)
      if (m.thumb?.endsWith('.webp') && !existsSync(new URL(m.thumb, page.mediaBase))) err(id, `${where}: small version missing`)
    }

    // The fact rules: no exceptions here, this category has no old gaps.
    const r = checkSources(id)
    for (const m of r.missing) err(id, `no complete source: ${m}`)
    for (const f of r.faults) err(id, f)
  }
  return pages.length
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let errors = 0
  const n = await checkSolar(
    (id, m) => (errors++, console.log(`  ✗ ${id}: ${m}`)),
    (id, m) => console.log(`  ! ${id}: ${m}`),
  )
  console.log(`Checked ${n} Solar System files: ${errors} errors.`)
  if (errors) process.exit(1)
}
