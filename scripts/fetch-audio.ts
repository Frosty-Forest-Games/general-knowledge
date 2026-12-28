// Sound files for every foreign word on a country page (the country's own name, cities, people,
// wonders, dishes, nature, anthem, currency, current leaders), so every device says them the same
// way, offline too. Run after `data:media`:
//   npm run data:audio -- NOR SWE      (or no codes: every country with a country or government file)
//   npm run data:audio -- timeline/1888 timeline/leo-tolstoy   (pages of the Timeline)
//   add --redo to make them again, or --upgrade to swap computer voices for real recordings found since.
// For each word: a real person's recording from Wikimedia Commons when one exists (Lingua Libre's
// "LL-Q… (lang)-Speaker-Word.wav" files, or the older "Lang-Word.ogg" ones), named for exactly that
// word in exactly that language; otherwise a computer voice (Microsoft's neural voices through the
// `edge-tts` tool: `pipx install edge-tts`). Languages with neither keep the device's own voice.
// A word written "A / B" with lang "fr/nl" is said in both languages, one after the other.
// Results: `audio` (+ `audioBy`) on each word; `audioFile` on the country's own names.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { soundMark } from './sound-mark.ts'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { SOUND } from './media-rules.ts'
import { MEDIA as ALL_MEDIA, timelineFile } from './timeline-files.ts'
import { userAgent } from './user-agent.ts'

const DATA_DIR = new URL('../src/categories/countries/data/', import.meta.url)
const GOV_DIR = new URL('gov/', DATA_DIR)
const OFFICIAL_DIR = new URL('official/', DATA_DIR)
const MEDIA_DIR = new URL('../public/media/countries/', import.meta.url)
const UA = userAgent('audio fetcher')
const COMPUTER = 'Computer voice (Microsoft)'

const args = process.argv.slice(2)
const redo = args.includes('--redo')
const upgrade = args.includes('--upgrade') // only words with a computer voice, where a real recording exists
const codes = args.filter((a) => /^[A-Z]{3}$|^timeline\/[a-z0-9-]+$/.test(a))
/** A Timeline page's files are named with their whole path under public/media/. */
const place = (file: string) => new URL(file, file.startsWith('timeline/') ? ALL_MEDIA : MEDIA_DIR)
const index: { iso3: string; hasData: boolean; natives: { lang: string }[] }[] = JSON.parse(readFileSync(new URL('index.json', DATA_DIR), 'utf8'))
const isoList = codes.length ? codes : index.filter((e) => e.hasData || existsSync(new URL(`gov/${e.iso3}.json`, DATA_DIR))).map((e) => e.iso3)

// Lingua Libre names languages with three letters.
const ISO3: Record<string, string> = {
  af: 'afr',
  am: 'amh',
  ar: 'ara',
  az: 'aze',
  be: 'bel',
  bg: 'bul',
  bn: 'ben',
  bs: 'bos',
  ca: 'cat',
  cs: 'ces',
  da: 'dan',
  de: 'deu',
  el: 'ell',
  en: 'eng',
  es: 'spa',
  et: 'est',
  fa: 'fas',
  fi: 'fin',
  fil: 'fil',
  fr: 'fra',
  ga: 'gle',
  he: 'heb',
  hi: 'hin',
  hr: 'hrv',
  hu: 'hun',
  hy: 'hye',
  id: 'ind',
  is: 'isl',
  it: 'ita',
  ja: 'jpn',
  ka: 'kat',
  kk: 'kaz',
  km: 'khm',
  ko: 'kor',
  ky: 'kir',
  lb: 'ltz',
  lo: 'lao',
  lt: 'lit',
  lv: 'lav',
  mk: 'mkd',
  mn: 'mon',
  ms: 'msa',
  mt: 'mlt',
  my: 'mya',
  nb: 'nob',
  ne: 'nep',
  nl: 'nld',
  nn: 'nno',
  pl: 'pol',
  pt: 'por',
  qu: 'que',
  rm: 'roh',
  ro: 'ron',
  ru: 'rus',
  si: 'sin',
  sk: 'slk',
  sl: 'slv',
  so: 'som',
  sq: 'sqi',
  sr: 'srp',
  sv: 'swe',
  sw: 'swa',
  ta: 'tam',
  tg: 'tgk',
  th: 'tha',
  tk: 'tuk',
  tr: 'tur',
  uk: 'ukr',
  ur: 'urd',
  uz: 'uzb',
  vi: 'vie',
  wo: 'wol',
  yo: 'yor',
  zh: 'zho',
  zu: 'zul',
  ha: 'hau',
  ht: 'hat',
  rw: 'kin',
  mg: 'mlg',
  la: 'lat',
}
const FREE = /^(Public domain|PD|CC0|CC BY(-SA)? \d\.\d)/i

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
async function api(params: Record<string, string>): Promise<any> {
  for (let attempt = 0; ; attempt++) {
    await sleep(1000)
    const res = await fetch('https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({ format: 'json', ...params }), { headers: { 'User-Agent': UA } })
    if (res.ok) return res.json()
    if (attempt >= 5) throw new Error(`Commons answered ${res.status}`)
    await sleep(5000 * 2 ** attempt)
  }
}
const stripHtml = (s = '') =>
  s
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()

// The computer voices: the first one listed for each language (and region, for zh-TW).
const voices = new Map<string, string>()
for (const line of execFileSync('edge-tts', ['--list-voices'], { encoding: 'utf8' }).split('\n').slice(2)) {
  const name = line.split(/\s+/)[0]
  if (!name) continue
  const [lang, region] = name.split('-')
  if (!voices.has(lang)) voices.set(lang, name)
  if (!voices.has(`${lang}-${region.toLowerCase()}`)) voices.set(`${lang}-${region.toLowerCase()}`, name)
}
const voiceFor = (lang: string) =>
  voices.get(lang.toLowerCase()) ?? voices.get(lang.split('-')[0]) ?? (lang === 'nn' || lang === 'no' ? voices.get('nb') : undefined)

// Lingua Libre's files for one language, listed once and kept in node_modules/.cache (a few requests,
// instead of one search per word). The biggest languages (French: 440,000 files) are searched word by word.
const CACHE = new URL('../node_modules/.cache/gk-lingualibre/', import.meta.url)
const BIG = 30000
const lists = new Map<string, string[] | null>()
async function llList(l3: string): Promise<string[] | null> {
  if (lists.has(l3)) return lists.get(l3)!
  const cached = new URL(`${l3}.json`, CACHE)
  let titles: string[] | null = null
  if (existsSync(cached)) titles = JSON.parse(readFileSync(cached, 'utf8'))
  else {
    const cat = `Category:Lingua Libre pronunciation-${l3}`
    const info: any = Object.values((await api({ action: 'query', prop: 'categoryinfo', titles: cat })).query.pages)[0]
    const size = info?.categoryinfo?.files ?? 0
    if (size <= BIG) {
      titles = []
      let cont: Record<string, string> = {}
      do {
        const r = await api({ action: 'query', list: 'categorymembers', cmtitle: cat, cmtype: 'file', cmlimit: '500', ...cont })
        for (const m of r.query?.categorymembers ?? []) titles.push(m.title)
        cont = r.continue ?? {}
      } while (cont.cmcontinue)
      mkdirSync(CACHE, { recursive: true })
      writeFileSync(cached, JSON.stringify(titles))
      console.log(`  (listed ${titles.length} Lingua Libre recordings in ${l3})`)
    }
  }
  lists.set(l3, titles)
  return titles
}

/** Finds recordings on Commons for many words at once: exactly that word, in that language. */
// Results are remembered between runs (an --upgrade run then only downloads).
const FOUND = new URL('found.json', CACHE)
const found = new Map<string, { url: string; by: string } | null>(existsSync(FOUND) ? JSON.parse(readFileSync(FOUND, 'utf8')) : [])
async function lookUp(pairs: { word: string; lang: string }[]) {
  const todo = pairs.filter((p) => !found.has(`${p.lang}|${p.word}`))
  const candidates = new Map<string, string[]>()
  for (const { word, lang } of todo) {
    const code = lang.split('-')[0]
    const l3 = ISO3[code]
    const end = `-${word}.wav`.toLowerCase()
    const list: string[] = []
    if (l3) {
      const all = await llList(l3)
      if (all) list.push(...all.filter((t) => t.toLowerCase().endsWith(end)))
      else if (word.length <= 60) {
        const r = await api({
          action: 'query',
          list: 'search',
          srnamespace: '6',
          srlimit: '20',
          srsearch: `intitle:"${word.replace(/"/g, '')}" intitle:${l3} intitle:LL`,
        })
        for (const x of r.query?.search ?? [])
          if (x.title.startsWith('File:LL-') && x.title.includes(`(${l3})-`) && x.title.toLowerCase().endsWith(end)) list.push(x.title)
      }
    }
    list.push(`File:${code[0].toUpperCase()}${code.slice(1)}-${word}.ogg`) // the older "Sv-Sverige.ogg" style
    candidates.set(`${lang}|${word}`, list)
  }
  const titles = [...new Set([...candidates.values()].flat())]
  const info = new Map<string, any>()
  for (let i = 0; i < titles.length; i += 50) {
    const r = await api({ action: 'query', prop: 'imageinfo', iiprop: 'url|size|extmetadata', titles: titles.slice(i, i + 50).join('|') })
    const norm = new Map<string, string>((r.query?.normalized ?? []).map((n: any) => [n.to, n.from]))
    for (const page of Object.values(r.query?.pages ?? {}) as any[]) if (page.imageinfo) info.set(norm.get(page.title) ?? page.title, page.imageinfo[0])
  }
  for (const [key, list] of candidates) {
    found.set(key, null)
    for (const title of list) {
      const ii = info.get(title) ?? info.get(title.replace(/_/g, ' '))
      if (!ii) continue
      const licence = stripHtml(ii.extmetadata?.LicenseShortName?.value)
      if (!FREE.test(licence)) continue
      if (ii.duration > 12) continue // a whole article read aloud (Marie Curie) or a song (O Canada), not a word
      // Lingua Libre writes "Speaker: X Recorder: Y"; the speaker is the one to credit.
      const artist = stripHtml(ii.extmetadata?.Artist?.value).replace(/^Speaker:\s*(.+?)\s*Recorder:.*$/, '$1') || 'Unknown'
      const project = title.startsWith('File:LL-') ? 'Lingua Libre' : 'Wikimedia Commons'
      found.set(key, { url: ii.url, by: `${artist} (${project}), ${licence}` })
      break
    }
  }
  mkdirSync(CACHE, { recursive: true })
  writeFileSync(FOUND, JSON.stringify([...found]))
}

let blockedUntil = 0
let deferred = 0
const silent = new Set<string>() // voices that did not answer

/** A recording's bytes, or null when Wikimedia's file server asks for a pause (10 minutes; retrying
 * restarts it), so the word gets the computer voice now and the recording on an `--upgrade` run. */
async function download(url: string): Promise<Buffer | null> {
  if (Date.now() < blockedUntil) return null
  await sleep(3000)
  const res = await fetch(url, { headers: { 'User-Agent': UA } })
  if (res.status === 429) {
    blockedUntil = Date.now() + Number(res.headers.get('retry-after') ?? 600) * 1000
    return null
  }
  if (!res.ok) throw new Error(`download ${res.status}`)
  return Buffer.from(await res.arrayBuffer())
}

const CLEAN = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-18:TP=-2'
function toWav(input: string, out: string) {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', input, '-vn', '-af', CLEAN, '-ac', '1', '-ar', '24000', out])
}

/** One word (or "A / B" pair): its parts as clean wav files, joined with a short pause, saved as .m4a. */
async function makeAudio(iso3: string, text: string, langs: string[], say?: string) {
  const parts = text.split(' / ')
  const spoken = say ? say.split(' / ') : parts
  const tmp = join(tmpdir(), `gk-audio-${process.pid}`)
  mkdirSync(tmp, { recursive: true })
  const wavs: string[] = []
  const by: string[] = []
  for (let i = 0; i < parts.length; i++) {
    const lang = langs[Math.min(i, langs.length - 1)]
    const wav = join(tmp, `${i}.wav`)
    const rec = say ? null : (found.get(`${lang}|${parts[i]}`) ?? null) // a kana reading means the written word is ambiguous: use the voice
    const bytes = rec ? await download(rec.url) : null
    if (rec && bytes) {
      const raw = join(tmp, `${i}.raw`)
      writeFileSync(raw, bytes)
      toWav(raw, wav)
      by.push(rec.by)
    } else {
      const voice = voiceFor(lang)
      if (!voice) return null // no voice for this language: the device's own voice stays
      const mp3 = join(tmp, `${i}.mp3`)
      for (let attempt = 0; ; attempt++)
        try {
          execFileSync('edge-tts', ['--voice', voice, '--rate=-10%', '--text', spoken[i] ?? parts[i], '--write-media', mp3], { stdio: 'pipe' })
          break
        } catch (e) {
          // A voice that has already let us down in this run gets one try per word, not four.
          if (attempt >= 3 || silent.has(voice)) {
            silent.add(voice)
            throw new Error('the computer voice did not answer')
          }
          await sleep(5000 * (attempt + 1))
        }
      toWav(mp3, wav)
      if (rec) deferred++ // a real recording exists: `--upgrade` swaps it in later
      if (!by.includes(COMPUTER)) by.push(COMPUTER)
    }
    wavs.push(wav)
  }
  if (upgrade && by.every((b) => b === COMPUTER)) {
    rmSync(tmp, { recursive: true, force: true })
    return null
  }
  const name = `${iso3}/audio/${slug(text)}-${soundMark(text, langs, say)}.m4a`
  mkdirSync(place(`${iso3}/audio/`), { recursive: true })
  const inputs = wavs.flatMap((w) => ['-i', w])
  const out = place(name).pathname
  if (wavs.length === 1) execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-c:a', 'aac', '-b:a', SOUND.speech, out])
  else {
    // a half-second pause between the two languages
    const pads = wavs.map((_, i) => `[${i}:a]apad=pad_dur=${i < wavs.length - 1 ? 0.5 : 0}[p${i}]`).join(';')
    const concat = wavs.map((_, i) => `[p${i}]`).join('') + `concat=n=${wavs.length}:v=0:a=1[out]`
    execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', `${pads};${concat}`, '-map', '[out]', '-c:a', 'aac', '-b:a', SOUND.speech, out])
  }
  rmSync(tmp, { recursive: true, force: true })
  return { file: name, by: by.join('; ') }
}

function slug(s: string) {
  return (
    s
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'word'
  )
}

/** Every spoken word in a file: Native objects (text) and the country's own names (script). */
function* words(o: any, path: string[] = []): Generator<{ w: any; path: string[] }> {
  if (Array.isArray(o)) for (let i = 0; i < o.length; i++) yield* words(o[i], [...path, String(i)])
  else if (o && typeof o === 'object') {
    if (typeof o.simpleRu === 'string' && (typeof o.text === 'string' || typeof o.script === 'string')) yield { w: o, path }
    for (const [k, v] of Object.entries(o)) yield* words(v, [...path, k])
  }
}

/** Whether a word needs (another) sound file in this run: none yet, or one made for an earlier spelling, language or `say`. */
function needed(w: any, own: boolean, main: string) {
  const file = w[own ? 'audioFile' : 'audio']
  const has = file && existsSync(place(file))
  if (upgrade) return has && w.audioBy?.includes(COMPUTER)
  return redo || !has || !file.endsWith(`-${soundMark(own ? w.script : w.text, (w.lang ?? main).split('/'), w.say)}.m4a`)
}

let made = 0
let recorded = 0
let skipped = 0
for (const iso3 of isoList) {
  const docs = (
    iso3.startsWith('timeline/')
      ? [timelineFile(iso3.slice(9))!]
      : [new URL(`${iso3}.json`, DATA_DIR), new URL(`${iso3}.json`, GOV_DIR), new URL(`${iso3}.json`, OFFICIAL_DIR)]
  )
    .filter((url) => existsSync(url))
    .map((url) => ({ url, data: JSON.parse(readFileSync(url, 'utf8')) }))
  // The country file's speechLang wins (New Zealand: English, though its first own-language name is Māori).
  const main = docs[0]?.data.speechLang ?? index.find((e) => e.iso3 === iso3)?.natives[0]?.lang ?? 'en'
  // All the country's words that still need a sound, looked up on Commons together.
  const pairs: { word: string; lang: string }[] = []
  for (const { data } of docs)
    for (const { w } of words(data)) {
      const own = typeof w.script === 'string'
      if (w.say || !needed(w, own, main)) continue
      const langs: string[] = (w.lang ?? main).split('/')
      ;(own ? w.script : w.text).split(' / ').forEach((word: string, i: number) => pairs.push({ word, lang: langs[Math.min(i, langs.length - 1)] }))
    }
  await lookUp(pairs)
  for (const { url, data } of docs) {
    for (const { w, path } of words(data)) {
      const own = typeof w.script === 'string' // the country's own name: Pronunciation
      const key = own ? 'audioFile' : 'audio'
      if (w.say && upgrade) continue
      if (upgrade) {
        const ls: string[] = (w.lang ?? main).split('/')
        const parts: string[] = (own ? w.script : w.text).split(' / ')
        const real = parts.filter((p, i) => found.get(`${ls[Math.min(i, ls.length - 1)]}|${p}`)).length
        if (!real) continue // no real recording exists
        // Pairs ("A / B") where only some parts have a recording: done once those parts use it.
        if ((w.audioBy ?? '').split('; ').filter((x: string) => x !== COMPUTER).length >= real) continue
      }
      if (!needed(w, own, main)) continue
      const text: string = own ? w.script : w.text
      const langs: string[] = (w.lang ?? main).split('/')
      try {
        const a = await makeAudio(iso3, text, langs, w.say)
        if (!a) {
          if (!upgrade) skipped++
          continue
        }
        w[key] = a.file
        w.audioBy = a.by
        made++
        if (a.by !== COMPUTER) recorded++
        console.log(`${a.by === COMPUTER ? '·' : '♪'} ${iso3} ${path.join('.')} ${text} — ${a.by}`)
        writeFileSync(url, JSON.stringify(data, null, 2) + '\n')
      } catch (e) {
        console.error(`✗ ${iso3} ${path.join('.')} ${text} — ${(e as Error).message}`)
      }
    }
  }
  // Sound files no longer used are deleted, so they aren't published.
  const used = new Set<string>()
  for (const { data } of docs) for (const { w } of words(data)) for (const k of ['audio', 'audioFile']) if (typeof w[k] === 'string') used.add(w[k])
  const dir = place(`${iso3}/audio/`)
  if (existsSync(dir))
    for (const name of readdirSync(dir))
      if (!used.has(`${iso3}/audio/${name}`)) {
        rmSync(new URL(name, dir))
        console.log(`– ${iso3}/audio/${name} (no longer used, deleted)`)
      }
}
if (deferred) console.log(`\n${deferred} words have a real recording still to download (computer voice for now): run with --upgrade in 10 minutes.`)
console.log(`\nMade ${made} sound files (${recorded} with a real person's recording); ${skipped} words have no voice in their language.`)
