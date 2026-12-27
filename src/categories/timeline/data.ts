// The Timeline's data and the calculations on it. index.json holds what the slider and the lists need;
// the articles and people's introductions are small files, loaded when a page is opened.
import indexJson from './data/index.json'
import { KINDS, REGIONS, type IndexItem, type IndexPerson, type Item, type Kind, type Ongoing, type OngoingFile, type Person, type Region, type TimelineIndex, type YearFile } from './schema'

const index = indexJson as unknown as TimelineIndex
export const items = index.items
export const people = index.people
export const itemOf = (id: string) => items.find((i) => i.id === id)
export const personOf = (id: string) => people.find((p) => p.id === id)

/** The years the slider covers: only the finished decades. The year 2000 comes with the 1990s. */
export const FIRST = Math.min(...index.decades)
export const LAST = Math.max(...index.decades) === 1990 ? 2000 : Math.max(...index.decades) + 9
export const clampYear = (y: number) => Math.min(LAST, Math.max(FIRST, Math.round(y)))
export const COVERED = `${FIRST}–${LAST}`

const yearLoaders = import.meta.glob<{ default: YearFile }>('./data/years/*.json')
const personLoaders = import.meta.glob<{ default: Person }>('./data/people/*.json')
export const loadYear = async (year: number | string): Promise<YearFile | null> => (await yearLoaders[`./data/years/${year}.json`]?.())?.default ?? null
export const loadPerson = async (id: string): Promise<Person | null> => (await personLoaders[`./data/people/${id}.json`]?.())?.default ?? null
/** An item's article, whichever file it is in. */
export async function loadItem(i: IndexItem): Promise<Item | Ongoing | null> {
  const file = i.year === null ? ((await import('./data/ongoing.json')).default as unknown as OngoingFile) : await loadYear(i.year)
  return file?.items[i.id] ?? null
}
/** The page whose source log holds this item's sources. */
export const pageOf = (i: IndexItem) => String(i.year ?? 'ongoing')

export const kinds = Object.keys(KINDS) as Kind[]
export const regions = Object.keys(REGIONS) as Region[]

/** Things of this kind that belong to the year. */
export const inYear = (year: number, kind?: Kind) => items.filter((i) => i.year === year && (!kind || i.kind === kind))

/** What lasted several years and covers this one. Something that belongs to this very year is shown there, not here. */
export const goingOn = (year: number) => items.filter((i) => i.span && i.year !== year && i.span.from <= year && year <= i.span.to)

/** For a year without anything of a kind: the highlight of the nearest earlier year that has one. */
export function earlier(year: number, kind: Kind) {
  for (let y = year - 1; y >= FIRST; y--) {
    const found = inYear(y, kind)
    if (found.length) return { item: found.find((i) => i.highlight) ?? found[0], years: year - y }
  }
  return null
}

export const isAlive = (p: IndexPerson, year: number) => p.born <= year && (p.died === null || year <= p.died)
/** The age reached in that year. */
export const ageIn = (p: { born: number }, year: number) => year - p.born

/** "14 March 1883", "March 1883", "around 1883" */
export function dateText(date: string, approx = false) {
  const [y, m, d] = date.split('-').map(Number)
  const text = m ? new Date(Date.UTC(y, m - 1, d || 1)).toLocaleDateString('en-GB', { timeZone: 'UTC', year: 'numeric', month: 'long', ...(d && { day: 'numeric' }) }) : String(y)
  return approx ? `around ${text}` : text
}
export const spanText = (s: { from: number; to: number }) => (s.from === s.to ? String(s.from) : `${s.from}–${s.to}`)
export const lifeText = (p: IndexPerson) => `${p.bornApprox ? 'around ' : ''}${p.born}–${p.died ?? ''}`

/** Letters only, without accents and stress marks, for the search. */
const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
export function findPeople(query: string) {
  const words = plain(query).split(/\s+/).filter(Boolean)
  return people.filter((p) => words.every((w) => plain(`${p.name} ${p.ru}`).split(/[\s-]+/).some((x) => x.startsWith(w)))).sort((a, b) => a.name.localeCompare(b.name))
}

/** People alive at the same time, closest in age first and from different parts of the world. */
export function contemporaries(p: IndexPerson, max = 8) {
  const end = (x: IndexPerson) => x.died ?? 9999
  const near = people
    .filter((x) => x.id !== p.id && Math.min(end(x), end(p)) - Math.max(x.born, p.born) >= 15)
    .sort((a, b) => Math.abs(a.born - p.born) - a.wikis / 10 - (Math.abs(b.born - p.born) - b.wikis / 10) || a.id.localeCompare(b.id))
  const chosen: IndexPerson[] = []
  for (const each of [1, 2, 9]) for (const x of near) if (chosen.length < max && !chosen.includes(x) && chosen.filter((c) => c.region === x.region).length < each) chosen.push(x)
  return chosen.sort((a, b) => a.born - b.born)
}
