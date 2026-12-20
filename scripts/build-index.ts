// Builds src/categories/countries/data/index.json: every country with its codes,
// English / Russian / native names and region. Run: node scripts/build-index.ts
//
// Codes and names come from the `world-countries` package (mledoze/countries, ODbL).
// Where a full country file exists, its names win over the package's.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { REGIONS, type IndexEntry, type Region } from '../src/categories/countries/schema.ts'
import { quizCounts } from '../src/categories/countries/quizItems.ts'

const require = createRequire(import.meta.url)
const worldCountries: any[] = require('world-countries')

const DATA_DIR = new URL('../src/categories/countries/data/', import.meta.url)

// Capitals with their position, from Wikidata (CC0). Countries with several capitals list
// all of them, each with its role (see CONTENT-NOTES.md). A full country file's capitals win.
type Capital = IndexEntry['capitals'][number]
const capitals: Record<string, Capital[]> = JSON.parse(
  readFileSync(new URL('capitals.json', import.meta.url), 'utf8'),
)

// Own-language names, written by hand (the package lists them by language code, so its
// "first" name was often the wrong one: Russian for Uzbekistan, English for India).
const nativeNames: Record<string, [string, string, string?][]> = JSON.parse(readFileSync(new URL('native-names.json', import.meta.url), 'utf8'))

// Our own regions (spec section 2). Every UN member + VAT + PSE + TWN + Kosovo appears exactly once.
const regionMembers: Record<Region, string[]> = {
  'Northern Europe': ['DNK', 'EST', 'FIN', 'ISL', 'IRL', 'LVA', 'LTU', 'NOR', 'SWE', 'GBR'],
  'Western Europe': ['AUT', 'BEL', 'FRA', 'DEU', 'LIE', 'LUX', 'MCO', 'NLD', 'CHE'],
  'Southern Europe': ['ALB', 'AND', 'BIH', 'HRV', 'CYP', 'GRC', 'ITA', 'MLT', 'MNE', 'MKD', 'PRT', 'SMR', 'SRB', 'SVN', 'ESP', 'VAT', 'UNK'],
  'Eastern Europe': ['BLR', 'BGR', 'CZE', 'HUN', 'MDA', 'POL', 'ROU', 'RUS', 'SVK', 'UKR'],
  Caucasus: ['ARM', 'AZE', 'GEO'],
  'Central Asia': ['KAZ', 'KGZ', 'TJK', 'TKM', 'UZB'],
  'Middle East': ['BHR', 'IRN', 'IRQ', 'ISR', 'JOR', 'KWT', 'LBN', 'OMN', 'PSE', 'QAT', 'SAU', 'SYR', 'TUR', 'ARE', 'YEM'],
  'South Asia': ['AFG', 'BGD', 'BTN', 'IND', 'MDV', 'NPL', 'PAK', 'LKA'],
  'East Asia': ['CHN', 'JPN', 'MNG', 'PRK', 'KOR', 'TWN'],
  'Southeast Asia': ['BRN', 'KHM', 'IDN', 'LAO', 'MYS', 'MMR', 'PHL', 'SGP', 'THA', 'TLS', 'VNM'],
  Oceania: ['AUS', 'FJI', 'KIR', 'MHL', 'FSM', 'NRU', 'NZL', 'PLW', 'PNG', 'WSM', 'SLB', 'TON', 'TUV', 'VUT'],
  'North Africa': ['DZA', 'EGY', 'LBY', 'MAR', 'SDN', 'TUN'],
  'West Africa': ['BEN', 'BFA', 'CPV', 'CIV', 'GMB', 'GHA', 'GIN', 'GNB', 'LBR', 'MLI', 'MRT', 'NER', 'NGA', 'SEN', 'SLE', 'TGO'],
  'Central Africa': ['AGO', 'CMR', 'CAF', 'TCD', 'COG', 'COD', 'GNQ', 'GAB', 'STP'],
  'East Africa': ['BDI', 'COM', 'DJI', 'ERI', 'ETH', 'KEN', 'MDG', 'MUS', 'RWA', 'SYC', 'SOM', 'SSD', 'TZA', 'UGA'],
  'Southern Africa': ['BWA', 'SWZ', 'LSO', 'MWI', 'MOZ', 'NAM', 'ZAF', 'ZMB', 'ZWE'],
  'North America': ['CAN', 'USA', 'MEX'],
  'Central America & Caribbean': ['BLZ', 'CRI', 'SLV', 'GTM', 'HND', 'NIC', 'PAN', 'ATG', 'BHS', 'BRB', 'CUB', 'DMA', 'DOM', 'GRD', 'HTI', 'JAM', 'KNA', 'LCA', 'VCT', 'TTO'],
  'South America': ['ARG', 'BOL', 'BRA', 'CHL', 'COL', 'ECU', 'GUY', 'PRY', 'PER', 'SUR', 'URY', 'VEN'],
}

// Kosovo has no ISO code; world-countries uses UNK / XK. We publish it as XKX.
const ISO3_OUT: Record<string, string> = { UNK: 'XKX' }
const OBSERVERS = new Set(['VAT', 'PSE'])
const PARTIAL = new Set(['TWN', 'UNK'])

const regionOf = new Map<string, Region>()
for (const region of REGIONS) {
  for (const code of regionMembers[region]) {
    if (regionOf.has(code)) throw new Error(`${code} is in two regions`)
    regionOf.set(code, region)
  }
}

const byCode = new Map(worldCountries.map((c) => [c.cca3, c]))
const problems: string[] = []
for (const c of worldCountries) {
  if (c.unMember && !regionOf.has(c.cca3)) problems.push(`UN member ${c.cca3} (${c.name.common}) has no region`)
}
for (const code of regionOf.keys()) if (!byCode.has(code)) problems.push(`Unknown code ${code}`)
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}

// Where the world-countries package has an outdated Russian name.
const RU_NAME: Record<string, string> = { SWZ: 'Эсватини' }

const entries: IndexEntry[] = []
for (const [code, region] of regionOf) {
  const c = byCode.get(code)!
  const iso3 = ISO3_OUT[code] ?? code
  const file = new URL(`${iso3}.json`, DATA_DIR)
  const full = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
  const natives: IndexEntry['natives'] = full
    ? full.names.native.map((n: any) => ({ text: n.script, lang: n.lang, ...(n.latin !== n.script ? { latin: n.latin } : {}) }))
    : (nativeNames[iso3] ?? []).map(([text, lang, latin]) => ({ text, lang, ...(latin ? { latin } : {}) }))
  if (!natives.length) throw new Error(`${iso3}: no own-language name in scripts/native-names.json`)
  const en = full?.names.en ?? c.name.common
  entries.push({
    iso3,
    iso2: c.cca2,
    numericCode: c.ccn3 || '',
    en,
    ru: full?.names.ru ?? RU_NAME[iso3] ?? c.translations?.rus?.common ?? c.name.common,
    native: natives[0].text,
    natives,
    ...(full?.speechLang ? { speechLang: full.speechLang } : {}),
    region,
    lat: c.latlng[0],
    lon: c.latlng[1],
    capitals: full
      ? full.capitals.map((c: any, i: number) => ({
          en: c.name,
          ru: capitals[iso3].find((x) => x.en === c.name)?.ru ?? capitals[iso3][i]?.ru ?? c.name,
          lat: c.lat,
          lon: c.lon,
          ...(c.role ? { role: c.role } : {}),
        }))
      : capitals[iso3],
    status: PARTIAL.has(code) ? 'partial' : OBSERVERS.has(code) ? 'observer' : 'un',
    hasData: full !== null,
    ...(full ? { quiz: quizCounts(full) } : {}),
  })
}

entries.sort((a, b) => REGIONS.indexOf(a.region) - REGIONS.indexOf(b.region) || a.en.localeCompare(b.en, 'en'))
writeFileSync(new URL('index.json', DATA_DIR), JSON.stringify(entries, null, 1) + '\n')

const counts = entries.reduce<Record<string, number>>((acc, e) => ((acc[e.status] = (acc[e.status] ?? 0) + 1), acc), {})
console.log(`Wrote ${entries.length} countries`, counts, `with full data: ${entries.filter((e) => e.hasData).length}`)
