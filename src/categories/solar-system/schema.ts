// The shape of one page's data file in the Solar System category (data/{id}.json: mars, moon, …).
// The validator (scripts/validate-solar.ts) checks every file against this, and the app's types come from it.
// Everything except `Numbers`, map positions and labels is text shown as it is written here.
import { z } from 'zod'
import { Media } from '../countries/schema.ts'

/** A line in a table: "Diameter" / "6,779 km" / "about half of Earth's (calculated)". */
const Row = z.object({ label: z.string(), value: z.string(), note: z.string().optional() })
export type Row = z.infer<typeof Row>

/** Most sections: a few numbers, one or two short paragraphs, perhaps a photo. */
const Block = z.object({ rows: z.array(Row).optional(), text: z.array(z.string()), media: z.array(Media).optional() })
export type Block = z.infer<typeof Block>

/** Simple phonetics of a foreign word (owner's rule), e.g. "Chang'e": stressed syllable in CAPS, and with an acute accent in Russian. */
const Say = z.object({ word: z.string(), simpleEn: z.string(), simpleRu: z.string() })

const MoonCard = z.object({
  id: z.string(),
  name: z.object({ en: z.string(), ru: z.string() }),
  discovered: z.string(), // "12 August 1877, by Asaph Hall"
  diameter: z.string(), // "22.2 km (average)"
  distance: z.string(), // from its planet
  orbit: z.string(), // time to go round once
  fact: z.string(), // one interesting fact, 1–3 sentences
  photo: Media.nullable(),
})

const Mission = z.object({
  date: z.string(), // "20 July 1969", "1976–1982"
  name: z.string(),
  who: z.string(), // "NASA (United States)"
  crew: z.string().optional(),
  result: z.string(), // one line: what it did, or how it failed
  say: Say.optional(),
  /** Only the important ones: opens when tapped. */
  more: z.object({ text: z.array(z.string()).min(1), media: z.array(Media) }).optional(),
})
export type Mission = z.infer<typeof Mission>

const Walker = z.object({
  name: z.string(),
  mission: z.string(), // "Apollo 11"
  dates: z.string(), // when on the surface: "21 July 1969 (UTC)"
  life: z.string(), // "1930–2012"
  fact: z.string().optional(),
  portrait: Media.nullable(),
})

const Site = z.object({
  name: z.string(),
  date: z.string(),
  who: z.string(), // country
  kind: z.enum(['crewed', 'robot']),
  lat: z.number(),
  lon: z.number(), // east positive, −180…180
})
export type Site = z.infer<typeof Site>

const Sea = z.object({
  en: z.string(), // "Sea of Tranquillity"
  latin: z.string(), // "Mare Tranquillitatis"
  ru: z.string(), // "Море Спокойствия"
  lat: z.number(),
  lon: z.number(),
  diameterKm: z.number(),
})
export type Sea = z.infer<typeof Sea>

export const Body = z.object({
  id: z.string(),
  kind: z.enum(['planet', 'moon', 'star']),
  names: z.object({ en: z.string(), ru: z.string() }),
  symbol: z.string().nullable(),
  hook: z.string(), // the one memorable line
  photo: Media,
  /** Key numbers of the first screen, in the order shown (5–8). */
  keys: z.array(Row).min(4).max(9),
  /** The same numbers as numbers, for the drawings and Compare. */
  numbers: z.object({
    diameterKm: z.number(),
    massEarths: z.number(),
    sunAu: z.number().optional(),
    dayHours: z.number().optional(),
    yearDays: z.number().optional(),
    moons: z.number().optional(),
  }),
  size: Block,
  distance: Block,
  dayYear: Block,
  inside: z.object({
    /** From the centre outwards; `outerKm` = distance of the layer's top from the centre. */
    layers: z.array(z.object({ name: z.string(), outerKm: z.number(), about: z.string() })).min(2),
    text: z.array(z.string()),
  }),
  surface: Block,
  moons: z
    .object({
      text: z.array(z.string()),
      cards: z.array(MoonCard),
      /** All other known moons, filled by a script from an official list. */
      others: z
        .object({ asOf: z.iso.date(), list: z.array(z.object({ name: z.string(), km: z.number().nullable(), year: z.number().nullable() })) })
        .optional(),
    })
    .optional(),
  rings: Block.optional(),
  missions: z.object({ text: z.array(z.string()), list: z.array(Mission) }),
  seeing: Block,
  records: z.array(z.string()).max(3),
  name: Block,
  actually: z.array(z.object({ belief: z.string(), truth: z.string() })),
  open: z.array(z.string()).max(3),
  photos: z.array(Media),
  /** What is happening now and what comes next (dated: re-check it). */
  now: z.object({ asOf: z.iso.date(), items: z.array(z.string()).min(1).max(8) }).optional(),

  // Only on the Moon's page.
  people: z.array(Walker).optional(),
  landings: z.object({ text: z.array(z.string()), sites: z.array(Site) }).optional(),
  how: z.object({ phases: Block, eclipses: Block, tides: Block, sameSide: Block }).optional(),
  formed: Block.optional(),
  seas: z.object({ text: z.array(z.string()), say: Say.optional(), list: z.array(Sea) }).optional(),
  discovered: z.array(z.string()).optional(),
})
export type Body = z.infer<typeof Body>

/** data/dwarfs.json: Pluto and the other dwarf planets, a small card each. */
export const Dwarfs = z.object({
  id: z.literal('dwarfs'),
  text: z.array(z.string()).min(1), // what a dwarf planet is, and why Pluto is one
  cards: z.array(
    z.object({
      id: z.string(),
      name: z.object({ en: z.string(), ru: z.string() }),
      say: Say.optional(),
      discovered: z.string(),
      diameter: z.string(),
      distance: z.string(), // from the Sun, average
      year: z.string(), // once round the Sun
      moons: z.string(), // "5; the largest is Charon"
      fact: z.string(), // one interesting fact, 1–3 sentences
      photo: Media.nullable(),
    }),
  ),
})
export type Dwarfs = z.infer<typeof Dwarfs>

/** data/index.json: everything on the main screen. Sizes and names have their own source log. */
export const SolarIndex = z.array(
  z.object({
    id: z.string(),
    kind: z.enum(['star', 'planet', 'moon', 'dwarf']),
    en: z.string(),
    ru: z.string(),
    /** True size; not needed for dwarf planets yet. */
    diameterKm: z.number().optional(),
    /** The planet this moon belongs to. */
    of: z.string().optional(),
  }),
)
export type SolarEntry = z.infer<typeof SolarIndex>[number]
