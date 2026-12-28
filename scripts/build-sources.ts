// Makes the source files the app shows (public/sources/{category}/{id}.json, not in git) from the source logs.
// Runs with every build (npm run build, npm run dev). Only complete sources go in: what a fact still lacks is
// for the validator to report. A new category adds its logs to LOGS below; the app's side (src/sources/) is shared.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { lacks, siteOf, type Entry, type Source } from './source-check.ts'
import type { FactSource } from '../src/sources/types.ts'

const LOGS = [
  { category: 'countries', dir: new URL('../dev/sources/', import.meta.url), files: /^([A-Z]{3})\.json$/ },
  { category: 'solar-system', dir: new URL('../dev/sources/solar-system/', import.meta.url), files: /^([a-z-]+)\.json$/ },
  { category: 'art', dir: new URL('../dev/sources/art/', import.meta.url), files: /^([a-z0-9-]+)\.json$/ },
  { category: 'timeline', dir: new URL('../dev/sources/timeline/', import.meta.url), files: /^([a-z0-9-]+)\.json$/ },
]
const OUT = new URL('../public/sources/', import.meta.url)
const ENGLISH = /\b(the|and|of|was|in|is|by|to|from|with)\b/gi
const inEnglish = (s: string) => !/[^\p{Script=Latin}\p{P}\p{S}\p{N}\p{Z}\p{M}\p{Lm}]/u.test(s) && ((s.match(ENGLISH)?.length ?? 0) > 0 || s.split(/\s+/).length < 6)

rmSync(OUT, { recursive: true, force: true })
let pages = 0
let facts = 0
for (const { category, dir, files } of LOGS) {
  mkdirSync(new URL(`${category}/`, OUT), { recursive: true })
  for (const f of readdirSync(dir)) {
    const id = f.match(files)?.[1]
    if (!id) continue
    const out: FactSource[] = []
    for (const e of JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as Entry[]) {
      const good = ((e.sources ?? []) as Source[]).filter((s) => !lacks(s, e.paths))
      if (!good.length || !e.paths?.length) continue
      out.push({
        paths: e.paths,
        ...(e.covers && { covers: e.covers }),
        ...(good.some((s) => !inEnglish(s.quote!)) && !e.rule && e.says && { says: e.says }),
        ...(e.rule && { rule: e.rule }),
        ...(e.calc && { calc: e.calc }),
        ...(e.doubtful && { disputed: true }),
        sources: good.map((s) => {
          const site = siteOf(s.url)!
          return { name: s.name!, type: site.type as FactSource['sources'][number]['type'], url: s.url, quote: s.quote!, checked: s.checked!, ...(site.state && { state: site.state }) }
        }),
      })
      facts += e.paths.length
    }
    if (!out.length) continue
    writeFileSync(new URL(`${category}/${id}.json`, OUT), JSON.stringify(out))
    pages++
  }
}
console.log(`Sources for the app: ${pages} pages, ${facts} facts`)
