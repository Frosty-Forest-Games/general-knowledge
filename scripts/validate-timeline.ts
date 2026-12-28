// Checks the Timeline. Part of npm run data:check; on its own: node scripts/validate-timeline.ts [1884 leo-tolstoy …]
import { existsSync, readFileSync, statSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { indexText, makeIndex } from './build-timeline-index.ts'
import { checkSources, type Entry } from './source-check.ts'
import { soundMark } from './sound-mark.ts'
import { checkStress } from './stress-check.ts'
import { allPages, MEDIA, people, readPage, TIMELINE, years } from './timeline-files.ts'
import { FREE_LICENSES } from '../src/categories/countries/schema.ts'
import { OngoingFile, Person, YearFile, type Item, type Word } from '../src/categories/timeline/schema.ts'
import { FINISHED_DECADES } from '../src/categories/timeline/decades.ts'

type Report = (id: string, msg: string) => void
const words = (s: string) => s.split(/\s+/).filter(Boolean).length
const WORKING_NOTE = /not checked|could not be checked|\bfree[- ]licen[cs]|\b(we|I) (found|could|did not|have not|couldn)\b|\b(TODO|FIXME)\b/

function* texts(node: any, path = ''): Generator<{ text: string; path: string }> {
  if (typeof node === 'string') yield { text: node, path }
  else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) yield* texts(v, path ? `${path}.${k}` : k)
}

export function checkTimeline(err: Report, warn: Report, only: string[] = []) {
  const countries = new Set(
    (JSON.parse(readFileSync(new URL('../src/categories/countries/data/index.json', import.meta.url), 'utf8')) as { iso3: string }[]).map((c) => c.iso3),
  )
  const persons = new Set(people())
  const where = new Map<string, string>() // item id → its page
  const usedPictures = new Map<string, string>()
  const wanted = (id: string) => !only.length || only.includes(id)
  const items = new Map<string, Item>()

  const picture = (page: string, at: string, m: any, max: number) => {
    if (!m) return
    if (usedPictures.has(m.commons)) err(page, `${at}: ${m.commons} is also used by ${usedPictures.get(m.commons)}`)
    usedPictures.set(m.commons, `${page} ${at}`)
    if (!m.file || !existsSync(new URL(m.file, MEDIA)) || !m.thumb || !existsSync(new URL(m.thumb, MEDIA)))
      return err(page, `${at}: picture not downloaded (npm run timeline:media -- ${page})`)
    if (!m.license || !m.source) err(page, `${at}: no licence or source`)
    else if (!FREE_LICENSES.test(m.license)) err(page, `${at}: licence "${m.license}" is not a free licence`)
    if (statSync(new URL(m.file, MEDIA)).size > max) warn(page, `${at}: the picture is over ${max / 1000} KB`)
    if (Math.max(m.width, m.height) < 300) warn(page, `${at}: the picture is only ${m.width} × ${m.height}: look for a better copy`)
  }

  /** Pronunciation, as in Countries: the stressed syllable marked in both languages, kana for Japanese, the right sound file. */
  const word = (page: string, at: string, n: Word) => {
    if (!wanted(page)) return
    checkStress(page, n, at, err, warn)
    const marked = [/[A-Z]{2}|(^|[\s-])[A-Z]([\s-]|$)/.test(n.simpleEn), /\u0301|ё/i.test(n.simpleRu)]
    if (n.stressUnknown ? /[A-Z]{2}/.test(n.simpleEn) || /\u0301/.test(n.simpleRu) : !marked[0] || !marked[1])
      err(
        page,
        `${at}: "${n.simpleEn}" / "${n.simpleRu}": the stressed syllable needs CAPS in English and an accent in Russian (or "stressUnknown" and neither)`,
      )
    if (/^ja/.test(n.lang) && /[\u4e00-\u9fff]/.test(n.text) && !n.say) err(page, `${at}: "${n.text}" needs \`say\` in kana`)
    if (/\p{L}/u.test(n.text) && !/[a-z]/i.test(n.text) && !n.latin) err(page, `${at}: "${n.text}" needs \`latin\``)
    if (!n.audio) return warn(page, `${at}: "${n.text}" has no sound file (npm run data:audio -- timeline/${page})`)
    if (!existsSync(new URL(n.audio, MEDIA)) || !n.audio.endsWith(`-${soundMark(n.text, n.lang.split('/'), n.say)}.m4a`))
      err(page, `${at}: the sound file is missing or was made for another word (npm run data:audio -- timeline/${page})`)
    else if (statSync(new URL(n.audio, MEDIA)).size > 60_000) err(page, `${at}: the sound file is far too long for a name: listen to it`)
  }

  for (const page of allPages()) {
    const raw = readPage<unknown>(page)
    const schema = page === 'ongoing' ? OngoingFile : persons.has(page) ? Person : YearFile
    const parsed = schema.safeParse(raw)
    if (!parsed.success) {
      if (wanted(page)) for (const i of parsed.error.issues) err(page, `${i.path.join('.') || '(file)'} — ${i.message}`)
      continue
    }
    if ('intro' in parsed.data) {
      const p = parsed.data
      if (p.id !== page) err(page, `id "${p.id}" doesn't match the file name`)
      if (p.died && p.died.slice(0, 4) < p.born.slice(0, 4)) err(page, 'died before being born')
      if (p.died && Number(p.died.slice(0, 4)) - Number(p.born.slice(0, 4)) > 112) err(page, 'impossible age')
      for (const c of p.country) if (!countries.has(c)) err(page, `unknown country ${c}`)
      if (words(p.known) > 9) warn(page, `known: ${words(p.known)} words, should be a few`)
      if (!p.wikis) warn(page, 'no "wikis" number yet: python3 dev/timeline_fame.py')
      word(page, 'native', p.native)
      picture(page, 'portrait', p.portrait, 45_000)
    } else {
      const year = 'year' in parsed.data ? parsed.data.year : null
      if (year && String(year) !== page) err(page, `year ${year} doesn't match the file name`)
      for (const [id, i] of Object.entries(parsed.data.items)) {
        if (where.has(id)) err(page, `the id ${id} is also used in ${where.get(id)}`)
        if (persons.has(id)) err(page, `the id ${id} is also a person's`)
        where.set(id, page)
        if ('date' in i) {
          items.set(id, i as Item)
          if (Number((i as Item).date.slice(0, 4)) !== year) err(page, `${id}: the date ${(i as Item).date} is not in ${year}`)
          if (
            (i as Item).kind === 'creation' &&
            !(i as Item).by &&
            !/building|bridge|tower|railway|cathedral|station|museum|monument|hall|theatre|canal|palace/i.test(i.form)
          )
            warn(page, `${id}: a work without "by"`)
        }
        if (i.span && i.span.from > i.span.to) err(page, `${id}: span ends before it begins`)
        for (const c of i.country) if (!countries.has(c)) err(page, `${id}: unknown country ${c}`)
        for (const p of i.people ?? []) if (!persons.has(p)) warn(page, `${id}: ${p} has no page`)
        if (i.original) word(page, `${id}.original`, i.original)
        for (const { label, native } of i.names ?? []) {
          word(page, `${id}.names ${label}`, native)
          if (!`${i.title} ${i.line} ${(i as Item).by ?? ''}`.includes(label))
            err(page, `${id}: the name "${label}" is not in the title, the line or the maker`)
        }
        if (words(i.title) > 10) warn(page, `${id}: title of ${words(i.title)} words`)
        if (words(i.line) > 20) warn(page, `${id}: line of ${words(i.line)} words`)
        for (const [n, t] of [...i.what, ...i.why].entries()) if (words(t) > 95) warn(page, `${id}: paragraph ${n + 1} has ${words(t)} words`)
        if (i.picture && !i.picture.title) err(page, `${id}: the picture needs a caption (title)`)
        if ((!('highlight' in i) || i.highlight) && !i.picture) warn(page, `${id}: a highlight without a picture`)
        picture(page, id, i.picture, 85_000)
      }
    }
    if (!wanted(page)) continue
    for (const { text, path } of texts(raw)) if (WORKING_NOTE.test(text)) err(page, `${path}: working note in the text: "${text.match(WORKING_NOTE)![0]}"`)
    // The fact rules, without exceptions.
    const r = checkSources(`timeline/${page}`)
    for (const m of r.missing) err(page, `no complete source: ${m}`)
    for (const f of r.faults) err(page, f)
    // A date must be proved by its source: its year (and day) must stand in the quotes or their translation.
    const log = existsSync(new URL(`../dev/sources/timeline/${page}.json`, import.meta.url))
      ? (JSON.parse(readFileSync(new URL(`../dev/sources/timeline/${page}.json`, import.meta.url), 'utf8')) as Entry[])
      : []
    for (const { text, path } of texts(raw)) {
      if (!/(^|\.)(date|born|died)$/.test(path) || !/^\d{4}(-|$)/.test(text)) continue
      const [y, , d] = text.split('-')
      const said = log
        .filter((e) => e.paths?.includes(path))
        .map((e) => e.says + JSON.stringify(e.sources))
        .join(' ')
      if (!said.includes(y)) err(page, `${path}: the year ${y} is not in its source's words`)
      if (d && !new RegExp(`(^|\\D)0?${Number(d)}(\\D|$)`).test(said)) err(page, `${path}: the day ${Number(d)} is not in its source's words`)
    }
  }

  for (const y of years()) {
    const pair = readPage<YearFile>(y).pair
    if (pair) for (const id of pair.of) if (!where.has(id) && !persons.has(id)) err(y, `pair: there is no "${id}"`)
  }
  // Finished decades: every year has all three kinds, about 10 highlights (no upper limit), and no region takes over.
  for (const d of FINISHED_DECADES)
    for (let y = d; y < d + 10 || (d === 1990 && y === 2000); y++) {
      if (!years().includes(String(y))) {
        err(String(y), 'belongs to a finished decade but has no file')
        continue
      }
      const mine = [...items].filter(([id]) => where.get(id) === String(y)).map(([, i]) => i)
      const top = mine.filter((i) => i.highlight)
      for (const k of ['event', 'discovery', 'creation'] as const)
        if (!mine.some((i) => i.kind === k)) warn(String(y), `no ${k} (note the reason in docs/TIMELINE_PROGRESS.md)`)
      if (top.length < 7) warn(String(y), `${top.length} highlights (about 10 is normal)`)
      for (const r of new Set(top.map((i) => i.region)))
        if (top.filter((i) => i.region === r).length > Math.max(3, top.length / 2))
          warn(String(y), `${r} has ${top.filter((i) => i.region === r).length} of ${top.length} highlights`)
    }
  const file = new URL('index.json', TIMELINE)
  if (!only.length && (!existsSync(file) || readFileSync(file, 'utf8') !== indexText(makeIndex()))) err('index.json', 'out of date: npm run timeline:index')
  return { items: where.size, people: persons.size }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let errors = 0
  const only = process.argv.slice(2).map((s) => s.replace(/^timeline\//, ''))
  const show = (id: string) => !only.length || only.includes(id)
  const n = checkTimeline(
    (id, m) => show(id) && (errors++, console.log(`  ✗ ${id}: ${m}`)),
    (id, m) => show(id) && console.log(`  ! ${id}: ${m}`),
    only,
  )
  console.log(`Timeline: ${n.items} items, ${n.people} people: ${errors} errors.`)
  if (errors) process.exit(1)
}
