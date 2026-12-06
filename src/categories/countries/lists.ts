// Orders of the country list, search, and the random picker.
import { readList, writeList } from '../../app/settings'
import { countryIndex } from './data'
import { REGIONS, type IndexEntry, type Region } from './schema'

/** How the user reached a country page; decides what "next" means there. */
export type From = 'region' | 'az' | 'random'

export const byName: IndexEntry[] = [...countryIndex].sort((a, b) => a.en.localeCompare(b.en, 'en'))

export const byRegion: { region: Region; countries: IndexEntry[] }[] = REGIONS.map((region) => ({
  region,
  countries: byName.filter((e) => e.region === region),
}))

const regionOrder = byRegion.flatMap((g) => g.countries)

export const entryOf = (iso3: string) => countryIndex.find((e) => e.iso3 === iso3)

/** The country before (step -1) or after (step 1) this one, going round at the ends. */
export function stepFrom(iso3: string, from: From, step: 1 | -1): IndexEntry {
  const order = from === 'az' ? byName : regionOrder
  const i = order.findIndex((e) => e.iso3 === iso3)
  return order[(i + step + order.length) % order.length]
}

/** Lower case, no accents or punctuation: "Côte d’Ivoire" → "cotedivoire". Keeps other scripts. */
export function norm(s: string) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N} ]|\p{Lm}/gu, '') // \p{Lm}: letter-like marks such as the ʻ in Oʻzbekiston
    .toLowerCase()
    .replace(/ё/g, 'е')
}

/** Finds countries by English, Russian or native name. Best matches first. */
export function searchCountries(query: string): IndexEntry[] {
  const q = norm(query).trim()
  if (!q) return []
  const scored: [number, IndexEntry][] = []
  for (const e of byName) {
    const names = [e.en, e.ru, ...e.natives.flatMap((n) => [n.text, n.latin ?? ''])].filter(Boolean).map(norm)
    let best = 9
    for (const n of names) {
      if (n === q) best = Math.min(best, 0)
      else if (n.startsWith(q)) best = Math.min(best, 1)
      else if (n.split(' ').some((w) => w.startsWith(q))) best = Math.min(best, 2)
      else if (n.replace(/ /g, '').includes(q.replace(/ /g, ''))) best = Math.min(best, 3)
    }
    if (best < 9) scored.push([best, e])
  }
  return scored.sort((a, b) => a[0] - b[0]).map(([, e]) => e)
}

/** Regions that have at least one country with a full page. */
export const regionsWithPages = () => REGIONS.filter((r) => countryIndex.some((e) => e.hasData && e.region === r))

const SEEN = 'randomSeen'

/**
 * A random country with a full page, from the whole world or one region. It avoids
 * countries shown recently: only when most of them have been seen does it start over.
 */
export function randomCountry(region: Region | 'World', current?: string): IndexEntry | undefined {
  let pool = countryIndex.filter((e) => e.hasData && (region === 'World' || e.region === region))
  if (!pool.length) pool = countryIndex.filter((e) => e.hasData)
  if (!pool.length) return undefined
  let seen = readList(SEEN)
  let fresh = pool.filter((e) => !seen.includes(e.iso3) && e.iso3 !== current)
  if (!fresh.length) {
    // Start a new round, but keep the last few out so they don't come straight back.
    const keep = new Set(seen.slice(-Math.floor(pool.length / 3)))
    fresh = pool.filter((e) => !keep.has(e.iso3) && e.iso3 !== current)
    if (!fresh.length) fresh = pool.filter((e) => e.iso3 !== current)
    if (!fresh.length) fresh = pool
    seen = seen.filter((s) => keep.has(s))
  }
  const pick = fresh[Math.floor(Math.random() * fresh.length)]
  writeList(SEEN, [...seen.filter((s) => s !== pick.iso3), pick.iso3].slice(-400))
  return pick
}
