// Research helper for writing country files. Run: npm run data:lookup -- <thing> [<thing> ...]
//
//   "Tivoli Gardens"            search Wikidata, show the best match: picture (P18), place, population…
//   Q1748                       the same for a Wikidata item
//   "File:Nyhavn 2019.jpg"      a Commons picture: licence, author, size (check before using it)
//   "Category:Paintings by Vilhelm Hammershøi"   files in a Commons category (paintings, photos)
//
// Wikimedia limits automated requests, so this waits a little between calls.
export {} // (a module, so it may use top-level await)

const UA = 'GeneralKnowledgeApp/0.1 (personal non-commercial learning app; research)'
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function get(url: string): Promise<any> {
  for (let attempt = 0; ; attempt++) {
    await sleep(1100)
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (res.ok) return res.json()
    if (attempt >= 5) throw new Error(`${res.status} for ${url}`)
    await sleep(Math.max(Number(res.headers.get('retry-after') ?? 0) * 1000, 5000 * 2 ** attempt))
  }
}

const strip = (s = '') =>
  s
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
const WD = 'https://www.wikidata.org/w/api.php?format=json&'
const COMMONS = 'https://commons.wikimedia.org/w/api.php?format=json&'

const PROPS: Record<string, string> = {
  P18: 'image',
  P94: 'coat of arms',
  P41: 'flag',
  P51: 'audio',
  P625: 'coordinates',
  P1082: 'population',
  P2046: 'area km²',
  P2044: 'elevation m',
  P2043: 'length km',
  P571: 'founded',
  P569: 'born',
  P570: 'died',
  P1435: 'heritage',
  P757: 'UNESCO id',
  P373: 'Commons category',
}

function value(c: any): string {
  const v = c?.mainsnak?.datavalue?.value
  if (v == null) return '?'
  if (typeof v === 'string') return v
  if (v.latitude != null) return `${v.latitude.toFixed(4)}, ${v.longitude.toFixed(4)}`
  if (v.amount) return String(+v.amount)
  if (v.time) return v.time.slice(1, 11)
  if (v.id) return v.id
  return JSON.stringify(v)
}

async function item(id: string) {
  const e = (await get(`${WD}action=wbgetentities&ids=${id}&props=labels|descriptions|claims|sitelinks&languages=en|ru`)).entities[id]
  console.log(
    `${id}  en: ${e.labels?.en?.value ?? '–'}  ru: ${e.labels?.ru?.value ?? '–'}  (${e.descriptions?.en?.value ?? ''}; ${Object.keys(e.sitelinks ?? {}).length} wikis)`,
  )
  for (const [p, name] of Object.entries(PROPS)) {
    const claims: any[] = e.claims?.[p]
    if (!claims) continue
    if (p === 'P1082') {
      const dated = claims
        .map((c) => ({ v: value(c), t: c.qualifiers?.P585?.[0]?.datavalue?.value?.time?.slice(1, 11) ?? '?', best: c.rank === 'preferred' }))
        .sort((a, b) => (b.t > a.t ? 1 : -1))
      console.log(
        `  ${name}: ${dated
          .slice(0, 3)
          .map((x) => `${x.v} (${x.t})${x.best ? ' *' : ''}`)
          .join(', ')}`,
      )
    } else console.log(`  ${name}: ${claims.slice(0, 4).map(value).join(' | ')}`)
  }
}

async function file(title: string) {
  const r = await get(`${COMMONS}action=query&prop=imageinfo&iiprop=extmetadata|size|mime&titles=${encodeURIComponent(title)}`)
  const page: any = Object.values(r.query.pages)[0]
  const info = page.imageinfo?.[0]
  if (!info) return console.log(`${title}: NOT FOUND on Commons`)
  const m = info.extmetadata ?? {}
  console.log(`${title}`)
  console.log(`  licence: ${strip(m.LicenseShortName?.value) || '?'}   ${info.width}×${info.height} ${info.mime}`)
  console.log(`  author: ${strip(m.Artist?.value).slice(0, 120) || '?'}   date: ${strip(m.DateTimeOriginal?.value).slice(0, 40) || '?'}`)
  if (m.ImageDescription?.value) console.log(`  about: ${strip(m.ImageDescription.value).slice(0, 160)}`)
}

async function category(title: string) {
  const r = await get(`${COMMONS}action=query&list=categorymembers&cmtype=file|subcat&cmlimit=80&cmtitle=${encodeURIComponent(title)}`)
  const members: { title: string }[] = r.query.categorymembers
  console.log(`${title}: ${members.length} entries`)
  for (const m of members) console.log(`  ${m.title}`)
}

for (const arg of process.argv.slice(2)) {
  try {
    if (/^File:/i.test(arg)) await file(arg)
    else if (/^Category:/i.test(arg)) await category(arg)
    else if (/^Q\d+$/.test(arg)) await item(arg)
    else {
      const s = await get(`${WD}action=wbsearchentities&language=en&limit=6&search=${encodeURIComponent(arg)}`)
      if (!s.search?.length) {
        console.log(`${arg}: not found`)
        continue
      }
      console.log(`# ${arg}: ${s.search.map((x: any) => `${x.id} (${x.description ?? ''})`).join(' | ')}`)
      // Skip surnames, first names and list pages, which often come first.
      const best =
        s.search.find((x: any) => !/family name|given name|surname|disambiguation|Wikimedia|scientific article/i.test(x.description ?? '')) ?? s.search[0]
      await item(best.id)
    }
  } catch (err) {
    console.log(`${arg}: ${(err as Error).message}`)
  }
  console.log()
}
