// Loading country data. Each country file becomes its own small chunk, loaded on demand.
import type { Country, IndexEntry, Media } from './schema'
import indexJson from './data/index.json'

export const countryIndex = indexJson as IndexEntry[]

const loaders = import.meta.glob<{ default: Country }>('./data/[A-Z][A-Z][A-Z].json')

export async function loadCountry(iso3: string): Promise<Country | null> {
  const load = loaders[`./data/${iso3.toUpperCase()}.json`]
  return load ? (await load()).default : null
}

/** URL of a stored picture or sound. */
export function mediaUrl(m: Media | null | undefined, size: 'large' | 'thumb' = 'large'): string | undefined {
  const file = size === 'thumb' ? (m?.thumb ?? m?.file) : m?.file
  return file ? `${import.meta.env.BASE_URL}media/countries/${file}` : undefined
}
