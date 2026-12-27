// Loading country data. Each country file becomes its own small chunk, loaded on demand.
import type { Country, Government, IndexEntry, Media, OfficialName } from './schema'
import indexJson from './data/index.json'

export const countryIndex = indexJson as IndexEntry[]

const loaders = import.meta.glob<{ default: Country }>('./data/[A-Z][A-Z][A-Z].json')

const govLoaders = import.meta.glob<{ default: Government }>('./data/gov/[A-Z][A-Z][A-Z].json')

/** Whether a government file exists (no loading needed). */
export const hasGovernment = (iso3: string) => `./data/gov/${iso3.toUpperCase()}.json` in govLoaders

/** The country's government and office holders, or null if not written yet. */
export async function loadGovernment(iso3: string): Promise<Government | null> {
  const load = govLoaders[`./data/gov/${iso3.toUpperCase()}.json`]
  return load ? (await load()).default : null
}

const officialLoaders = import.meta.glob<{ default: OfficialName }>('./data/official/[A-Z][A-Z][A-Z].json')

/** The country's official (long) name, or null. */
export async function loadOfficialName(iso3: string): Promise<OfficialName | null> {
  const load = officialLoaders[`./data/official/${iso3.toUpperCase()}.json`]
  return load ? (await load()).default : null
}

export async function loadCountry(iso3: string): Promise<Country | null> {
  const load = loaders[`./data/${iso3.toUpperCase()}.json`]
  return load ? (await load()).default : null
}

/** URL of a stored picture or sound. */
export function mediaUrl(m: Media | null | undefined, size: 'large' | 'thumb' = 'large'): string | undefined {
  const file = size === 'thumb' ? (m?.thumb ?? m?.file) : m?.file
  // Countries write "NOR/x.webp"; other categories the whole path, "solar-system/mars/x.webp" (scripts/pages.ts).
  return file ? `${import.meta.env.BASE_URL}media/${/^[A-Z]{3}\//.test(file) ? 'countries/' : ''}${file}` : undefined
}
