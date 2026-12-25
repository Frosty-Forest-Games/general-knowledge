// The sources of a page's facts, as the app loads them: public/sources/{category}/{id}.json,
// made by scripts/build-sources.ts from the source logs. The same format for every category.
export type SourceType = 'official' | 'reference' | 'press'

/** One page that supports a fact. */
export interface PageSource {
  /** Who publishes it: "Wikipedia: Nairobi". */
  name: string
  type: SourceType
  url: string
  /** The page's own words. */
  quote: string
  /** The day it was checked, 2026-12-25. */
  checked: string
  /** The government that controls it: such a source only shows that government's position. */
  state?: string
}

export interface FactSource {
  /** Where the fact stands in the data: "capitals.0.population", "gov:summary". */
  paths: string[]
  /** In a longer text: the words this entry supports. */
  covers?: string
  /** The quotes in plain English, when they are in another language. */
  says?: string
  /** A pronunciation made by a language's published rule. */
  rule?: string
  /** Our own calculation, and how it was made. */
  calc?: string
  /** Good sources disagree about this fact. */
  disputed?: boolean
  sources: PageSource[]
}
