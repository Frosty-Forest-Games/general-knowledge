// Whom a picture from Wikimedia Commons must credit, and under which licence. Shared by all scripts that fetch
// pictures (countries, Solar System, Timeline, Art) and by the check of all credits (scripts/check-credits.ts).
//
// Two things are easy to get wrong. (1) An old painting, building or coat of arms is free, but the photo or drawing of it
// can have a licence of its own; Commons' short answer then still says "Public domain". (2) The name in the field
// "Author" can be the painter's, while the licence asks for the photographer's.
// Where the rules below can't tell, a person has read the page and written the answer in scripts/credits-checked.json.
import { readFileSync } from 'node:fs'

const CHECKED: Record<string, { license?: string; author?: string }> = JSON.parse(readFileSync(new URL('credits-checked.json', import.meta.url), 'utf8'))

/** What to ask Commons for: the answer's pages are what this file reads. */
export const CREDIT_QUERY = 'prop=imageinfo|categories|revisions&rvprop=content&rvslots=main&cllimit=max&iiprop=url|size|mime|user|extmetadata'

export interface CommonsPage {
  title: string
  wiki: string
  categories: string[]
  user?: string
  meta: Record<string, string>
}
export const commonsPage = (page: any): CommonsPage => ({
  title: page.title,
  wiki: page.revisions?.[0]?.slots?.main?.['*'] ?? '',
  categories: (page.categories ?? []).map((c: any) => c.title.replace(/^Category:/, '')),
  user: page.imageinfo?.[0]?.user,
  meta: Object.fromEntries(Object.entries<any>(page.imageinfo?.[0]?.extmetadata ?? {}).map(([k, v]) => [k, String(v.value)])),
})

const ENTITIES: Record<string, string> = { amp: '&', quot: '"', apos: "'", nbsp: ' ', lt: '<', gt: '>' }
export const plain = (s = '') =>
  s
    .replace(/<(style|script)[^>]*>.*?<\/\1>/gs, '')
    .replace(/<[^>]*>/g, '')
    .replace(/&(\w+);/g, (all, name) => ENTITIES[name] ?? all)
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/[\u200b\u200e\u200f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(.+?)\s*\1$/, '$1') // Commons sometimes repeats it: "Unknown authorUnknown author"

/** An author's line as Commons has it, without the furniture of its pages: "(talk · contribs)", dates of signatures, file names, "[1]". */
export function tidyName(text = '') {
  return plain(text)
    .replace(/^No machine-readable author provided\. (.+?) assumed.*/, '$1')
    .replace(/^(?:The )?[oO]riginal uploader was (.+?) at (.+?)\.?$/, '$1 at $2')
    .replace(/^(?:File:)?[^:]+\.(?:jpe?g|png|svg|gif):\s*/i, '')
    .replace(/^(?:Original|Source file): /, '')
    .replace(/ Vector: /, '; vector: ')
    .replace(/: автор оригіналу(?= |;|$)/, '')
    .replace(/^Flickr user: (.+)/, '$1 (Flickr)')
    .replace(/^w:en:/, '')
    .replace(/ at wts wikivoyage/, ' at Wikivoyage')
    .replace(/\s*\(talk\)(?=\p{L})/gu, ', ')
    .replace(/\s*\(published under .*\)$/, '')
    .replace(/\s*[,;]?\s*(?:uploaded and )?derivative work:\s*/i, '; edited by ')
    .replace(/^; edited by /, '')
    .replace(/(Unknown author|Unknown artist)\1/g, '$1')
    .replace(/(^|[ -])(?::?\w\w:|w:en:)?user:\s*(?=\S)/gi, '$1')
    .replace(/\(WT-\w+\) /g, '')
    .replace(/\s*\((?:talk|user talk|discussion)[^)]*\)(?: ?\(Uploads\))?/gi, '')
    .replace(/\s*\[\d+\]/g, '')
    .replace(/\s*(?:dyskusja Mail )?\d\d:\d\d, \d+\.? \w+\.? \d{4} \(\w+\)/, '')
    .replace(/~commonswiki\b/g, '')
    .replace(/^(?:Original photo: ?|Photo: ?|photo© ?)/i, '')
    .replace(/\s*\/?\s*(?:License )?\(?CC[ -]BY(?:-SA)?(?:[ -]\d\.\d)?\)?(?: \(via Wikimedia Commons\))?\s*$/i, '')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,;:/]+|[\s,;:]+$|\s+\/$/g, '')
}
/** Only the name, to see whether there is one and to compare. */
const cleanName = (text = '') =>
  tidyName(text)
    .replace(/\(?(?:at )?https?:\/\/[^\s)]*\)?/g, '')
    .replace(/ at (?:the )?\w+ Wikipedia\.?/g, '')
    .trim()
const NOBODY =
  /^(own( work)?|self2?|unknown|unbekannt|anonym|not (identified|mentioned|stated|credited)|\(not mentioned\)|various|see |feel free|you may|this (file|image|vector)|i would|author$|img[ _]|if |please|derivative|https?:|www\.|[^\p{L}\p{N}]*$)|\bbot\b/iu
export const isName = (s = '') => s.length <= 140 && cleanName(s).length > 1 && !NOBODY.test(cleanName(s))

/** "CC BY-SA 4.0" and its page, if the photo or drawing has a licence of its own that asks for a name. */
export function ownLicence({ wiki, categories }: CommonsPage) {
  // {{Licensed-PD-Art|PD-old-100|cc-by-4.0}} isn't always in a category.
  const found = [
    ...categories.map((c) => /^CC-(BY(?:-SA)?)-(\d\.\d)(?:-migrated|,|$)/.exec(c)),
    /\{\{\s*Licensed[- ]PD[^}]*?\|\s*(?:\d=)?cc-(by(?:-sa)?)-(\d\.\d)/i.exec(wiki),
  ].filter((m) => !!m)
  const best = found.sort((a, b) => Number(b[2]) - Number(a[2]))[0]
  if (!best) return undefined
  const kind = best[1].toUpperCase()
  return { license: `CC ${kind} ${best[2]}`, licenseUrl: `https://creativecommons.org/licenses/${kind.toLowerCase()}/${best[2]}` }
}
export const needsName = (license = '') => !/^(Public domain|PD|CC0|No restr)/i.test(license)

const wikiName = (s = '') =>
  tidyName(
    s
      .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
      .replace(/\[https?:\S+ ([^\]]*)\]/g, '$1')
      .replace(/^.*User:/, '')
      .replace(/['{}]/g, ''),
  )

/** The person who gave the licence, and has to be named: as the page itself asks, else the photographer, else who uploaded their own work. */
export function licensor(page: CommonsPage): string | undefined {
  const { wiki, meta, user } = page
  const self = /\{\{\s*self\b(?:[^{}]|\{\{[^{}]*\}\})*\}\}/i.exec(wiki)?.[0] ?? ''
  const field = (text: string, name: string) => new RegExp(`\\|\\s*${name}\\s*=[ \\t]*((?:\\[\\[[^\\]]*\\]\\]|\\[[^\\]]*\\]|[^|\\n}])+)`, 'i').exec(text)?.[1]
  // On the page of an old work the author is its painter; anywhere else the author is also the one who gives the licence.
  const twoRights = /\{\{\s*(?:Licensed[- ])?PD-|\{\{\s*Art ?Photo|artwork license/i.test(wiki)
  const own = /\{\{\s*(own(?: work)?( by original uploader)?|self[- ]photographed|own photo\w*)\b/i.test(wiki)
  return [
    tidyName(meta.Attribution),
    wikiName(field(self, 'attribution')),
    wikiName(field(self, 'author')),
    wikiName(field(wiki, 'photographer')),
    wikiName(/\{\{\s*(?:own|self[- ]photographed)[^}]*\}\}[^\n]*?(\[\[User:[^\]]*\]\])/i.exec(wiki)?.[1]),
    twoRights ? undefined : tidyName(meta.Artist),
    own || (twoRights && self) ? user?.replace(/~commonswiki$/, '') : undefined,
  ].find((x) => isName(x))
}

const words = (s: string) =>
  new Set(
    s
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .match(/[\p{L}\p{N}]{3,}/gu) ?? [],
  )
const COMMON = new Set(
  'the and from via commons wikimedia wikipedia user photo photograph https http www com org own work license licence for government office'.split(' '),
)
/** Whether two ways of writing a name have a word in common ("Raimond Spekking" and "© Raimond Spekking / CC BY-SA 4.0"). */
export function sameName(a: string, b: string) {
  if (a.toLowerCase().includes(b.toLowerCase()) || b.toLowerCase().includes(a.toLowerCase())) return true
  const other = words(b)
  const solid = [a, b].map((s) => [...words(s)].join(''))
  if (
    [...words(a)].some((w) => w.length > 4 && !COMMON.has(w) && solid[1].includes(w)) ||
    [...other].some((w) => w.length > 4 && !COMMON.has(w) && solid[0].includes(w))
  )
    return true
  return [...words(a)].some((w) => !COMMON.has(w) && other.has(w))
}

/** The credit line of a picture. `author`: a name written by hand; it stays, and the licence's own name is added if it is another. */
export function creditOf(page: CommonsPage, author?: string) {
  const { meta } = page
  const checked = CHECKED[page.title]
  let license = plain(meta.LicenseShortName).replace(/^PDM.*/, 'Public domain') || 'Unknown'
  let licenseUrl: string | undefined = meta.LicenseUrl
  const own = needsName(license) ? undefined : license.startsWith('Public') ? ownLicence(page) : undefined
  if (checked?.license) license = checked.license
  else if (own) ({ license, licenseUrl } = own)
  if (checked?.author) return { license, licenseUrl, author: checked.author }
  const giver = licensor(page)
  const written = [author ?? '', tidyName(meta.Artist)].find((x) => isName(x))
  // Many anthems are played by a band of the American armed forces; Commons only names it under "performer".
  const band = /performer[^\n]*?((?:United States|U\.S\.) [\w ]*Band)\b/i.exec(page.wiki)?.[1]
  let name = written ?? giver ?? band ?? 'Unknown author'
  if (!checked && needsName(license) && giver && !sameName(name, giver))
    name = own ? `${name}; ${/\.svg$/i.test(page.title) ? 'drawing' : 'photo'}: ${giver}` : `${name}; ${giver}`
  return { license, licenseUrl, author: name }
}

/** A credit already in the app, as it should be, and what is wrong with it (nothing: an empty list). */
export function correctCredit(page: CommonsPage, old: { license?: string; licenseUrl?: string; author?: string }) {
  const license = old.license ?? ''
  const author = old.author ?? ''
  const should = creditOf(page, isName(author) ? tidyName(author) : undefined)
  const why: string[] = []
  // Free licences aren't corrected among themselves (CC0, "Public domain", "No restrictions").
  if (should.license !== license && (needsName(license) || needsName(should.license))) why.push('licence')
  if (CHECKED[page.title]?.author) {
    if (author !== should.author) why.push('name')
    return { why, ...should }
  }
  const giver = licensor(page)
  if (!CHECKED[page.title] && needsName(should.license) && giver && !sameName(author, giver)) why.push('name')
  // "Unknown author" is an answer; an empty field or the page's own remarks ("Own work", "See above") are not.
  const unknown = /^(unknown (?!\(see)|not identified|self-portrait)/i.test(author)
  if (!isName(author) && !unknown && isName(should.author)) why.push('unknown')
  else if (isName(author) && tidyName(author) !== author) why.push('tidy')
  return { why, ...should, author: should.author === 'Unknown author' && author ? author : should.author }
}
