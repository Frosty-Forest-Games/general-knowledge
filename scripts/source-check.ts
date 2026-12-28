// The fact rules (CLAUDE.md): every fact in a country's files needs a complete source in its source log,
// dev/sources/{ISO3}.json: the link, the page's own words (quote), the day it was checked, an accepted site
// (scripts/source-sites.json), and somebody who found the quote on the page: the script ("seen") or a reader ("read").
// Format: "The source log" in dev/COUNTRY-BRIEF.md.
// Used by the validator; on its own: node scripts/source-check.ts KEN ETH   (lists every fact without a source)
import { readFileSync, existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { pageOf } from './pages.ts'
import { TERRITORIES } from '../src/maps/territories.ts'

const SITES: Record<string, { type: string; name?: string; state?: string; onlyLasting?: boolean }> = JSON.parse(
  readFileSync(new URL('source-sites.json', import.meta.url), 'utf8'),
)
/** What is known about a website, or undefined. An archived page counts as the page it is a copy of. */
export function siteOf(url: string) {
  const inner = url.match(/^https?:\/\/web\.archive\.org\/web\/[^/]+\/(https?:\/\/.+)/)?.[1] ?? url
  const u = URL.canParse(inner) ? new URL(inner) : undefined
  const parts = u?.hostname.replace(/^www\./, '').split('.') ?? []
  // A host that anyone can put files on: only one publisher's folder is accepted ("host/folder").
  const folder = SITES[`${parts.join('.')}/${u?.pathname.split('/')[1]}`]
  if (folder) return folder
  for (let i = 0; i < parts.length - 1; i++) {
    const s = SITES[parts.slice(i).join('.')]
    if (s) return s
  }
}

// Filled in by scripts, copied from a checked list, or not a claim.
const SKIP = new Set(
  'file thumb width height license licenseUrl source author commons audio audioBy audioFile icon rank type natural lang symbol id stressUnknown'.split(' '),
)
const SKIP_TOP = new Set('type iso2 iso3 numericCode region continent speechLang sources seaNeighbours mapBounds'.split(' '))
/** Solar System: our own headings and the kind of a page. */
const SKIP_SOLAR = new Set(['label', 'kind', 'of'])
/** Art: links between pages, places on a picture, and the sorting copy of a date (compared with the date by scripts/validate-art.ts). */
const SKIP_ART = new Set('textOnly label id kind parent from to born died sort country schools genres subjects face painting artist tie x y img museum cut url also countries'.split(' '))
/** Timeline: our own sorting and choices, and links between pages. */
const SKIP_TIMELINE = new Set('year kind region country highlight major form people of wikis fame approx bornApprox label'.split(' '))
const PHONETIC = new Set(['simpleEn', 'simpleRu', 'ipa', 'say'])
const PIN = /^https:\/\/([a-z-]+\.)?(wikipedia|openstreetmap|wikidata)\.org\//
const WEB = /^https?:\/\/[^\s/]+\.[^\s]+/
const DAY = /^20\d\d-\d\d-\d\d$/

export type Source = { name?: string; url: string; quote?: string; checked?: string; seen?: string; read?: string; ai?: boolean }
export type Entry = {
  paths?: string[]
  covers?: string
  says?: string
  sources?: (string | Source)[]
  rule?: string
  calc?: string
  doubtful?: string
}
// The archived CIA World Factbook is only for facts that don't change.
const CHANGES = /^(population|exports|economySummary|recent|gov:|internet)|\.(population|year)$/

/** What a source still lacks under the fact rules, or null when it is complete. */
export function lacks(s: string | Source, paths: string[] = []): string | null {
  if (typeof s === 'string') return `only a link, no quote (${s})`
  if (!WEB.test(s.url ?? '')) return 'no web address'
  const site = siteOf(s.url)
  if (!site) return `${s.url} is not in scripts/source-sites.json`
  if (site.type === 'no') return `not an accepted source: ${s.url}`
  if (site.onlyLasting && paths.some((p) => CHANGES.test(p))) return `the CIA World Factbook is only for facts that don't change: ${s.url}`
  if (s.ai) return `the page carries a notice that its text is (partly) written by AI: ${s.url}`
  if (!s.quote?.trim()) return `no quote from ${s.url}`
  if (!s.name) return `no source name yet: run npm run data:verify (${s.url})`
  if (!DAY.test(s.checked ?? '')) return `"checked" must be the day the page was read (2026-12-25): ${s.url}`
  if (!DAY.test(s.seen ?? s.read ?? '')) return `the quote has not been found on the page: ${s.url}`
  return null
}
type Leaf = { path: string; value: unknown }

function* leaves(node: any, path: string, top: boolean, skip = SKIP_TOP): Generator<Leaf> {
  if (Array.isArray(node)) for (let i = 0; i < node.length; i++) yield* leaves(node[i], path ? `${path}.${i}` : String(i), false, skip)
  else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node))
      if (!SKIP.has(k) && !((top || skip !== SKIP_TOP) && skip.has(k)) && !(skip === SKIP_ART && /^[ab]$/.test(k) && typeof v === 'string')) yield* leaves(v, path && !path.endsWith(':') ? `${path}.${k}` : path + k, false, skip)
  } else if (node !== null && node !== undefined && node !== '' && node !== false) yield { path, value: node }
}

/** Sentences of a text; abbreviations and initials ("St. Peter", "J. S. Bach") do not end one. */
const sentences = (s: string) =>
  s
    .replace(/\b(St|Dr|Mt|Mr|Mrs|No|c|ca|[A-Z])\. /g, '$1.\u00a0')
    .split(/(?<=[.!?]["'”’)]?)\s+(?=["'“‘(]?[\p{Lu}\d])/u)
    .map((x) => x.replace(/\u00a0/g, ' ').trim())
    .filter(Boolean)
const isText = (v: unknown): v is string => typeof v === 'string' && v.split(/\s+/).length > 8
const last = (p: string) => p.split(/[.:]/).at(-1)!

/** Everything wrong with the source log of a country, of a Solar System page ("mars"), or of the territories on the maps ("territories"): facts without a source first, then faulty entries. */
export function checkSources(iso: string) {
  const all: Leaf[] = []
  if (iso === 'territories') all.push(...TERRITORIES.flatMap((t) => [...leaves({ ru: t.ru, status: t.status, about: t.about }, t.en, false)]))
  const page = pageOf(iso)
  for (const { prefix, url } of page.data) all.push(...leaves(JSON.parse(readFileSync(url, 'utf8')), prefix, true, page.category === 'countries' ? SKIP_TOP : page.category === 'art' ? SKIP_ART : page.category === 'timeline' ? SKIP_TIMELINE : SKIP_SOLAR))
  // `note: "calculated"` beside a number is our own label, not a claim.
  const facts = all.filter((l) => l.path !== 'gov:checked' && l.value !== 'calculated')
  const url = page.log
  const log: Entry[] = existsSync(url) ? JSON.parse(readFileSync(url, 'utf8')) : []
  const faults: string[] = []
  const byPath = new Map<string, Entry[]>()

  log.forEach((e, n) => {
    const where = `source log, entry ${n} (${(e.paths ?? []).join(', ').slice(0, 60)})`
    const before = faults.length
    if (!e.paths?.length || !e.says) faults.push(`${where}: needs "paths" and "says"`)
    if (!e.sources?.length) faults.push(`${where}: needs "sources"`)
    for (const s of e.sources ?? []) {
      const why = lacks(s, e.paths)
      if (why) faults.push(`${where}: ${why}`)
    }
    if (e.calc && e.covers && !/calculated/i.test(e.covers)) faults.push(`${where}: our own calculation must say "calculated" in the text`)
    if (e.rule && e.paths?.some((p) => !PHONETIC.has(last(p)))) faults.push(`${where}: "rule" is only for pronunciations`)
    const good = faults.length === before
    for (const p of e.paths ?? []) {
      const leaf = facts.find((l) => l.path === p)
      if (!leaf) faults.push(`${where}: ${p} is not a single fact in the files`)
      else if (e.covers && !String(leaf.value).includes(e.covers)) faults.push(`${where}: the text at ${p} no longer says "${e.covers.slice(0, 60)}"`)
      else if (/^(lat|lon)$/.test(last(p)) && !e.sources?.some((s) => PIN.test(typeof s === 'string' ? s : s.url)))
        faults.push(`${where}: a map pin must come from Wikipedia, Wikidata or OpenStreetMap`)
      else if (good) byPath.set(p, [...(byPath.get(p) ?? []), e])
    }
  })

  const missing: string[] = []
  for (const { path, value } of facts) {
    if (last(path) === 'asOf') continue // the day of our own reading
    const entries = byPath.get(path) ?? []
    if (!entries.length) missing.push(path)
    else if (isText(value)) {
      // Every sentence needs its own entry: "covers" quotes the words it supports.
      let from = 0
      for (const s of sentences(value)) {
        const start = value.indexOf(s, from)
        const end = start + s.length
        from = end
        const covered = entries.some((e) => {
          const at = e.covers ? value.indexOf(e.covers) : -1
          return at >= 0 && at < end && at + e.covers!.length > start
        })
        if (!covered) missing.push(`${path}: "${s.slice(0, 90)}"`)
      }
    } else if (
      typeof value === 'number' &&
      value >= 1000 &&
      !entries.some((e) => (e.says! + JSON.stringify(e.sources)).replace(/[\s,.\u00a0\u202f']/g, '').includes(String(value).replace('.', '')))
    ) {
      missing.push(`${path}: ${value} is not in what the source is said to state`)
    }
  }
  return { facts: facts.length, hasLog: log.length > 0, missing, faults, doubtful: log.filter((e) => e.doubtful).length }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let bad = 0
  for (const iso of process.argv.slice(2)) {
    const r = checkSources(iso)
    for (const m of r.missing) console.log(`  no source: ${m}`)
    for (const f of r.faults) console.log(`  ${f}`)
    console.log(`${iso}: ${r.facts} facts, ${r.missing.length} without a source, ${r.faults.length} faulty entries, ${r.doubtful} where sources disagree`)
    bad += r.missing.length + r.faults.length
  }
  console.log(bad ? `${bad} problems` : 'OK')
  if (bad) process.exit(1)
}
