// Where the files of a page live, for every category. A country page is named by its code (NOR), a page of the
// Solar System by its id (mars). Used by the scripts that work on "one page": media, sheet, source check.
//
// Picture paths in the data files: countries write "NOR/x.webp" (under public/media/countries/), every other
// category the whole path, "solar-system/mars/x.webp" (under public/media/). The app does the same in mediaUrl().
import { existsSync, readdirSync } from 'node:fs'
import { artFile } from './art-files.ts'
import { timelineFile } from './timeline-files.ts'

const COUNTRIES = new URL('../src/categories/countries/data/', import.meta.url)
export const SOLAR = new URL('../src/categories/solar-system/data/', import.meta.url)
const MEDIA = new URL('../public/media/', import.meta.url)
const LOGS = new URL('../dev/sources/', import.meta.url)

export interface Page {
  id: string
  category: 'countries' | 'solar-system' | 'art' | 'timeline'
  /** The page's data files, with the prefix their facts have in the source log. */
  data: { prefix: string; url: URL }[]
  log: URL
  /** Picture paths start here… */
  mediaBase: URL
  /** …and the page's own pictures are in this folder of it. */
  folder: string
}

export const solarIds = () => readdirSync(SOLAR).flatMap((f) => f.match(/^([a-z-]+)\.json$/)?.[1] ?? [])

export function pageOf(name: string): Page {
  // Timeline: "timeline/1884", "timeline/ongoing", "timeline/leo-tolstoy".
  if (name.startsWith('timeline/')) {
    const url = timelineFile(name.slice(9))
    return { id: name, category: 'timeline', data: url ? [{ prefix: '', url }] : [], log: new URL(`${name}.json`, LOGS), mediaBase: MEDIA, folder: name }
  }
  const id = name.toLowerCase()
  if (existsSync(new URL(`${id}.json`, SOLAR)))
    return {
      id,
      category: 'solar-system',
      data: [{ prefix: '', url: new URL(`${id}.json`, SOLAR) }],
      log: new URL(`solar-system/${id}.json`, LOGS),
      mediaBase: MEDIA,
      folder: `solar-system/${id}`,
    }
  // Art: an artist, a movement or school, or "compare".
  const art = artFile(id)
  if (art) return { id, category: 'art', data: [{ prefix: '', url: art }], log: new URL(`art/${id}.json`, LOGS), mediaBase: MEDIA, folder: `art/${id}` }
  const iso = name === 'territories' ? name : name.toUpperCase()
  return {
    id: iso,
    category: 'countries',
    data: [
      { prefix: '', url: new URL(`${iso}.json`, COUNTRIES) },
      { prefix: 'gov:', url: new URL(`gov/${iso}.json`, COUNTRIES) },
      { prefix: 'official:', url: new URL(`official/${iso}.json`, COUNTRIES) },
    ].filter((d) => existsSync(d.url)),
    log: new URL(`${iso}.json`, LOGS),
    mediaBase: new URL('countries/', MEDIA),
    folder: iso,
  }
}
