// The shape of the Art section's data files. The validator (scripts/validate-art.ts) checks every file against this,
// and the app's types come from it.
//
// data/artists/{id}.json   an artist's page with all their paintings (each painting is stored once, here)
// data/groups/{id}.json    a movement, or a school inside a movement
// data/compare.json        ready-made comparisons
// data/index.json          made by scripts/build-art-index.ts: what lists, walls and the offline store need
import { z } from 'zod'

export const GENRES = {
  portrait: 'Portrait',
  'self-portrait': 'Self-portrait',
  'still-life': 'Still life',
  landscape: 'Landscape',
  seascape: 'Seascape',
  everyday: 'Everyday life',
  myth: 'Myth',
  religious: 'Religious',
  history: 'History',
} as const
export const GenreId = z.enum(Object.keys(GENRES) as [keyof typeof GENRES, ...(keyof typeof GENRES)[]])
export type GenreId = z.infer<typeof GenreId>

const Id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
/** A place on a picture: 0 = left or top edge, 1 = right or bottom edge. */
const Spot = { x: z.number().min(0).max(1), y: z.number().min(0).max(1) }

/** A larger version on Wikimedia's servers. */
const Remote = z.object({ url: z.url(), width: z.number().int(), bytes: z.number().int() })
export type Remote = z.infer<typeof Remote>

/** Only `commons` is written by hand; npm run art:media fills in the rest. */
export const Img = z.object({
  commons: z.string().startsWith('File:'),
  /** The small version in the app (about 50 KB), under public/media/. */
  small: z.string(),
  width: z.number().int(),
  height: z.number().int(),
  /** Loaded when a painting is opened; this is what Keep offline saves. */
  large: Remote,
  /** Loaded only when zoomed in far, and only online. */
  zoom: Remote.optional(),
  license: z.string(),
  author: z.string().optional(),
  source: z.string(),
})
export type Img = z.infer<typeof Img>

/** A telltale sign (`label`: our own short heading), marked on a real painting. */
const Sign = z.object({ label: z.string(), text: z.string(), painting: Id, ...Spot })
export type Sign = z.infer<typeof Sign>

const Say = z.object({ simpleEn: z.string(), simpleRu: z.string() })

export const Painting = z.object({
  id: Id,
  title: z.string(),
  /** The title in the painter's language, where it is well known. */
  original: z.string().optional(),
  date: z.string(), // "c. 1665", as the museum gives it
  /** The same date as years, for sorting. */
  from: z.number().int(),
  to: z.number().int(),
  /** Only when it isn't simply by the artist: "Attributed to Rembrandt", as the holding museum says. */
  attribution: z.string().optional(),
  technique: z.string(), // "Oil on canvas"
  size: z.string(), // "44.5 × 39 cm" (height × width)
  where: z.string(), // "Mauritshuis, The Hague"
  /** Only when they differ from the artist's schools. */
  schools: z.array(Id).optional(),
  genres: z.array(GenreId).min(1),
  subjects: z.array(Id),
  about: z.array(z.string()).min(1), // what is happening in it
  details: z.array(z.object({ label: z.string(), text: z.string(), ...Spot })),
  story: z.array(z.string()).optional(),
  img: Img,
})
export type Painting = z.infer<typeof Painting>

export const TIES = {
  teacher: 'Teacher',
  pupil: 'Pupil',
  friend: 'Friend',
  rival: 'Rival',
  family: 'Family',
  influence: 'Influenced by',
  influenced: 'Influenced',
  colleague: 'Colleague',
} as const

export const Artist = z.object({
  id: Id,
  name: z.string(),
  ru: z.string(),
  sort: z.string(), // "Vermeer, Johannes"
  say: Say.optional(),
  years: z.string(), // "1632–1675"
  born: z.number().int(),
  died: z.number().int(),
  country: z.string().regex(/^[A-Z]{3}$/),
  schools: z.array(Id).min(1),
  /** The painting shown beside the artist's name in lists. */
  face: Id,
  hook: z.string(),
  about: z.array(z.string()).min(1),
  places: z.array(z.object({ name: z.string(), when: z.string().optional() })),
  people: z.array(
    z.object({
      tie: z.enum(Object.keys(TIES) as [keyof typeof TIES, ...(keyof typeof TIES)[]]),
      name: z.string(),
      id: Id.optional(),
      note: z.string().optional(),
    }),
  ),
  signs: z.array(Sign).min(1),
  paintings: z.array(Painting).min(1).max(10),
})
export type Artist = z.infer<typeof Artist>

export const Group = z.object({
  id: Id,
  kind: z.enum(['movement', 'school']),
  /** The movement a school belongs to. */
  parent: Id.optional(),
  name: z.string(),
  ru: z.string().optional(),
  years: z.string(),
  from: z.number().int(),
  to: z.number().int(),
  place: z.string(),
  hook: z.string(),
  about: z.array(z.string()).min(1),
  before: z.array(z.string()), // what it grew out of or reacted against
  after: z.array(z.string()), // what followed
  extra: z.array(z.object({ label: z.string(), text: z.array(z.string()).min(1) })).optional(),
  signs: z.array(Sign).min(1),
  artists: z.array(z.object({ id: Id, note: z.string() })),
})
export type Group = z.infer<typeof Group>

const Side = z.object({ text: z.string(), ...Spot })
export const Compare = z.object({
  /** Same subject, different hands. */
  sets: z.array(z.object({ id: Id, label: z.string(), about: z.string(), paintings: z.array(z.object({ id: Id, note: z.string() })).min(2) })),
  /** Easily confused artists: pairs of paintings with the differences marked. */
  confused: z.array(
    z.object({
      id: Id,
      a: Id,
      b: Id,
      intro: z.array(z.string()).min(1),
      rounds: z.array(z.object({ a: Id, b: Id, points: z.array(z.object({ label: z.string(), a: Side, b: Side })).min(1) })).min(1),
    }),
  ),
})
export type Compare = z.infer<typeof Compare>

/** data/index.json */
export interface PaintingEntry {
  id: string
  title: string
  artist: string
  attribution?: string
  date: string
  from: number
  to: number
  schools: string[]
  country: string
  genres: GenreId[]
  subjects: string[]
  small: string
  width: number
  height: number
  large: Remote
  zoom?: Remote
}
export interface ArtistEntry {
  id: string
  name: string
  ru: string
  sort: string
  years: string
  born: number
  died: number
  country: string
  schools: string[]
  face: string
}
/** `pictures`: the paintings of its signs; they stand for the group on the main screen. */
export type GroupEntry = Pick<Group, 'id' | 'kind' | 'parent' | 'name' | 'ru' | 'years' | 'from' | 'to' | 'hook'> & { pictures: string[] }
export interface ArtIndex {
  groups: GroupEntry[]
  artists: ArtistEntry[]
  paintings: PaintingEntry[]
}
