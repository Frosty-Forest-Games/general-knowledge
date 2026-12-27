// Finding paintings for the Art section.
// node scripts/art-lookup.ts painter "Johannes Vermeer"      the best-known paintings (by number of Wikipedia articles), from Wikidata
// node scripts/art-lookup.ts file "File:X.jpg" …              size and licence of Commons files
// node scripts/art-lookup.ts category "Category:X"           the largest pictures in a Commons category
import { userAgent } from './user-agent.ts'

const headers = { 'User-Agent': userAgent('art lookup') }
const get = async (url: string): Promise<any> => {
  for (let n = 0; ; n++) {
    const r = await fetch(url, { headers })
    if (r.ok) return r.json()
    if (n > 3) throw new Error(`${r.status} ${url.slice(0, 120)}`)
    await new Promise((f) => setTimeout(f, Math.max(Number(r.headers.get('retry-after') ?? 0) * 1000, 3000 * 2 ** n)))
  }
}
const commons = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=size|extmetadata&iiextmetadatafilter=LicenseShortName'
const show = (r: any) =>
  Object.values(r.query?.pages ?? {})
    .map((p: any) => ({ t: p.title, i: p.imageinfo?.[0] }))
    .sort((a, b) => (b.i?.width ?? 0) - (a.i?.width ?? 0))
    .forEach(({ t, i }) => console.log(i ? `${i.width} × ${i.height}  ${i.extmetadata?.LicenseShortName?.value}  ${t}` : `not found: ${t}`))

const [cmd, ...rest] = process.argv.slice(2)
if (cmd === 'file') for (let i = 0; i < rest.length; i += 40) show(await get(`${commons}&titles=${encodeURIComponent(rest.slice(i, i + 40).join('|'))}`))
else if (cmd === 'category') show(await get(`${commons}&generator=categorymembers&gcmtype=file&gcmlimit=60&gcmtitle=${encodeURIComponent(rest[0])}`))
else if (cmd === 'painter') {
  const found = await get(`https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=en&type=item&limit=1&search=${encodeURIComponent(rest[0])}`)
  const q = found.search[0]
  console.log(`${q.id} ${q.label}: ${q.description}`)
  const sparql = `SELECT ?w ?wLabel ?links ?date ?h ?wd ?img ?collLabel ?inv ?en WHERE { ?w wdt:P170 wd:${q.id}; wdt:P31 wd:Q3305213; wikibase:sitelinks ?links. OPTIONAL{?w wdt:P571 ?date} OPTIONAL{?w wdt:P2048 ?h} OPTIONAL{?w wdt:P2049 ?wd} OPTIONAL{?w wdt:P18 ?img} OPTIONAL{?w wdt:P195 ?coll} OPTIONAL{?w wdt:P217 ?inv} OPTIONAL{?en schema:about ?w; schema:isPartOf <https://en.wikipedia.org/>} SERVICE wikibase:label { bd:serviceParam wikibase:language "en,nl,de,fr". } } ORDER BY DESC(?links) LIMIT 160`
  const r = await get(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`)
  const seen = new Map<string, any>()
  for (const b of r.results.bindings) {
    const v = (k: string) => b[k]?.value ?? ''
    const x = seen.get(v('w')) ?? { ...b, where: new Set() }
    if (v('collLabel')) x.where.add(`${v('collLabel')} ${v('inv')}`.trim())
    seen.set(v('w'), x)
  }
  for (const x of [...seen.values()].slice(0, 32)) {
    const v = (k: string) => x[k]?.value ?? ''
    console.log(`${v('links')} articles | ${v('wLabel')} | ${v('date').slice(0, 4)} | ${v('h')} × ${v('wd')} | ${[...x.where].slice(0, 3).join('; ')} | ${v('w').split('/').pop()} | ${decodeURIComponent(v('img').split('FilePath/')[1] ?? 'no picture')} | ${decodeURIComponent(v('en'))}`)
  }
} else console.log('painter "Name" | file "File:X.jpg" … | category "Category:X"')
