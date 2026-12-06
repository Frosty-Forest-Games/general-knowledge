// Starts a country file from facts that are easy to look up, so a helper spends its time on
// what needs judgement (texts, people, wonders, pictures). Run:
//   npm run data:prefill -- ISO3 /path/to/draft.json
//
// Writes a draft in the country-file format with the standard fields filled in from our own
// lists (index, capitals, own-language names) and from Wikidata (codes, calling code, domain,
// driving side, currency, anthem recording, coat of arms, highest point, land borders).
// Every picture and recording is checked on Commons: only free files are kept, and the
// licence is printed. Wikidata can be out of date or wrong, so the printed "check" lines
// say what still needs an official source. Empty strings ("") mark what is left to write.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

const [iso3arg, out] = process.argv.slice(2)
if (!iso3arg || !out) throw new Error('Usage: npm run data:prefill -- ISO3 /path/to/draft.json')
const iso3 = iso3arg.toUpperCase()

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const index: any[] = read('../src/categories/countries/data/index.json')
const entry = index.find((e) => e.iso3 === iso3)
if (!entry) throw new Error(`${iso3} is not in index.json`)
const capitals: any[] = read('./capitals.json')[iso3]
const natives: [string, string, string?][] = read('./native-names.json')[iso3]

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
const WD = 'https://www.wikidata.org/w/api.php?format=json&'
const COMMONS = 'https://commons.wikimedia.org/w/api.php?format=json&'

async function entities(ids: string[]): Promise<Record<string, any>> {
  const all: Record<string, any> = {}
  for (let i = 0; i < ids.length; i += 50) {
    const r = await get(`${WD}action=wbgetentities&ids=${ids.slice(i, i + 50).join('|')}&props=labels|claims&languages=en|ru`)
    Object.assign(all, r.entities)
  }
  return all
}
const claims = (e: any, p: string): any[] => (e?.claims?.[p] ?? []).filter((c: any) => c.rank !== 'deprecated')
const best = (e: any, p: string) => {
  const list = claims(e, p)
  return list.find((c) => c.rank === 'preferred') ?? list[0]
}
const val = (c: any) => c?.mainsnak?.datavalue?.value
const label = (e: any, lang = 'en') => e?.labels?.[lang]?.value ?? ''

// The country's Wikidata item, found through its ISO code (P298).
const search = await get(
  `https://www.wikidata.org/w/api.php?format=json&action=query&list=search&srsearch=${encodeURIComponent(`haswbstatement:P298=${iso3}`)}`,
)
const qid: string = search.query.search[0]?.title
if (!qid) throw new Error(`No Wikidata item with ISO code ${iso3}`)
const country = (await entities([qid]))[qid]

// Items the country points to: currency, anthem, highest point, borders, time zones, languages, domain.
const linked = ['P38', 'P85', 'P610', 'P47', 'P421', 'P37', 'P78', 'P1622']
const linkedIds = [...new Set(linked.flatMap((p) => claims(country, p).map((c) => val(c)?.id)).filter(Boolean))]
const items = await entities(linkedIds)

// Commons licences, in batches of 50.
async function licences(files: string[]): Promise<Record<string, string>> {
  const found: Record<string, string> = {}
  for (let i = 0; i < files.length; i += 50) {
    const titles = files.slice(i, i + 50).map((f) => `File:${f}`)
    const r = await get(`${COMMONS}action=query&prop=imageinfo&iiprop=extmetadata&titles=${encodeURIComponent(titles.join('|'))}`)
    for (const page of Object.values<any>(r.query.pages))
      found[page.title.replace(/^File:/, '').replace(/_/g, ' ')] = (page.imageinfo?.[0]?.extmetadata?.LicenseShortName?.value ?? 'NOT FOUND').replace(/<[^>]*>/g, '')
  }
  return found
}
const FREE = /^(Public domain|PD|CC0|No restrictions|CC BY)/i
const PD = /^(Public domain|PD|CC0)/i

const anthemItem = items[val(best(country, 'P85'))?.id]
const anthemFile: string | undefined = val(best(anthemItem, 'P51'))
const coatFile: string | undefined = val(best(country, 'P94'))
const peakItem = items[val(best(country, 'P610'))?.id]
const peakFile: string | undefined = val(best(peakItem, 'P18'))
const lic = await licences([anthemFile, coatFile, peakFile].filter((f): f is string => !!f))

const currencyItem = items[val(best(country, 'P38'))?.id]
const isoOf = (e: any): string | undefined => val(best(e, 'P298'))
const borders = claims(country, 'P47')
  .map((c) => isoOf(items[val(c)?.id]))
  .filter((x): x is string => !!x && index.some((e) => e.iso3 === x))

const CONTINENT: Record<string, string> = {
  Caucasus: 'Asia',
  'Central Asia': 'Asia',
  'Middle East': 'Asia',
  'South Asia': 'Asia',
  'East Asia': 'Asia',
  'Southeast Asia': 'Asia',
  Oceania: 'Oceania',
  'North Africa': 'Africa',
  'West Africa': 'Africa',
  'Central Africa': 'Africa',
  'East Africa': 'Africa',
  'Southern Africa': 'Africa',
  'North America': 'North America',
  'Central America & Caribbean': 'North America',
  'South America': 'South America',
}
const native = (text = '') => ({ text, simpleEn: '', simpleRu: '' })
const elevation = val(best(peakItem, 'P2044'))?.amount
const driving = val(best(country, 'P1622'))?.id
const population = claims(country, 'P1082')
  .map((c) => ({ v: +val(c).amount, t: c.qualifiers?.P585?.[0]?.datavalue?.value?.time?.slice(1, 5) ?? '?' }))
  .sort((a, b) => (b.t > a.t ? 1 : -1))[0]

const draft = {
  iso2: entry.iso2,
  iso3,
  numericCode: entry.numericCode,
  names: {
    en: entry.en,
    official: '',
    ru: entry.ru,
    native: natives.map(([text, lang, latin]) => ({ lang, language: '', script: text, latin: latin ?? text, ipa: '', simpleEn: '', simpleRu: '', audioFile: null })),
  },
  region: entry.region,
  continent: CONTINENT[entry.region] ?? 'Europe',
  hook: '',
  capitals: capitals.map((c) => ({
    name: c.en,
    ...(c.role ? { role: c.role } : {}),
    native: native(),
    lat: c.lat,
    lon: c.lon,
    population: 0,
    year: 0,
    location: '',
    about: '',
    media: [],
  })),
  largestCities: [],
  population: { value: 0, year: 0, source: '' },
  areaKm2: 0,
  borders,
  seaNeighbours: [],
  timeline: [],
  nationalDay: '',
  flag: { meaning: '' },
  coatOfArms: { meaning: '', image: coatFile && FREE.test(lic[coatFile]) ? { commons: `File:${coatFile}` } : null },
  anthem: {
    native: native(label(anthemItem)),
    en: '',
    audio: anthemFile && PD.test(lic[anthemFile]) ? { type: 'audio', commons: `File:${anthemFile}` } : null,
  },
  currency: { name: label(currencyItem), native: native(), code: val(best(currencyItem, 'P498')) ?? '', symbol: '', subunit: '', notesFeature: null, media: [] },
  languages: claims(country, 'P37').map((c) => label(items[val(c)?.id])),
  timeZones: [],
  callingCode: val(best(country, 'P474')) ?? '',
  tld: label(items[val(best(country, 'P78'))?.id]),
  drivingSide: driving === 'Q13196750' ? 'left' : 'right',
  exports: [],
  economySummary: '',
  religion: [],
  religionYear: 0,
  ethnicGroups: [],
  nature: {
    highestPeak: {
      name: label(peakItem),
      native: native(),
      fact: elevation ? `${Math.round(+elevation).toLocaleString('en-US')} m` : '',
      image: peakFile && FREE.test(lic[peakFile]) ? { commons: `File:${peakFile}` } : null,
    },
    longestRiver: { name: '', native: native(), fact: '', image: null },
    largestLake: null,
    climate: '',
  },
  people: { artists: [], writers: [], composers: [], historical: [], directors: [] },
  wonders: [],
  dishes: [],
  extras: { sport: '', contribution: '' },
  sources: [`https://www.wikidata.org/wiki/${qid}`],
}
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, JSON.stringify(draft, null, 2) + '\n')

const show = (f?: string) => (f ? `${f} — ${lic[f]}` : 'none on Wikidata')
console.log(`${entry.en} (${qid}) → ${out}`)
console.log(`  borders (Wikidata, land): ${borders.join(' ') || 'none'}`)
console.log(`  coat of arms: ${show(coatFile)}${coatFile && !FREE.test(lic[coatFile]) ? '  (not free: left out)' : ''}`)
console.log(`  anthem: ${label(anthemItem) || '?'}; recording: ${show(anthemFile)}${anthemFile && !PD.test(lic[anthemFile]) ? '  (not public domain: left out)' : ''}`)
console.log(`  highest point: ${label(peakItem) || '?'} ${elevation ? +elevation : '?'} m; picture: ${show(peakFile)}`)
console.log(`  currency: ${label(currencyItem)} ${val(best(currencyItem, 'P498')) ?? ''}; calling code ${draft.callingCode}; domain ${draft.tld}; drives on the ${draft.drivingSide}`)
console.log(`  languages: ${draft.languages.join(', ')}`)
console.log(`  time zones (Wikidata): ${claims(country, 'P421').map((c) => label(items[val(c)?.id])).join(', ')}`)
console.log(`Check against official sources before using: population (Wikidata ${population?.v?.toLocaleString('en-US') ?? '?'} in ${population?.t ?? '?'}), area (${+(val(best(country, 'P2046'))?.amount ?? NaN)} km²), borders, highest point.`)
