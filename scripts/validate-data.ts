// Checks every country file. Run: node scripts/validate-data.ts
// Errors (✗) must be fixed; warnings (!) are worth a look.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import sharp from 'sharp'
import { RULES, SOUND, ruleFor } from './media-rules.ts'
import { soundMark } from './sound-mark.ts'
import { checkSources } from './source-check.ts'
import { checkArt } from './validate-art.ts'
import { checkSolar } from './validate-solar.ts'
import { checkTimeline } from './validate-timeline.ts'
import { Country, Government, OfficialName, IndexEntry, FREE_LICENSES, PUBLIC_DOMAIN } from '../src/categories/countries/schema.ts'

const DATA_DIR = new URL('../src/categories/countries/data/', import.meta.url)
const MEDIA_DIR = new URL('../public/media/countries/', import.meta.url)

const index = IndexEntry.array().parse(JSON.parse(readFileSync(new URL('index.json', DATA_DIR), 'utf8')))
const known = new Set(index.map((e) => e.iso3))
const seaZones: Record<string, string[]> = JSON.parse(readFileSync(new URL('sea-neighbours.json', import.meta.url), 'utf8'))
const files = readdirSync(DATA_DIR).filter((f) => /^[A-Z]{3}\.json$/.test(f))

let errors = 0
let warnings = 0
const err = (iso: string, msg: string) => (errors++, console.log(`  ✗ ${iso}: ${msg}`))
const warn = (iso: string, msg: string) => (warnings++, console.log(`  ! ${iso}: ${msg}`))
const words = (s: string) => s.split(/\s+/).filter(Boolean).length

// Media: downloaded, licensed, and public domain where required.
/** Words' sound files (data:audio): the file exists; "A / B" has one language per part; Japanese kanji have a kana reading. */
function checkSound(iso: string, n: any, where: string, mainLang: string) {
  const langs = (n.lang ?? mainLang).split('/')
  if (n.lang && langs.length > 1 && langs.length !== n.text.split(' / ').length)
    err(iso, `${where}: lang "${n.lang}" needs one language per part of "${n.text}"`)
  if (langs[0] === 'ja' && /[\u4e00-\u9fff]/.test(n.text) && !n.say) err(iso, `${where}: "${n.text}" needs \`say\` in kana (kanji have several readings)`)
  if (n.audio && !existsSync(new URL(n.audio, MEDIA_DIR))) err(iso, `${where}: sound file ${n.audio} is missing (run npm run data:audio -- ${iso})`)
  if (n.audio && !n.audio.endsWith(`-${soundMark(n.text, langs, n.say)}.m4a`))
    err(iso, `${where}: sound file ${n.audio} was made for another word (run npm run data:audio -- ${iso})`)
  if (!n.audio) warn(iso, `${where}: "${n.text}" has no sound file yet (npm run data:audio -- ${iso})`)
}

/** Our own working remarks ("was not checked", "I found no…", picture licences) belong in CONTENT-NOTES.md, never in the text readers see. */
const WORKING_NOTE =
  /not checked|could not be checked|(year|years|dates|area|length)[^.;]{0,60} (was |were )?not found|\bfree[- ]licen[cs]|public-domain recording|\b(we|I) (found|could|did not|have not|couldn)\b|sources (I|we) (found|could)/
function checkWorkingNotes(iso: string, node: any, path = '') {
  if (typeof node === 'string') {
    if (WORKING_NOTE.test(node)) err(iso, `${path}: working note in the text: "${node.match(WORKING_NOTE)![0]}"`)
  } else if (node && typeof node === 'object')
    for (const [k, v] of Object.entries(node)) if (k !== 'sources') checkWorkingNotes(iso, v, path ? `${path}.${k}` : k)
}

/** English and Russian phonetics must stress the same syllable, and Russian must have no Latin look-alike letters or stress marks on consonants. */
function checkStress(iso: string, n: any, where: string) {
  const ru = (n.simpleRu ?? '')
    .normalize('NFD')
    .replace(/и\u0306/g, 'й')
    .replace(/И\u0306/g, 'Й')
    .replace(/([её])\u0308?/gi, 'е')
  if (ru.split(/[\s-]+/).some((w: string) => /[a-z]/i.test(w) && /[а-я]/i.test(w))) err(iso, `${where}: "${n.simpleRu}" mixes Latin and Russian letters`)
  // A stressed р between consonants is a syllable of its own (др́жавна, ср́бия).
  if (/[бвгджзйклмнпстфхцчшщь]\u0301/i.test(ru) || /[аеиоуыэюя]р\u0301/i.test(ru)) err(iso, `${where}: "${n.simpleRu}" has the stress mark on a consonant`)
  // English readers say "gee" as "jee": a hard g is written "ghee".
  if (/(^|[\s-])gee/i.test(n.simpleEn ?? '')) warn(iso, `${where}: "${n.simpleEn}": write a hard g as "ghee", a soft one as "jee"`)
  const en = (n.simpleEn ?? '').split(/\s+/)
  const words = ru.split(/\s+/)
  if (en.length !== words.length) return
  en.forEach((w: string, i: number) => {
    const syllables = w.split('-').filter((x) => /[aeiouyü]/i.test(x))
    const caps = syllables.flatMap((x, k) => (x === x.toUpperCase() ? [k] : []))
    let k = -1
    const marks: number[] = []
    // A long vowel written double (Балду́угийн, -ла́а) is one syllable when the English form has fewer.
    const count = (words[i].match(/[аеиоуыэюяүө]/gi) ?? []).length
    const word =
      count > syllables.length
        ? words[i].replace(/([аеиоуыэюяүө])(\u0301?)\1(\u0301?)/gi, (_m: string, v: string, s1: string, s2: string) => v + (s1 || s2))
        : words[i]
    for (const ch of word) {
      if (/[аеиоуыэюяүө]/i.test(ch)) k++
      else if (ch === '\u0301') marks.push(k)
    }
    if (/р\u0301/i.test(words[i])) return
    if (syllables.length === k + 1 && caps.length === 1 && marks.length === 1 && caps[0] !== marks[0])
      err(iso, `${where}: "${w}" and "${n.simpleRu.split(/\s+/)[i]}" stress different syllables`)
  })
}

function checkMedia(iso: string, m: any, where: string, mustBePD = false) {
  if (!m) return
  if (!m.file) return err(iso, `${where}: not downloaded yet — run node scripts/fetch-media.ts ${iso}`)
  if (!existsSync(new URL(m.file, MEDIA_DIR))) err(iso, `${where}: file missing (${m.file})`)
  if (m.commons === null) return // supplied by the owner for personal use
  if (!m.license || !m.source) return err(iso, `${where}: no licence or source`)
  if (/^https?:\/\//.test(m.author ?? '')) warn(iso, `${where}: author is a web address — write the real name by hand`)
  else if ((m.author ?? '').length > 80 || /^(.+?)\s*\1$/.test(m.author ?? ''))
    warn(iso, `${where}: author looks messy ("${(m.author ?? '').slice(0, 40)}…") — write the real name by hand`)
  if (!FREE_LICENSES.test(m.license)) err(iso, `${where}: licence "${m.license}" is not a free licence`)
  else if (mustBePD && !PUBLIC_DOMAIN.test(m.license)) err(iso, `${where}: must be public domain, is "${m.license}"`)
}

const countries = new Map<string, Country>()
for (const f of files) {
  const iso = f.slice(0, 3)
  const raw = JSON.parse(readFileSync(new URL(f, DATA_DIR), 'utf8'))
  const parsed = Country.safeParse(raw)
  if (!parsed.success) {
    for (const issue of parsed.error.issues) err(iso, `${issue.path.join('.') || '(file)'} — ${issue.message}`)
    continue
  }
  countries.set(iso, parsed.data)
}

for (const [iso, c] of countries) {
  if (c.iso3 !== iso) err(iso, `file name doesn't match iso3 "${c.iso3}"`)
  checkWorkingNotes(iso, c)
  if (c.parent && !known.has(c.parent)) err(iso, `parent "${c.parent}" is not a known country`)
  if (c.type === 'country' && c.parent) err(iso, 'a country has no parent (only territories do)')
  if (c.type === 'territory' && !c.parent) err(iso, 'a territory needs a parent country')
  const entry = index.find((e) => e.iso3 === iso)
  // Territories aren't among the 197, so they aren't in index.json.
  if (!entry) {
    if (c.type !== 'territory') err(iso, 'not in index.json')
  } else {
    if (!entry.hasData) warn(iso, 'index.json says hasData: false — run node scripts/build-index.ts')
    if (entry.region !== c.region) err(iso, `region "${c.region}" differs from index.json "${entry.region}"`)
  }

  // Borders point back to each other.
  for (const b of [...c.borders, ...c.seaNeighbours]) if (!known.has(b)) err(iso, `unknown neighbour code ${b}`)
  for (const b of c.borders) {
    const other = countries.get(b)
    if (other && !other.borders.includes(iso)) err(iso, `borders ${b}, but ${b} doesn't border ${iso}`)
  }
  // Sea neighbours: 200-nautical-mile zones that meet or overlap, without land neighbours (scripts/sea-neighbours.json).
  if (c.type === 'country') {
    const want = (seaZones[iso] ?? []).filter((x) => !c.borders.includes(x))
    const missing = want.filter((x) => !c.seaNeighbours.includes(x))
    const extra = c.seaNeighbours.filter((x) => !want.includes(x))
    if (missing.length) err(iso, `seaNeighbours is missing ${missing.join(', ')} (scripts/sea-neighbours.json)`)
    if (extra.length) err(iso, `seaNeighbours should not list ${extra.join(', ')} (scripts/sea-neighbours.json)`)
  }

  // Cities.
  for (const city of [...c.capitals, ...c.largestCities]) {
    if (!city.lat && !city.lon) err(iso, `city ${city.name} has no coordinates`)
    if (words(city.about) > 120) warn(iso, `city ${city.name}: "about" is ${words(city.about)} words (max ~120)`)
    if (!city.media.length) warn(iso, `city ${city.name} has no photo`)
  }
  if (c.largestCities.some((x) => c.capitals.some((cap) => cap.name === x.name)))
    err(iso, 'a capital is repeated in largestCities (list the 3 biggest besides it)')
  if (c.capitals.length > 1 && c.capitals.some((cap) => !cap.role)) err(iso, 'with several capitals, each needs a "role"')
  if (c.largestCities.length < 3) warn(iso, `only ${c.largestCities.length} cities besides the capital (expected 3)`)

  // Pronunciation: stress must be marked, in the country name and in every native word.
  const natives: { where: string; n: { text: string; simpleEn: string; simpleRu: string; stressUnknown?: true } }[] = []
  const collect = (node: any, path: string) => {
    if (Array.isArray(node)) node.forEach((v, i) => collect(v, `${path}.${i}`))
    else if (node && typeof node === 'object') {
      if ('simpleEn' in node && 'simpleRu' in node && 'text' in node) natives.push({ where: path, n: node })
      else for (const [k, v] of Object.entries(node)) collect(v, path ? `${path}.${k}` : k)
    }
  }
  collect(c, '')
  for (const { where, n } of natives) {
    if (n.stressUnknown) {
      if (/[A-Z]{2}/.test(n.simpleEn) || n.simpleRu.includes('\u0301')) err(iso, `${where}: "stressUnknown" but a stressed syllable is marked`)
    } else {
      if (n.simpleEn === n.simpleEn.toLowerCase()) err(iso, `${where}: "${n.simpleEn}" has no CAPS stressed syllable`)
      if (!n.simpleRu.includes('\u0301')) err(iso, `${where}: "${n.simpleRu}" has no stress mark (́)`)
    }
    checkSound(iso, n, where, c.speechLang ?? c.names.native[0].lang)
    checkStress(iso, n, where)
  }
  for (const n of c.names.native) checkSound(iso, { text: n.script, say: n.say, audio: n.audioFile ?? undefined }, `names.native ${n.lang}`, n.lang)
  for (const n of c.names.native) checkStress(iso, n, `names.native ${n.lang}`)
  for (const n of c.names.native) {
    if (n.stressUnknown) {
      if (/[A-Z]{2}/.test(n.simpleEn) || /[\u0301]/.test(n.simpleRu)) err(iso, `names.native ${n.lang}: "stressUnknown" but a stressed syllable is marked`)
      continue
    }
    if (!/[A-Z]{2,}|^[A-Z][a-z]*$/.test(n.simpleEn) || n.simpleEn === n.simpleEn.toLowerCase())
      err(iso, `${n.lang}: simpleEn "${n.simpleEn}" has no CAPS stressed syllable`)
    if (!n.simpleRu.includes('́')) err(iso, `${n.lang}: simpleRu "${n.simpleRu}" has no stress mark (́)`)
    if (n.ipa && !n.ipa.includes('ˈ') && n.ipa.split(/[.\s]/).length > 1) warn(iso, `${n.lang}: IPA "${n.ipa}" has no stress mark`)
  }

  // Numbers.
  const religionTotal = c.religion.reduce((s, r) => s + r.percent, 0)
  if (religionTotal > 100.5 || religionTotal < 90) warn(iso, `religion adds up to ${religionTotal}%`)
  if (c.population.year < 2020) warn(iso, `population figure is from ${c.population.year}`)

  // Recent news belongs in the dated "recent" block, not in lasting text (owner's rule).
  const lastYear = new Date().getFullYear() - 1
  const recentYear = (t: string) => (t.match(/\b(19|20)\d{2}\b/g) ?? []).some((y) => +y >= lastYear)
  const lasting: [string, string][] = [
    ['hook', c.hook],
    ['extras.sport', c.extras.sport],
    ['extras.contribution', c.extras.contribution],
    ['economySummary', c.economySummary],
    ...c.timeline.map((t, i) => [`timeline ${i + 1}`, `${t.date} ${t.event}`] as [string, string]),
  ]
  for (const [where, text] of lasting)
    if (recentYear(text)) warn(iso, `${where} mentions ${lastYear} or later: move recent news to "recent" (keep lasting achievements)`)
  if (c.recent) for (const item of c.recent.items) if (words(item) > 60) warn(iso, `recent: an item is ${words(item)} words (keep each short)`)

  // Wonders.
  c.wonders.forEach((w, i) => {
    if (w.rank !== i + 1) err(iso, `wonder "${w.name}" has rank ${w.rank}, expected ${i + 1}`)
    if (!w.natural && !w.built) warn(iso, `wonder "${w.name}" is man-made but has no "built"`)
    if (w.natural && !w.keyFact) warn(iso, `wonder "${w.name}" is natural but has no keyFact`)
    if (w.unesco.listed && !w.unesco.year) err(iso, `wonder "${w.name}" is UNESCO-listed without a year`)
    if (words(w.about) > 120) warn(iso, `wonder "${w.name}": "about" is ${words(w.about)} words`)
    if (!w.media.length) warn(iso, `wonder "${w.name}" has no photo`)
  })

  // People.
  for (const [group, list] of Object.entries(c.people)) {
    if (list.length !== 3) warn(iso, `${group}: ${list.length} people (expected 3)`)
    for (const p of list) {
      if (words(p.about) > 120) warn(iso, `${p.name}: "about" is ${words(p.about)} words`)
      if (!p.portrait) warn(iso, `${p.name} has no portrait (initials will be shown)`)
    }
  }

  const check = (m: any, where: string, mustBePD = false) => checkMedia(iso, m, where, mustBePD)
  check(c.coatOfArms.image, 'coat of arms')
  check(c.anthem.audio, 'anthem audio', true)
  c.currency.media.forEach((m, i) => check(m, `currency media ${i + 1}`))
  for (const city of [...c.capitals, ...c.largestCities]) city.media.forEach((m) => check(m, `city ${city.name}`))
  for (const [group, list] of Object.entries(c.people))
    for (const p of list) {
      // An artist's work is free once they died 70+ years ago; then a freely licensed photo of it
      // (a sculpture, a building) is fine. Otherwise the picture itself must be public domain.
      const died = Number(p.years.match(/(\d{4})\D*$/)?.[1] ?? NaN)
      const workIsFree = died + 70 < new Date().getFullYear()
      check(p.portrait, `${p.name} portrait`)
      p.media.forEach((m) => check(m, `${p.name}: ${m.title ?? 'media'}`, (group === 'artists' && !workIsFree) || m.type === 'audio'))
    }
  c.wonders.forEach((w) => w.media.forEach((m) => check(m, `wonder ${w.name}`)))
  const n = c.nature
  for (const [k, item] of Object.entries({ highestPeak: n.highestPeak, longestRiver: n.longestRiver, largestLake: n.largestLake }))
    check(item?.image, `nature ${k}`)
  c.dishes.forEach((d) => check(d.image, `dish ${d.name}`))

  // The same picture twice on one page (a peak that is also a wonder): use a different photo for one of them.
  const seen = new Map<string, number>()
  const count = (node: any) => {
    if (Array.isArray(node)) node.forEach(count)
    else if (node && typeof node === 'object') {
      if (typeof node.commons === 'string' && node.type !== 'audio') seen.set(node.commons, (seen.get(node.commons) ?? 0) + 1)
      Object.values(node).forEach(count)
    }
  }
  count(c)
  for (const [file, k] of seen) if (k > 1) err(iso, `${file} is used ${k} times: pick a different photo for one of them`)
}

// Government files: format, a known country, and freely licensed portraits.
const GOV_DIR = new URL('gov/', DATA_DIR)
let govs = 0
for (const f of existsSync(GOV_DIR) ? readdirSync(GOV_DIR).filter((f) => /^[A-Z]{3}\.json$/.test(f)) : []) {
  const iso = f.slice(0, 3)
  const parsed = Government.safeParse(JSON.parse(readFileSync(new URL(f, GOV_DIR), 'utf8')))
  if (!parsed.success) {
    for (const issue of parsed.error.issues) err(iso, `gov: ${issue.path.join('.') || '(file)'} — ${issue.message}`)
    continue
  }
  govs++
  const g = parsed.data
  if (g.iso3 !== iso || !known.has(iso)) err(iso, `gov: iso3 "${g.iso3}" doesn't match the file or isn't a known country`)
  checkWorkingNotes(iso, g, 'gov')
  if (words(g.summary) > 80) warn(iso, `gov: summary is ${words(g.summary)} words (aim for 2–3 sentences)`)
  // One head of state and one head of government, except where the office is really shared.
  const SHARED = ['AND', 'BIH', 'NIC', 'SMR']
  for (const h of ['state', 'government'] as const) {
    const holders = g.leaders.filter((l) => l.headOf === h || l.headOf === 'both')
    if (holders.length > 1 && !SHARED.includes(iso)) err(iso, `gov: ${holders.map((l) => l.role).join(' and ')} are both tagged head of ${h}`)
  }
  for (const l of g.leaders) {
    checkMedia(iso, l.portrait, `gov: ${l.name} portrait`)
    if (l.native && !l.native.stressUnknown && !/\u0301/.test(l.native.simpleRu)) err(iso, `gov: ${l.name}: Russian phonetics need a stress mark`)
    if (l.native) checkSound(iso, l.native, `gov: ${l.name}`, countries.get(iso)?.speechLang ?? index.find((e) => e.iso3 === iso)?.natives[0]?.lang ?? 'en')
    if (l.native) checkStress(iso, l.native, `gov: ${l.name}`)
  }
}

// Official names: format, phonetics, sound files.
const OFFICIAL_DIR = new URL('official/', DATA_DIR)
let officials = 0
for (const f of existsSync(OFFICIAL_DIR) ? readdirSync(OFFICIAL_DIR).filter((f) => /^[A-Z]{3}\.json$/.test(f)) : []) {
  const iso = f.slice(0, 3)
  const parsed = OfficialName.safeParse(JSON.parse(readFileSync(new URL(f, OFFICIAL_DIR), 'utf8')))
  if (!parsed.success) {
    for (const issue of parsed.error.issues) err(iso, `official: ${issue.path.join('.') || '(file)'} — ${issue.message}`)
    continue
  }
  officials++
  const o = parsed.data
  if (o.iso3 !== iso || !known.has(iso)) err(iso, `official: iso3 "${o.iso3}" doesn't match the file or isn't a known country`)
  for (const n of o.native) {
    if (!n.stressUnknown && !/\u0301/.test(n.simpleRu)) err(iso, `official: ${n.text}: Russian phonetics need a stress mark`)
    if (!n.stressUnknown && !/[A-Z]{2}/.test(n.simpleEn)) err(iso, `official: ${n.text}: English phonetics need the stressed syllable in CAPS`)
    if (/[^\p{Script=Latin}\p{M}\p{Lm}\p{P}\p{Z}\d]/u.test(n.text) && !n.latin) err(iso, `official: ${n.text}: needs a Latin spelling`)
    checkSound(iso, n, `official: ${n.text}`, n.lang)
    checkStress(iso, n, `official: ${n.text}`)
  }
}
if (officials < index.length) warn('ALL', `official names: ${officials} of ${index.length} countries have a file`)

// The fact rules (CLAUDE.md): every fact needs a complete source in dev/sources/{ISO3}.json.
// Facts from before the rules of 25 Dec 2026 that still lack one are errors too, but known ones: they are counted
// apart (dev/sources/_gaps.json holds how many each file may still have; the numbers only ever go down).
const gaps: Record<string, number> = JSON.parse(readFileSync(new URL('../dev/sources/_gaps.json', import.meta.url), 'utf8'))
let known_ = 0
let knownIn = 0
for (const iso of [...known, 'territories']) {
  const r = checkSources(iso)
  const n = r.missing.length
  if (n && n <= (gaps[iso] ?? 0)) {
    known_ += n
    knownIn++
    console.log(`  ✗ ${iso}: ${n} facts without a complete source (known, from before 25 Dec 2026)`)
  } else for (const m of r.missing) err(iso, `no complete source: ${m}`)
  if (!(iso in gaps)) for (const f of r.faults) err(iso, f)
}

// Size rules (scripts/media-rules.ts): warn about any picture or sound over its limit.
function* mediaIn(node: any, path: string[] = []): Generator<{ m: any; path: string[] }> {
  if (Array.isArray(node)) for (let i = 0; i < node.length; i++) yield* mediaIn(node[i], [...path, String(i)])
  else if (node && typeof node === 'object') {
    if ('commons' in node && typeof node.file === 'string') yield { m: node, path }
    for (const [k, v] of Object.entries(node)) yield* mediaIn(v, [...path, k])
  }
}
const docsWithMedia = [
  ...readdirSync(DATA_DIR).filter((f) => /^[A-Z]{3}\.json$/.test(f)),
  ...readdirSync(GOV_DIR)
    .filter((f) => /^[A-Z]{3}\.json$/.test(f))
    .map((f) => `gov/${f}`),
  ...readdirSync(OFFICIAL_DIR)
    .filter((f) => /^[A-Z]{3}\.json$/.test(f))
    .map((f) => `official/${f}`),
]
for (const f of docsWithMedia) {
  const iso = f.slice(-8, -5)
  const data = JSON.parse(readFileSync(new URL(f, DATA_DIR), 'utf8'))
  for (const { m, path } of mediaIn(data)) {
    const checks: [string, number][] = []
    if (m.file.endsWith('.webp')) checks.push([m.file, ruleFor(path).px])
    if (m.thumb && m.thumb !== m.file && m.thumb.endsWith('.webp')) checks.push([m.thumb, RULES.thumb.px])
    for (const [file, px] of checks) {
      const url = new URL(file, MEDIA_DIR)
      if (!existsSync(url)) continue
      const { width = 0, height = 0 } = await sharp(url.pathname).metadata()
      if (Math.max(width, height) > px) warn(iso, `${file} is ${width}×${height}, over its ${px}px limit (npm run data:shrink -- ${iso})`)
    }
    if (m.file.endsWith('.m4a') && existsSync(new URL(m.file, MEDIA_DIR)) && statSync(new URL(m.file, MEDIA_DIR)).size > SOUND.maxMusicBytes)
      warn(iso, `${m.file} is over ${SOUND.maxMusicBytes / 1e6} MB`)
  }
  // Word sounds (data:audio).
  for (const n of JSON.stringify(data).matchAll(/"audio(?:File)?":"([^"]+\.m4a)"/g)) {
    const url = new URL(n[1], MEDIA_DIR)
    if (existsSync(url) && statSync(url).size > SOUND.maxSpeechBytes) warn(iso, `${n[1]} is over ${SOUND.maxSpeechBytes / 1000} KB for one word`)
  }
}

const solar = await checkSolar(err, warn)
const art = checkArt(err, warn)
const timeline = checkTimeline(err, warn)
console.log(`\nTimeline: ${timeline.items} items and ${timeline.people} people checked.`)

if (known_) console.log(`\nKnown gaps: ${known_} facts in ${knownIn} files from before the fact rules have no complete source yet (dev/sources/_gaps.json).`)
console.log(`\nChecked ${countries.size} of ${index.length} countries, ${solar} Solar System files and ${art.paintings} paintings: ${errors} new errors, ${known_} known gaps in sources, ${warnings} warnings.`)
if (errors) process.exit(1)
