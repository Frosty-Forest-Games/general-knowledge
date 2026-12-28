// The shape of the Timeline's data files (spec: docs/TIMELINE_SPEC.md).
//   data/years/{year}.json   everything that belongs to one year
//   data/ongoing.json        things that lasted several years and have no page in a year file (reigns, long wars, eras)
//   data/people/{id}.json    one person, entered once; ages and overlaps are calculated from it
//   data/index.json          made by scripts/build-timeline-index.ts: what the slider and the lists need
// Items are kept by id, not in a list, so that a source log's paths never move.
// The validator (scripts/validate-timeline.ts) checks every file against this.
import { z } from 'zod'
import { Media, Native } from '../countries/schema.ts'

/** In display order (section 4 of the spec). */
export const REGIONS = {
  europe: 'Europe',
  russia: 'Russia',
  caucasus: 'Georgia and the Caucasus',
  'north-america': 'North America',
  'latin-america': 'Latin America',
  'east-asia': 'East and Southeast Asia',
  'south-asia': 'South Asia',
  'middle-east': 'Middle East',
  africa: 'Africa',
  pacific: 'Australia and the Pacific',
} as const
export type Region = keyof typeof REGIONS
const RegionId = z.enum(Object.keys(REGIONS) as [Region, ...Region[]])

/** The switches. */
export const KINDS = { event: 'Events', discovery: 'Discoveries and inventions', creation: 'Creations' } as const
export type Kind = keyof typeof KINDS
const KindId = z.enum(['event', 'discovery', 'creation'])

/** "1884", "1884-11" or "1884-11-15", in the modern (Gregorian) calendar. */
const DateText = z.string().regex(/^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/)
/** Today's country or countries, the main one first: links to the country's page. */
const Countries = z.array(z.string().regex(/^[A-Z]{3}$/)).min(1)
const Id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)

/** A foreign word with its simple English and Russian pronunciation, as in Countries. The language is always given here: a year has no main one. */
const Word = Native.extend({ lang: z.string() })
export type Word = z.infer<typeof Word>

const Article = z.object({
  title: z.string(),
  /** One short line for the lists. */
  line: z.string(),
  /** What it is: 1–3 short paragraphs. */
  what: z.array(z.string()).min(1).max(3),
  /** Why it mattered, to the world or to its own country: 1–2 short paragraphs. */
  why: z.array(z.string()).min(1).max(2),
  region: RegionId,
  country: Countries,
  picture: Media.nullable(),
  /** Ids of people with a page in the Timeline who made it or took part. */
  people: z.array(Id).optional(),
  /** The title in its own language where it isn't English («Братья Карамазовы»), with its pronunciation. */
  original: Word.optional(),
  /** Other foreign names in the title, the line or the maker: `label` is the name as we spell it. People with a page have theirs there. */
  names: z.array(z.object({ label: z.string(), native: Word })).max(6).optional(),
})
/** Shown under "Going on at the time" in every year it covers. */
const Span = z.object({ from: z.number().int(), to: z.number().int(), what: z.string() })

export const Item = Article.extend({
  kind: KindId,
  /** The day it happened, was published, premiered, opened or finished. */
  date: DateText,
  /** The date is not certain: shown as "around 1884". */
  approx: z.boolean().optional(),
  /** Our own label: "Novel", "Painting", "Building", "War"… */
  form: z.string(),
  /** Who made it, as shown: "Vincent van Gogh". */
  by: z.string().optional(),
  highlight: z.boolean(),
  /** An event that people everywhere, or in a whole region, lived through: listed on the pages of people alive then. */
  major: z.boolean().optional(),
  span: Span.optional(),
})
export type Item = z.infer<typeof Item>

export const Ongoing = Article.extend({ form: z.string(), span: Span })
export type Ongoing = z.infer<typeof Ongoing>

export const YearFile = z.object({
  year: z.number().int().min(1800).max(2000),
  /** A genuinely surprising pair in this year, shown at the top. Left out when there is no good one. */
  pair: z.object({ of: z.array(Id).length(2), text: z.string() }).optional(),
  items: z.record(Id, Item),
})
export type YearFile = z.infer<typeof YearFile>

export const OngoingFile = z.object({ items: z.record(Id, Ongoing) })
export type OngoingFile = z.infer<typeof OngoingFile>

export const Person = z.object({
  id: Id,
  name: z.string(),
  /** The name in its own language, with its pronunciation (English names too, as in Countries). */
  native: Word,
  ru: z.string(),
  /** "around 1840": the birth date is not certain. */
  bornApprox: z.boolean().optional(),
  born: DateText,
  /** null: still alive. */
  died: DateText.nullable(),
  region: RegionId,
  country: Countries,
  /** A few words: "Russian novelist". */
  known: z.string(),
  /** A short introduction. */
  intro: z.array(z.string()).min(1).max(3),
  portrait: Media.nullable(),
  /** In how many languages Wikipedia has an article (dev/timeline_fame.py): only for choosing who is shown first, never shown. */
  wikis: z.number().int().positive().optional(),
})
export type Person = z.infer<typeof Person>

/** data/index.json */
export interface IndexItem {
  id: string
  /** null: from ongoing.json */
  year: number | null
  kind: Kind
  date?: string
  approx?: boolean
  title: string
  line: string
  form: string
  region: Region
  country: string[]
  highlight: boolean
  major?: boolean
  people?: string[]
  span?: { from: number; to: number; what: string }
  thumb?: string
}
export interface IndexPerson {
  id: string
  name: string
  ru: string
  born: number
  died: number | null
  bornApprox?: boolean
  region: Region
  country: string[]
  known: string
  /** Pronunciation: English and Russian. */
  say: [string, string]
  wikis: number
  thumb?: string
}
export interface TimelineIndex {
  /** Finished decades, by their first year. The slider covers only these. */
  decades: number[]
  items: IndexItem[]
  people: IndexPerson[]
}
