// Downloads every picture referenced in the country files and records its licence.
// Run: node scripts/fetch-media.ts [ISO3 or Solar System page ...]   (NOR, mars)
//
// In a data file, a picture is written by hand as just { "commons": "File:Name.jpg" }.
// This script looks the file up on Wikimedia Commons, saves a large WebP and a small
// thumbnail into public/media/countries/{ISO3}/, and fills in file, thumb, width, height,
// license, licenseUrl, author and source. Files that are already downloaded are skipped.
// SVGs (coats of arms) are saved as they are (very large ones become WebP pictures); sound is converted to small .m4a files
// (needs ffmpeg), which every phone can play.
//
// Sizes are kept small on purpose: the whole site must stay under GitHub Pages' 1 GB,
// and a phone screen does not need more (about 3 MB per country).
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { RULES, SOUND, SVG_MAX_BYTES, ruleFor } from './media-rules.ts'
import { shrink } from './shrink-media.ts'
import { userAgent } from './user-agent.ts'
import { pageOf, solarIds, type Page } from './pages.ts'

const DATA_DIR = new URL('../src/categories/countries/data/', import.meta.url)
const UA = userAgent('media fetcher')

// All sizes and qualities come from media-rules.ts.
const { thumb: THUMB, arms: ARMS, leader: LEADER } = RULES

const only = process.argv.slice(2).map((s) => pageOf(s).id)
const GOV_DIR = new URL('gov/', DATA_DIR)
const govFiles = existsSync(GOV_DIR) ? readdirSync(GOV_DIR) : []
const isoList = [...new Set([...readdirSync(DATA_DIR), ...govFiles].filter((f) => /^[A-Z]{3}\.json$/.test(f)).map((f) => f.slice(0, 3))), ...solarIds()].filter(
  (iso) => !only.length || only.includes(iso),
)

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Wait longer after each refusal; Wikimedia limits how fast automated tools may ask. */
const backoff = (res: Response, attempt: number) => Math.max(Number(res.headers.get('retry-after') ?? 0) * 1000, 5000 * 2 ** attempt)

async function getJson(url: string) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (res.ok) return res.json()
    if (attempt >= 6) throw new Error(`${res.status} for ${url}`)
    await sleep(backoff(res, attempt))
  }
}

async function getBytes(url: string) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (res.ok) return Buffer.from(await res.arrayBuffer())
    if (attempt >= 6) throw new Error(`${res.status} for ${url}`)
    await sleep(backoff(res, attempt))
  }
}

const stripHtml = (s = '') =>
  s
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(.+?)\s*\1$/, '$1') // Commons sometimes repeats it: "Unknown authorUnknown author"

function slug(commons: string) {
  const base = commons
    .replace(/^File:/, '')
    .replace(/\.[a-z0-9]+$/i, '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50)
  const hash = createHash('sha1').update(commons).digest('hex').slice(0, 6)
  return `${base || 'file'}-${hash}`
}

/** Walk any JSON value and yield every media object (has a `commons` key) with its path. */
function* mediaObjects(node: any, path: string[] = []): Generator<{ m: any; path: string[] }> {
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) yield* mediaObjects(node[i], [...path, String(i)])
  } else if (node && typeof node === 'object') {
    if ('commons' in node) yield { m: node, path }
    else for (const [k, v] of Object.entries(node)) yield* mediaObjects(v, [...path, k])
  }
}

// Pictures are at most 960 px, so a Commons standard-size copy (1280 px) is all we need: far lighter for Wikimedia's
// file servers than the full original, which they throttle hardest. Smaller originals are fetched as they are.
const THUMB_W = 1280
const rasterUrl = (info: any) => (info.thumburl && info.width > THUMB_W ? info.thumburl : info.url)

async function fetchOne({ mediaBase: MEDIA_DIR, folder: iso3 }: Page, m: any, path: string[]) {
  const title = m.commons.startsWith('File:') ? m.commons : `File:${m.commons}`
  const rule = ruleFor(path)
  const api =
    'https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo' +
    '&iiprop=url|size|mime|extmetadata&iiurlwidth=' +
    THUMB_W +
    '&titles=' +
    encodeURIComponent(title)
  const page: any = Object.values((await getJson(api)).query.pages)[0]
  if (!page.imageinfo) throw new Error(`Not found on Commons: ${title}`)
  const info = page.imageinfo[0]
  const meta = info.extmetadata ?? {}

  const dir = new URL(`${iso3}/`, MEDIA_DIR)
  mkdirSync(dir, { recursive: true })
  // A leader's 240×300 crop gets its own name: the same photo may also be a person's 400 px portrait on the country page.
  const name = slug(title) + (path.includes('leaders') ? '-leader' : '')

  const svg = info.mime === 'image/svg+xml' ? await getBytes(info.url) : null
  if (svg && svg.length <= SVG_MAX_BYTES) {
    writeFileSync(new URL(`${name}.svg`, dir), svg)
    m.file = `${iso3}/${name}.svg`
    m.thumb = m.file
  } else if (svg) {
    // A very detailed drawing (some coats of arms are close to 1 MB): a sharp transparent picture is far smaller.
    // Draw it at about twice the final size: a fixed high density overflows sharp's pixel limit on drawings with a huge canvas (Nigeria's arms).
    const { width = 1000, height = 1000 } = await sharp(svg, { density: 72 }).metadata()
    const density = Math.min(300, Math.max(1, (72 * 2 * ARMS.px) / Math.max(width, height)))
    const img = sharp(svg, { density, limitInputPixels: false })
    const large = await img
      .clone()
      .resize(ARMS.px, ARMS.px, { fit: 'inside' })
      .webp({ quality: ARMS.quality, alphaQuality: 90, effort: 6 })
      .toBuffer({ resolveWithObject: true })
    const thumb = await img.clone().resize(THUMB.px, THUMB.px, { fit: 'inside' }).webp({ quality: 85, effort: 6 }).toBuffer()
    writeFileSync(new URL(`${name}.webp`, dir), large.data)
    writeFileSync(new URL(`${name}-thumb.webp`, dir), thumb)
    m.file = `${iso3}/${name}.webp`
    m.thumb = `${iso3}/${name}-thumb.webp`
    m.width = large.info.width
    m.height = large.info.height
  } else if (info.mime.startsWith('audio/') || info.mime === 'application/ogg') {
    const tmp = join(tmpdir(), `gk-${name}`)
    writeFileSync(tmp, await getBytes(info.url))
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', tmp, '-vn', '-c:a', 'aac', '-ac', '1', '-b:a', SOUND.music, new URL(`${name}.m4a`, dir).pathname])
    rmSync(tmp)
    m.type = 'audio'
    m.file = `${iso3}/${name}.m4a`
  } else if (path.includes('leaders')) {
    // A current leader: one small picture, cut to head and shoulders (sharp finds the face).
    const src = await getBytes(rasterUrl(info))
    const one = await sharp(src, { failOn: 'none' })
      .rotate()
      .resize(LEADER.width, LEADER.height, { fit: 'cover', position: sharp.strategy.attention })
      .webp({ quality: LEADER.quality, effort: 6 })
      .toBuffer({ resolveWithObject: true })
    writeFileSync(new URL(`${name}.webp`, dir), one.data)
    m.file = m.thumb = `${iso3}/${name}.webp`
    m.width = one.info.width
    m.height = one.info.height
  } else {
    const src = await getBytes(rasterUrl(info))
    const img = sharp(src, { failOn: 'none' }).rotate()
    const large = await img
      .clone()
      .resize(rule.px, rule.px, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: rule.quality, effort: 6 })
      .toBuffer({ resolveWithObject: true })
    const thumb = await img
      .clone()
      .resize(THUMB.px, THUMB.px, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: THUMB.quality, effort: 6 })
      .toBuffer()
    writeFileSync(new URL(`${name}.webp`, dir), large.data)
    writeFileSync(new URL(`${name}-thumb.webp`, dir), thumb)
    m.file = `${iso3}/${name}.webp`
    m.thumb = `${iso3}/${name}-thumb.webp`
    m.width = large.info.width
    m.height = large.info.height
  }

  m.commons = title
  m.license = stripHtml(meta.LicenseShortName?.value) || 'Unknown'
  m.licenseUrl = meta.LicenseUrl?.value ?? undefined
  // A hand-written author wins (Commons sometimes only has a URL here).
  const found = stripHtml(meta.Artist?.value) || stripHtml(meta.Credit?.value)
  m.author ||= found && !/^https?:\/\//.test(found) ? found : 'Unknown (see source)'
  m.source = info.descriptionurl
}

let fetched = 0
let failed = 0
for (const iso3 of isoList) {
  const at = pageOf(iso3)
  const { mediaBase: MEDIA_DIR, folder } = at
  // The country file and the government file share the country's picture folder.
  const docs = at.data.filter((d) => d.prefix !== 'official:').map(({ url }) => ({ url, data: JSON.parse(readFileSync(url, 'utf8')) }))
  for (const { url, data } of docs)
    for (const { m, path } of mediaObjects(data)) {
      if (!m.commons) continue // supplied by the owner
      if (m.file && existsSync(new URL(m.file, MEDIA_DIR))) continue
      try {
        await fetchOne(at, m, path)
        fetched++
        console.log(`✓ ${iso3} ${path.join('.')} — ${m.license}`)
        writeFileSync(url, JSON.stringify(data, null, 2) + '\n') // save progress as we go
        await sleep(1000)
      } catch (e) {
        failed++
        console.error(`✗ ${iso3} ${path.join('.')} — ${(e as Error).message}`)
      }
    }
  // Pictures no longer used by the file (replaced by another) are deleted, so they aren't published.
  const used = new Set<string>()
  for (const { data } of docs) for (const { m } of mediaObjects(data)) for (const k of ['file', 'thumb']) if (typeof m[k] === 'string') used.add(m[k])
  const dir = new URL(`${folder}/`, MEDIA_DIR)
  if (existsSync(dir))
    for (const name of readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isFile() ? [d.name] : [])))
      // audio/ is fetch-audio's
      if (!used.has(`${folder}/${name}`)) {
        rmSync(new URL(name, dir))
        console.log(`– ${folder}/${name} (no longer used, deleted)`)
      }
}
// Size rules (media-rules.ts) for everything these countries use, old downloads included.
const saved = await shrink(isoList)
console.log(`\nDownloaded ${fetched}, failed ${failed}.${saved ? ` Made oversized pictures smaller: ${(saved / 1e6).toFixed(1)} MB saved.` : ''}`)
if (failed) process.exit(1)
