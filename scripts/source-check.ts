// "No source, no claim" (the first rule in CLAUDE.md): every fact in a country's files needs an entry in its
// source log, dev/sources/{ISO3}.json. Format: "The source log" in dev/COUNTRY-BRIEF.md.
// Used by the validator; on its own: node scripts/source-check.ts KEN ETH   (lists every fact without a source)
import { readFileSync, existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const DATA = new URL('../src/categories/countries/data/', import.meta.url)
const LOGS = new URL('../dev/sources/', import.meta.url)
/** Finished countries from before the rule whose facts still have to be traced to a source. Only ever remove names from it. */
export const BACKLOG = new Set<string>(JSON.parse(readFileSync(new URL('_backlog.json', LOGS), 'utf8')))

// Filled in by scripts, copied from a checked list, or not a claim.
const SKIP = new Set(
  'file thumb width height license licenseUrl source author commons audio audioBy audioFile icon rank type natural lang symbol id stressUnknown'.split(' '),
)
const SKIP_TOP = new Set('type iso2 iso3 numericCode region continent speechLang sources seaNeighbours mapBounds'.split(' '))
const PHONETIC = new Set(['simpleEn', 'simpleRu', 'ipa', 'say'])
const PIN = /^https:\/\/([a-z-]+\.)?(wikipedia|openstreetmap|wikidata)\.org\//
const WEB = /^https?:\/\/[^\s/]+\.[^\s]+/
const DAY = /^20\d\d-\d\d-\d\d$/

type Entry = { paths?: string[]; covers?: string; says?: string; sources?: string[]; opened?: string; rule?: string; doubtful?: string }
type Leaf = { path: string; value: unknown }

function* leaves(node: any, path: string, top: boolean): Generator<Leaf> {
  if (Array.isArray(node)) for (let i = 0; i < node.length; i++) yield* leaves(node[i], `${path}.${i}`, false)
  else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node))
      if (!SKIP.has(k) && !(top && SKIP_TOP.has(k))) yield* leaves(v, path && !path.endsWith(':') ? `${path}.${k}` : path + k, false)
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

/** Everything wrong with a country's source log: facts without a source first, then faulty entries. */
export function checkSources(iso: string) {
  const all: Leaf[] = []
  for (const [prefix, file] of [
    ['', `${iso}.json`],
    ['gov:', `gov/${iso}.json`],
    ['official:', `official/${iso}.json`],
  ]) {
    const url = new URL(file, DATA)
    if (existsSync(url)) all.push(...leaves(JSON.parse(readFileSync(url, 'utf8')), prefix, true))
  }
  const facts = all.filter((l) => l.path !== 'gov:checked')
  const url = new URL(`${iso}.json`, LOGS)
  const log: Entry[] = existsSync(url) ? JSON.parse(readFileSync(url, 'utf8')) : []
  const faults: string[] = []
  const byPath = new Map<string, Entry[]>()

  log.forEach((e, n) => {
    const where = `source log, entry ${n} (${(e.paths ?? []).join(', ').slice(0, 60)})`
    const before = faults.length
    if (!e.paths?.length || !e.says) faults.push(`${where}: needs "paths" and "says"`)
    if (!e.sources?.length || !e.sources.every((s) => WEB.test(s))) faults.push(`${where}: "sources" must be the web addresses of the pages that were read`)
    if (!DAY.test(e.opened ?? '')) faults.push(`${where}: "opened" must be the day the page was opened and read (2026-12-23)`)
    if (e.rule && e.paths?.some((p) => !PHONETIC.has(last(p)))) faults.push(`${where}: "rule" is only for pronunciations`)
    const good = faults.length === before
    for (const p of e.paths ?? []) {
      const leaf = facts.find((l) => l.path === p)
      if (!leaf) faults.push(`${where}: ${p} is not a single fact in the files`)
      else if (e.covers && !String(leaf.value).includes(e.covers)) faults.push(`${where}: the text at ${p} no longer says "${e.covers.slice(0, 60)}"`)
      else if (/^(lat|lon)$/.test(last(p)) && !e.sources?.some((s) => PIN.test(s)))
        faults.push(`${where}: a map pin must come from Wikipedia, Wikidata or OpenStreetMap`)
      else if (good) byPath.set(p, [...(byPath.get(p) ?? []), e])
    }
  })

  const missing: string[] = []
  for (const { path, value } of facts) {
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
      !entries.some((e) => e.says!.replace(/[\s,.\u00a0\u202f']/g, '').includes(String(value).replace('.', '')))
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
