// Checks the credits of every picture and sound from Wikimedia Commons in the app against its page there:
// the licence, and whether the person the licence asks for is named. Run: npm run data:credits [-- --fix] [-- --fresh]
// Commons' answers are kept in node_modules/.cache/gk-commons (--fresh asks again; about three minutes for everything).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { commonsPage, correctCredit, CREDIT_QUERY, type CommonsPage } from './commons-credit.ts'
import { userAgent } from './user-agent.ts'

const ROOT = new URL('../src/categories/', import.meta.url)
const CACHE = new URL('../node_modules/.cache/gk-commons/', import.meta.url)
const STORE = new URL('pages.json', CACHE)
const fix = process.argv.includes('--fix')

const files = readdirSync(ROOT, { recursive: true, encoding: 'utf8' }).filter((f) => /\/data\/.*\.json$/.test(f) && !f.endsWith('index.json'))
function* media(o: any, path: string[] = []): Generator<{ m: any; path: string[] }> {
  if (Array.isArray(o)) for (let i = 0; i < o.length; i++) yield* media(o[i], [...path, String(i)])
  else if (o && typeof o === 'object') {
    if (typeof o.commons === 'string') yield { m: o, path }
    else for (const [k, v] of Object.entries(o)) yield* media(v, [...path, k])
  }
}
const docs = files.map((f) => ({ f, data: JSON.parse(readFileSync(new URL(f, ROOT), 'utf8')) }))
const all = docs.flatMap(({ f, data }) => [...media(data)].map((x) => ({ ...x, f })))
const known: Record<string, CommonsPage | null> = existsSync(STORE) && !process.argv.includes('--fresh') ? JSON.parse(readFileSync(STORE, 'utf8')) : {}

const todo = [...new Set(all.map((x) => x.m.commons as string))].filter((t) => !(t in known))
mkdirSync(CACHE, { recursive: true })
for (let i = 0; i < todo.length; i += 50) {
  const part = todo.slice(i, i + 50)
  const pages = new Map<string, any>()
  const names = new Map<string, string>() // the title we wrote → the title Commons uses
  let more: Record<string, string> = {}
  do {
    const body = new URLSearchParams(`action=query&format=json&redirects=1&${CREDIT_QUERY}`)
    body.set('titles', part.join('|'))
    for (const [k, v] of Object.entries(more)) body.set(k, v)
    const res = await fetch('https://commons.wikimedia.org/w/api.php', { method: 'POST', body, headers: { 'User-Agent': userAgent('photo credits check') } })
    if (!res.ok) {
      await new Promise((r) => setTimeout(r, 20_000))
      continue
    }
    const answer: any = await res.json()
    for (const x of [...(answer.query.normalized ?? []), ...(answer.query.redirects ?? [])]) names.set(x.from, x.to)
    for (const p of Object.values<any>(answer.query.pages)) {
      const had = pages.get(p.title) ?? {}
      pages.set(p.title, { ...had, ...p, categories: [...(had.categories ?? []), ...(p.categories ?? [])] })
    }
    more = answer.continue
    await new Promise((r) => setTimeout(r, 500))
  } while (more)
  for (const t of part) {
    let title = t
    while (names.has(title)) title = names.get(title)!
    const p = pages.get(title)
    known[t] = p?.imageinfo ? commonsPage(p) : null
  }
  writeFileSync(STORE, JSON.stringify(known))
}

let bad = 0
const changed = new Set<string>()
for (const { m, path, f } of all) {
  const page = known[m.commons]
  const where = `${f.replace('countries/data/', '')} ${path.join('.')} (${m.commons.slice(5)})`
  if (!page) {
    bad++
    console.log(`✗ ${where}: no longer on Commons`)
    continue
  }
  const { why, license, licenseUrl, author } = correctCredit(page, m)
  if (!why.length) continue
  bad++
  console.log(`${fix ? '✓' : '!'} ${why.join('+')} ${where}\n    ${m.license} | ${m.author?.slice(0, 120)}\n  → ${license} | ${author}`)
  if (!fix) continue
  changed.add(f)
  m.author = author
  if (!why.includes('licence')) continue
  m.license = license
  if (!f.startsWith('art/')) m.licenseUrl = licenseUrl
}
if (fix) for (const { f, data } of docs) if (changed.has(f)) writeFileSync(new URL(f, ROOT), JSON.stringify(data, null, 2) + '\n')
console.log(`\n${all.length} pictures and sounds from Commons, ${bad} with a credit ${fix ? 'corrected' : 'to correct'}.`)
