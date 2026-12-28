// Loading the Art section's data. The index (names, dates, small pictures) comes with the section;
// each artist's, movement's and school's file is its own small chunk, loaded when a page is opened.
import type { Artist, ArtIndex, Compare, Group, PaintingEntry } from './schema'
import indexJson from './data/index.json'

export const art = indexJson as unknown as ArtIndex
// The few large versions that are kept in the app itself (photographs from museums).
for (const p of art.paintings)
  if (p.large.url.startsWith('art-large/')) p.large.url = new URL(`${import.meta.env.BASE_URL}media/${p.large.url}`, location.href).href

const paintings = new Map(art.paintings.map((p) => [p.id, p]))
const artists = new Map(art.artists.map((a) => [a.id, a]))
const groups = new Map(art.groups.map((g) => [g.id, g]))
export const paintingOf = (id: string) => paintings.get(id)
export const textOnlyOf = (id: string) => art.textOnly.find((p) => p.id === id)
export const artistOf = (id: string) => artists.get(id)
export const groupOf = (id: string) => groups.get(id)

export const movements = art.groups.filter((g) => g.kind === 'movement')
export const schoolsOf = (movement: string) => art.groups.filter((g) => g.parent === movement)
/** The paintings of a school, or of a movement with all its schools. */
export function paintingsIn(group: string): PaintingEntry[] {
  const all = new Set([group, ...schoolsOf(group).map((g) => g.id)])
  return art.paintings.filter((p) => p.schools.some((s) => all.has(s)))
}
/** "12 paintings", "8 prints", or "20 works" when there are both. */
export const countOf = (list: PaintingEntry[]) => {
  const prints = list.filter((p) => p.print).length
  const word = !prints ? 'painting' : prints === list.length ? 'print' : 'work'
  return `${list.length} ${word}${list.length === 1 ? '' : 's'}`
}
export const paintingsBy = (artist: string) => art.paintings.filter((p) => p.artist === artist)
/** Who painted it, as the museum words it: "Johannes Vermeer", "Attributed to Rembrandt". */
export const makerOf = (p: PaintingEntry) => p.attribution ?? artistOf(p.artist)?.name ?? ''

export const smallUrl = (p: { small: string }) => `${import.meta.env.BASE_URL}media/${p.small}`

const artistFiles = import.meta.glob<{ default: Artist }>('./data/artists/*.json')
const groupFiles = import.meta.glob<{ default: Group }>('./data/groups/*.json')
export const loadArtist = async (id: string) => (await artistFiles[`./data/artists/${id}.json`]?.())?.default ?? null
export const loadGroup = async (id: string) => (await groupFiles[`./data/groups/${id}.json`]?.())?.default ?? null
const compareFile = import.meta.glob<{ default: Compare }>('./data/compare.json')
export const loadCompare = async (): Promise<Compare> => (await compareFile['./data/compare.json']?.())?.default ?? { sets: [], confused: [] }

export const mb = (bytes: number) => `${bytes < 9.5e6 ? (bytes / 1e6).toFixed(1) : Math.round(bytes / 1e6)} MB`
