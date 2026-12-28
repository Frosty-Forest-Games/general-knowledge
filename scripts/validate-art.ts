// Checks the Art section. Part of npm run data:check; on its own: node scripts/validate-art.ts [vermeer delft …]
import { existsSync, readFileSync, statSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import type { z } from 'zod'
import { Artist, Compare, Group, type ArtIndex, type Painting } from '../src/categories/art/schema.ts'
import { FREE_LICENSES } from '../src/categories/countries/schema.ts'
import { ART, ids, MEDIA, read } from './art-files.ts'
import { checkSources } from './source-check.ts'

type Report = (id: string, msg: string) => void
const words = (s: string) => s.split(/\s+/).filter(Boolean).length
/** All years in a date; the end of "1909–26" counts as 1926. */
const years = (s: string) => [...s.matchAll(/\b(1\d{3})(?:–(\d{2}))?\b/g)].flatMap((m) => [+m[1], ...(m[2] ? [+(m[1].slice(0, 2) + m[2])] : [])])
const WORKING_NOTE = /not checked|could not be|\bfree[- ]licen[cs]|\b(we|I) (found|could|did not|have not|couldn)\b|\b(TODO|FIXME|TEST)\b/

function* texts(node: any, path = ''): Generator<{ text: string; path: string }> {
  if (typeof node === 'string') yield { text: node, path }
  else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) if (k !== 'img') yield* texts(v, path ? `${path}.${k}` : k)
}

export function checkArt(err: Report, warn: Report, only: string[] = []) {
  const parse = <T extends z.ZodType>(schema: T, id: string, path: string): z.infer<T> | null => {
    const r = schema.safeParse(read(path))
    if (r.success) return r.data
    for (const i of r.error.issues) err(id, `${i.path.join('.') || '(file)'} — ${i.message}`)
    return null
  }
  const artists = ids('artists').flatMap((id) => parse(Artist, id, `artists/${id}.json`) ?? [])
  const groups = ids('groups').flatMap((id) => parse(Group, id, `groups/${id}.json`) ?? [])
  const compare = existsSync(new URL('compare.json', ART)) ? parse(Compare, 'compare', 'compare.json') : null
  const paintings = new Map<string, Painting>()
  const known = { artist: new Set(artists.map((a) => a.id)), group: new Set(groups.map((g) => g.id)) }
  const commons = new Set<string>()
  for (const a of artists)
    for (const p of a.paintings) {
      if (paintings.has(p.id)) err(a.id, `painting id ${p.id} is used twice`)
      if (!p.img === !p.textOnly) err(a.id, `${p.id}: needs a picture, or textOnly: true and no picture`)
      paintings.set(p.id, p)
      if (!p.img) continue
      if (!p.img.commons === !p.img.museum) err(a.id, `${p.id}: needs either commons or museum`)
      if (p.img.commons && commons.has(p.img.commons)) err(a.id, `${p.img.commons} is used twice`)
      if (p.img.commons) commons.add(p.img.commons)
    }
  const painting = (id: string, from: string) => !!paintings.get(id)?.img || err(from, `there is no painting "${id}" with a picture`)
  const school = (id: string, from: string) => known.group.has(id) || warn(from, `school "${id}" has no page yet`)

  for (const a of artists) {
    if (existsSync(new URL(`groups/${a.id}.json`, ART))) err(a.id, 'an artist and a group have the same id')
    const y = years(a.years)
    if (!y.includes(a.born) || !y.includes(a.died)) err(a.id, `born/died (${a.born}, ${a.died}) are not the years in "${a.years}"`)
    a.schools.forEach((s) => school(s, a.id))
    if (a.paintings.length && !a.paintings.some((p) => p.id === a.face)) err(a.id, 'face must be one of the artist’s own paintings')
    if (!a.paintings.length && !a.elsewhere) err(a.id, 'needs paintings, or `elsewhere` with the reason and links')
    for (const s of a.signs)
      if ('painting' in s) painting(s.painting, a.id)
      else if (a.paintings.length) err(a.id, `sign "${s.label}" needs a painting and a mark`)
    for (const p of a.people) if (p.id && !known.artist.has(p.id)) warn(a.id, `${p.name}: "${p.id}" has no page yet`)
    if (a.say && !(/[A-Z]{2}/.test(a.say.simpleEn) && /\u0301/.test(a.say.simpleRu))) err(a.id, 'say: the stressed syllable needs CAPS in English and an accent in Russian')
    for (const p of a.paintings) {
      const d = years(p.date)
      if (d.length && !(p.from >= Math.min(...d) - 5 && p.to <= Math.max(...d) + 5)) err(a.id, `${p.id}: from/to (${p.from}–${p.to}) don't fit the date "${p.date}"`)
      if (p.from > p.to || p.from < a.born + 10 || p.to > a.died + 1) err(a.id, `${p.id}: impossible date ${p.from}–${p.to}`)
      p.schools?.forEach((s) => school(s, a.id))
      const cm = p.size.match(/([\d.]+) × ([\d.]+) cm/)
      if (!cm) err(a.id, `${p.id}: size must be "44.5 × 39 cm" (height × width)`)
      for (const t of p.about) if (words(t) > 110) warn(a.id, `${p.id}: a paragraph of ${words(t)} words`)
      if (!p.img) continue
      const file = p.img.small && new URL(p.img.small, MEDIA)
      if (!file || !existsSync(file)) {
        err(a.id, `${p.id}: picture not fetched (npm run art:media -- ${a.id})`)
        continue
      }
      if (statSync(file).size > 56_000) warn(a.id, `${p.id}: small version is over 56 KB`)
      if (p.img.museum ? !/^CC BY-NC/.test(p.img.license) || !existsSync(new URL(p.img.large.url, MEDIA)) : !FREE_LICENSES.test(p.img.license)) err(a.id, `${p.id}: "${p.img.license}" is not a free licence (or the museum's large picture is missing)`)
      if (p.img.cut && !existsSync(new URL(p.img.large.url, MEDIA))) err(a.id, `${p.id}: the large picture is missing`)
      // The picture must have the painting's proportions: otherwise it shows a frame, a detail, or another version.
      if (cm) {
        const off = p.img.width / p.img.height / (Number(cm[2]) / Number(cm[1]))
        if (off > 1.07 || off < 0.93) warn(a.id, `${p.id}: the picture's proportions differ by ${Math.round(Math.abs(off - 1) * 100)}% from the size (frame, detail or height and width swapped?)`)
      }
    }
  }
  for (const g of groups) {
    if (g.kind === 'school' && !known.group.has(g.parent ?? '')) err(g.id, `parent "${g.parent}" has no page`)
    for (const s of g.signs) painting(s.painting, g.id)
    for (const a of g.artists) if (!known.artist.has(a.id)) err(g.id, `there is no artist "${a.id}"`)
    if (g.kind === 'school' || !groups.some((x) => x.parent === g.id))
      for (const a of artists) if (a.schools.includes(g.id) !== g.artists.some((x) => x.id === a.id)) err(g.id, `${a.id}: the school's page and the artist's page don't agree`)
  }
  for (const s of compare?.sets ?? []) s.paintings.forEach((p) => painting(p.id, 'compare'))
  for (const c of compare?.confused ?? []) for (const r of c.rounds) for (const [who, id] of [[c.a, r.a], [c.b, r.b]]) if (painting(id, 'compare') === true && !artists.find((a) => a.id === who)?.paintings.some((p) => p.id === id)) err('compare', `${id} is not by ${who}`)

  // The country pages' link to this section (src/categories/art/countries.ts).
  const linked = readFileSync(new URL('../countries.ts', ART), 'utf8').match(/ART_COUNTRIES = \[(.*?)\]/)![1]
  const mine = [...new Set(artists.flatMap((a) => (a.paintings.length ? a.paintings.flatMap((p) => p.countries ?? [a.country, ...(a.also ?? [])]) : [])))]
  if (mine.length !== linked.split(',').length || !mine.every((c) => linked.includes(c))) err('countries.ts', `ART_COUNTRIES must be ${mine.join(', ')}`)
  const index = read<ArtIndex>('index.json')
  if (index.paintings.length + index.textOnly.length !== paintings.size || index.artists.length !== artists.length || index.groups.length !== groups.length || index.paintings.some((p) => paintings.get(p.id)?.img?.small !== p.small || paintings.get(p.id)?.title !== p.title)) err('index.json', 'out of date: npm run art:index')

  const all = [...ids('groups'), ...ids('artists'), ...(compare ? ['compare'] : [])]
  for (const id of all.filter((x) => !only.length || only.includes(x))) {
    const r = checkSources(id)
    for (const m of r.missing) err(id, `no complete source: ${m}`)
    for (const f of r.faults) err(id, f)
  }
  for (const [id, data] of [...artists.map((a) => [a.id, a] as const), ...groups.map((g) => [g.id, g] as const), ['compare', compare] as const])
    for (const { text, path } of texts(data)) if (WORKING_NOTE.test(text)) err(id, `${path}: working note in the text: "${text.match(WORKING_NOTE)![0]}"`)
  return { artists: artists.length, paintings: paintings.size }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let errors = 0
  const only = process.argv.slice(2)
  const mine = (id: string) => !only.length || only.includes(id)
  const n = checkArt(
    (id, m) => mine(id) && (errors++, console.log(`  ✗ ${id}: ${m}`)),
    (id, m) => mine(id) && console.log(`  ! ${id}: ${m}`),
    only,
  )
  console.log(`Checked the Art section (${n.artists} artists, ${n.paintings} paintings${only.length ? `; only ${only.join(', ')}` : ''}): ${errors} errors.`)
  if (errors) process.exit(1)
}
