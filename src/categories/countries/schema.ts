// The shape of one country's data file (data/{ISO3}.json).
// The validator (scripts/validate-data.ts) checks every file against this, and the
// app's TypeScript types are derived from it, so this file is the single source of truth.
import { z } from 'zod'

export const REGIONS = [
  'Northern Europe',
  'Western Europe',
  'Southern Europe',
  'Eastern Europe',
  'Caucasus',
  'Central Asia',
  'Middle East',
  'South Asia',
  'East Asia',
  'Southeast Asia',
  'Oceania',
  'North Africa',
  'West Africa',
  'Central Africa',
  'East Africa',
  'Southern Africa',
  'North America',
  'Central America & Caribbean',
  'South America',
] as const

export const CONTINENTS = ['Europe', 'Asia', 'Africa', 'North America', 'South America', 'Oceania'] as const

/** Licences we accept. Paintings, portraits of the dead and music must be public domain. */
export const FREE_LICENSES =
  /^(Public domain|PD|CC0|No restrictions|FAL|Free Art|OGL|GODL|European Parliament|Attribution$|CC BY(-SA)? \d\.\d|CC BY(-SA)? \d\.\d [A-Za-z]+|CC BY(-SA)?)/i
export const PUBLIC_DOMAIN = /^(Public domain|PD|CC0)/i

/**
 * A picture (or sound) stored in the project.
 * Only `commons` (+ optional title/year) is written by hand; scripts/fetch-media.ts
 * downloads the file and fills in file, license, author, source, width and height
 * from Wikimedia Commons. `commons: null` means the owner supplied the file themselves.
 */
export const Media = z.object({
  type: z.enum(['image', 'audio']).optional(), // default: image
  commons: z.string().nullable(),
  title: z.string().optional(),
  year: z.union([z.number(), z.string()]).optional(),
  file: z.string().optional(), // path under public/media/countries/
  thumb: z.string().optional(), // small version for lists and rows
  width: z.number().optional(),
  height: z.number().optional(),
  license: z.string().optional(),
  licenseUrl: z.string().optional(),
  author: z.string().optional(),
  source: z.string().optional(),
})

const Pronunciation = z.object({
  lang: z.string(), // ISO 639-1 code, e.g. "fi"
  language: z.string(), // "Finnish"
  script: z.string(), // the name in its own script
  latin: z.string(), // Latin transliteration (same as script for Latin alphabets)
  say: z.string().optional(), // what the speaker reads when the script is ambiguous (kana for Japanese)
  ipa: z.string().nullable(), // null when no source gives it
  simpleEn: z.string(), // stressed syllable in CAPS: "SWOH-mee"
  simpleRu: z.string(), // stress marked with an acute accent: "СУ́О-ми"
  audioFile: z.string().nullable(),
  audioBy: z.string().optional(),
  /** As in `Native`: no source gives a stressed syllable (Hausa, Yoruba and Igbo have tones instead). */
  stressUnknown: z.literal(true).optional(),
})

/**
 * A word in the country's own language, with simple phonetics (owner's rule: every
 * foreign word gets simplified English and Russian pronunciation).
 * If `text` is spelled the same as the English name, the app shows only the phonetics.
 */
export const Native = z.object({
  text: z.string(), // in its own script: "Suomenlinna", "თბილისი", "東京"
  latin: z.string().optional(), // transliteration, only for non-Latin scripts
  /** What the speaker reads aloud when `text` is ambiguous: kana for Japanese kanji (徳仁 → なるひと). */
  say: z.string().optional(),
  /** Only when it isn't the country's main language: "fr", or "fr/nl" for "Bruxelles / Brussel" (one per part). */
  lang: z.string().optional(),
  /** Sound file made by `npm run data:audio`, and who recorded it ("Computer voice (Microsoft)" or the speaker). */
  audio: z.string().optional(),
  audioBy: z.string().optional(),
  simpleEn: z.string(), // stressed syllable in CAPS: "SWOH-men-lin-nah"
  simpleRu: z.string(), // stress marked with an acute accent: "СУ́О-мен-лин-на"
  /** No source gives the stress of this word: written without CAPS and without an accent, and the app says so. */
  stressUnknown: z.literal(true).optional(),
})
export type Native = z.infer<typeof Native>

const City = z.object({
  name: z.string(),
  /** Only for countries with several capitals: "seat of government", "judicial capital"… */
  role: z.string().optional(),
  native: Native,
  lat: z.number(),
  lon: z.number(),
  population: z.number(),
  year: z.number(),
  location: z.string(),
  about: z.string(),
  founded: z.string().optional(),
  media: z.array(Media),
})

const Person = z.object({
  name: z.string(),
  native: Native, // the name in its own language/script, with phonetics
  years: z.string(),
  knownFor: z.string(),
  about: z.string(),
  portrait: Media.nullable(),
  works: z.array(z.object({ title: z.string(), year: z.union([z.number(), z.string()]).optional() })),
  media: z.array(Media),
})

export const WONDER_TYPES = ['castle', 'religious', 'monument', 'ancient', 'oldtown', 'mountain', 'water', 'nature'] as const

const Wonder = z.object({
  rank: z.number(),
  name: z.string(),
  native: Native,
  type: z.enum(WONDER_TYPES),
  natural: z.boolean(),
  lat: z.number(),
  lon: z.number(),
  location: z.string(),
  about: z.string(),
  built: z.string().nullable(),
  builtBy: z.string().nullable(),
  keyFact: z.string().nullable(),
  unesco: z.object({ listed: z.boolean(), year: z.number().nullable() }),
  media: z.array(Media),
})

const NatureItem = z.object({
  name: z.string(),
  native: Native,
  fact: z.string(), // "1,324 m", "550 km", "4,400 km²"
  note: z.string().optional(),
  image: Media.nullable(),
})

export const Country = z.object({
  /** "territory" is for later: overseas territories as full pages in the same format. */
  type: z.enum(['country', 'territory']),
  /** Territories only (unused for now): the owner country's code ("FRA"), a one-line legal status, and
   *  the same kind the map uses for territory shades (src/maps/territories.ts TerritoryKind). */
  parent: z.string().length(3).optional(),
  status: z.string().optional(),
  relationshipType: z.enum(['part', 'dependency', 'associated', 'disputed']).optional(),
  iso2: z.string().length(2),
  iso3: z.string().length(3),
  numericCode: z.string().length(3),
  names: z.object({
    en: z.string(),
    official: z.string().optional(),
    ru: z.string(),
    native: z.array(Pronunciation).min(1),
  }),
  /** The language most words on the page are in, when it isn't the first own-language name's (New Zealand: English, though Aotearoa comes first). */
  speechLang: z.string().optional(),
  region: z.enum(REGIONS),
  continent: z.enum(CONTINENTS),
  hook: z.string(),
  /** Usually one. Countries with several capitals list all of them, each with its `role` (owner's rule). */
  capitals: z.array(City).min(1),
  /** The 3 biggest cities NOT counting the capital(s) (owner's rule). */
  largestCities: z.array(City).max(3),
  population: z.object({ value: z.number(), year: z.number(), source: z.string() }),
  areaKm2: z.number(),
  borders: z.array(z.string().length(3)),
  seaNeighbours: z.array(z.string().length(3)),
  timeline: z
    .array(z.object({ date: z.string(), event: z.string() }))
    .min(2)
    .max(5),
  nationalDay: z.string(),
  flag: z.object({
    meaning: z.string(),
    adopted: z.string().optional(),
    /** A second flag shown beside the recognised one (owner's decision for Afghanistan): label says whose flag it is. */
    also: z.object({ label: z.string(), image: Media }).optional(),
  }),
  coatOfArms: z.object({ meaning: z.string(), image: Media.nullable() }),
  anthem: z.object({ native: Native, en: z.string(), note: z.string().optional(), audio: Media.nullable() }),
  currency: z.object({
    name: z.string(),
    native: Native,
    code: z.string().length(3),
    symbol: z.string(),
    subunit: z.string(),
    notesFeature: z.string().nullable(),
    media: z.array(Media),
  }),
  languages: z.array(z.string()).min(1),
  timeZones: z.array(z.string()).min(1),
  callingCode: z.string(),
  tld: z.string(),
  drivingSide: z.enum(['left', 'right']),
  exports: z
    .array(z.object({ item: z.string(), icon: z.string() }))
    .min(3)
    .max(5),
  economySummary: z.string(),
  religion: z.array(z.object({ name: z.string(), percent: z.number() })).min(1),
  religionYear: z.number(),
  ethnicGroups: z.array(z.string()).min(1).max(3),
  nature: z.object({
    highestPeak: NatureItem,
    longestRiver: NatureItem.nullable(),
    largestLake: NatureItem.nullable(),
    climate: z.string(),
  }),
  people: z.object({
    artists: z.array(Person),
    writers: z.array(Person),
    composers: z.array(Person),
    historical: z.array(Person),
    directors: z.array(Person), // film directors
  }),
  wonders: z.array(Wonder).max(10),
  /** Three national dishes. */
  dishes: z.array(z.object({ name: z.string(), native: Native, about: z.string(), image: Media.nullable() })).length(3),
  extras: z.object({
    sport: z.string(),
    contribution: z.string(),
  }),
  /** Recent news (owner's rule): sport results, single events, anything from the last year or so,
   *  in one dated block, kept apart from lasting facts (which stay in the main text). */
  recent: z.object({ asOf: z.string(), items: z.array(z.string()).min(1).max(6) }).optional(),
  /** Map override so overseas territories don't wreck the zoom: [[west, south], [east, north]].
   *  West bigger than east means the box crosses the 180° line (Fiji: [[176, -21], [-178, -12]]). */
  mapBounds: z.tuple([z.tuple([z.number(), z.number()]), z.tuple([z.number(), z.number()])]).optional(),
  /** Where facts came from, for the accuracy check. */
  sources: z.array(z.string()),
})

export type Country = z.infer<typeof Country>
export type Media = z.infer<typeof Media>
export type Region = (typeof REGIONS)[number]

/** One row of data/index.json: enough to draw lists, search and maps without loading every file. */
export const IndexEntry = z.object({
  iso3: z.string().length(3),
  iso2: z.string().length(2),
  numericCode: z.string(),
  en: z.string(),
  ru: z.string(),
  /** The main own-language name (= natives[0].text), shown in lists unless spelled like the English name. */
  native: z.string(),
  /** Every own-language name, main one first (scripts/native-names.json, or the full file's names.native). */
  natives: z.array(z.object({ text: z.string(), lang: z.string(), latin: z.string().optional() })).min(1),
  speechLang: z.string().optional(), // copied from the country file (see Country.speechLang)
  region: z.enum(REGIONS),
  lat: z.number(), // a central point, for markers on maps
  lon: z.number(),
  capitals: z.array(z.object({ en: z.string(), ru: z.string(), lat: z.number(), lon: z.number(), role: z.string().optional() })).min(1),
  status: z.enum(['un', 'observer', 'partial']),
  hasData: z.boolean(),
  /** For countries with a full file: how many quiz cards of each picture kind it gives (quizItems.ts). */
  quiz: z.object({ coat: z.number(), cities: z.number(), portraits: z.number(), paintings: z.number(), wonders: z.number(), pins: z.number() }).optional(),
})
export type IndexEntry = z.infer<typeof IndexEntry>

/**
 * Government: one small file per country (data/gov/{ISO3}.json), kept apart from the country
 * files so every country has it (short pages too) and office holders can be re-checked in one go.
 */
const Leader = z.object({
  role: z.string(), // "King", "President", "Prime Minister"
  name: z.string(),
  ru: z.string(), // the name as it is written in Russian
  native: Native.optional(), // the name in its own language, with phonetics (not for English names)
  since: z.string(), // "September 2022"
  headOf: z.enum(['state', 'government', 'both']).optional(),
  main: z.boolean().optional(), // holds the most power
  power: z.string(), // one or two short sentences: what the office really does
  portrait: Media.nullable(),
})
export const Government = z.object({
  iso3: z.string().length(3),
  system: z.string(), // "Semi-presidential republic"
  summary: z.string(), // 2–3 sentences: who really holds power
  leaders: z.array(Leader).min(1).max(3),
  checked: z.string(), // "December 2026": when the office holders were last checked
  sources: z.array(z.string()).min(1),
})
export type Government = z.infer<typeof Government>

/**
 * Official (formal) name, one small file per country (data/official/{ISO3}.json): "Kingdom of Sweden",
 * "Королевство Швеция", "Konungariket Sverige". `en`/`ru` are null when the official name is just the short one.
 */
export const OfficialName = z.object({
  iso3: z.string().length(3),
  en: z.string().nullable(),
  ru: z.string().nullable(),
  native: z.array(Native.extend({ lang: z.string() })),
})
export type OfficialName = z.infer<typeof OfficialName>
