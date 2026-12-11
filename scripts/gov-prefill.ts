// A starting point for the government files: for every country, Wikidata's form of government
// and current head of state and head of government (names in English and Russian, since when,
// main picture with its licence). Wikidata can lag behind elections: helpers check every
// office holder with a fresh web search before writing. Run:
//   npm run data:gov-prefill -- /path/to/gov-drafts.json
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

const out = process.argv[2]
if (!out) throw new Error('Usage: npm run data:gov-prefill -- /path/to/gov-drafts.json')
const index: { iso3: string; en: string }[] = JSON.parse(readFileSync(new URL('../src/categories/countries/data/index.json', import.meta.url), 'utf8'))

const UA = 'GeneralKnowledgeApp/0.1 (personal non-commercial learning app; research)'
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
async function get(url: string, init: RequestInit = {}): Promise<any> {
  for (let attempt = 0; ; attempt++) {
    await sleep(1100)
    const res = await fetch(url, { ...init, headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json, application/json', ...(init.headers ?? {}) } })
    if (res.ok) return res.json()
    if (attempt >= 5) throw new Error(`${res.status} for ${url.slice(0, 120)}`)
    await sleep(Math.max(Number(res.headers.get('retry-after') ?? 0) * 1000, 5000 * 2 ** attempt))
  }
}

// One query: each country's form of government and its current heads (statements without an end date).
const isos = index.map((e) => `"${e.iso3}"`).join(' ')
const query = `
SELECT ?iso ?country ?formLabel ?role ?person ?start WHERE {
  VALUES ?iso { ${isos} }
  ?country wdt:P298 ?iso .
  { ?country wdt:P122 ?form . BIND("form" AS ?role) }
  UNION { ?country p:P35 ?s . ?s ps:P35 ?person . ?s wikibase:rank ?rank . FILTER(?rank != wikibase:DeprecatedRank) FILTER NOT EXISTS { ?s pq:P582 ?end } OPTIONAL { ?s pq:P580 ?start } BIND("state" AS ?role) }
  UNION { ?country p:P6 ?s . ?s ps:P6 ?person . ?s wikibase:rank ?rank . FILTER(?rank != wikibase:DeprecatedRank) FILTER NOT EXISTS { ?s pq:P582 ?end } OPTIONAL { ?s pq:P580 ?start } BIND("government" AS ?role) }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}`
const rows: any[] = (
  await get('https://query.wikidata.org/sparql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `query=${encodeURIComponent(query)}`,
  })
).results.bindings

const qid = (uri?: { value: string }) => uri?.value.split('/').pop()
type Person = { qid: string; since?: string; en?: string; ru?: string; image?: string; licence?: string }
const draft = new Map<string, { iso3: string; en: string; country?: string; form: string[]; headOfState: Person[]; headOfGovernment: Person[] }>()
for (const e of index) draft.set(e.iso3, { iso3: e.iso3, en: e.en, form: [], headOfState: [], headOfGovernment: [] })
for (const r of rows) {
  const d = draft.get(r.iso.value)!
  d.country ??= qid(r.country)
  if (r.role.value === 'form') {
    if (!d.form.includes(r.formLabel.value)) d.form.push(r.formLabel.value)
    continue
  }
  const list = r.role.value === 'state' ? d.headOfState : d.headOfGovernment
  const id = qid(r.person)!
  if (!list.some((p) => p.qid === id)) list.push({ qid: id, since: r.start?.value.slice(0, 7) })
}

// The people: names in English and Russian, and their main picture.
const people = [...draft.values()].flatMap((d) => [...d.headOfState, ...d.headOfGovernment])
const ids = [...new Set(people.map((p) => p.qid))]
const found: Record<string, any> = {}
for (let i = 0; i < ids.length; i += 50)
  Object.assign(found, (await get(`https://www.wikidata.org/w/api.php?format=json&action=wbgetentities&ids=${ids.slice(i, i + 50).join('|')}&props=labels|claims&languages=en|ru`)).entities)
for (const p of people) {
  const e = found[p.qid]
  p.en = e?.labels?.en?.value
  p.ru = e?.labels?.ru?.value
  p.image = e?.claims?.P18?.find((c: any) => c.rank === 'preferred')?.mainsnak?.datavalue?.value ?? e?.claims?.P18?.[0]?.mainsnak?.datavalue?.value
}

// Licences of those pictures, 50 at a time.
const files = [...new Set(people.map((p) => p.image).filter((f): f is string => !!f))]
const licence: Record<string, string> = {}
for (let i = 0; i < files.length; i += 50) {
  const titles = files.slice(i, i + 50).map((f) => `File:${f}`)
  const r = await get(
    `https://commons.wikimedia.org/w/api.php?format=json&action=query&prop=imageinfo&iiprop=extmetadata&titles=${encodeURIComponent(titles.join('|'))}`,
  )
  for (const page of Object.values<any>(r.query.pages))
    licence[page.title.replace(/^File:/, '').replace(/_/g, ' ')] = (page.imageinfo?.[0]?.extmetadata?.LicenseShortName?.value ?? 'NOT FOUND').replace(/<[^>]*>/g, '')
}
for (const p of people) if (p.image) p.licence = licence[p.image.replace(/_/g, ' ')] ?? '?'

mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, JSON.stringify([...draft.values()], null, 1) + '\n')
const missing = [...draft.values()].filter((d) => !d.headOfState.length).map((d) => d.iso3)
console.log(`${draft.size} countries → ${out}; ${people.length} office holders, ${files.length} pictures. No head of state found: ${missing.join(' ') || 'none'}`)
