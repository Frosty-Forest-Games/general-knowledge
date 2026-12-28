// Fetches the Timeline's pictures from Wikimedia Commons. Run: npm run timeline:media -- 1884 leo-tolstoy … (nothing = all)
// In a data file a picture is written by hand as { "commons": "File:Name.jpg", "title": "caption" }; this adds the small
// file for lists, the larger one for the item page, and the licence, author and source. Unused pictures are deleted.
// The sizes are smaller than in Countries (media-rules.ts) on purpose: twenty decades must fit into what is left of
// GitHub Pages' 1 GB. About 60 KB for a picture and 9 KB for its small version.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import { allPages, MEDIA, timelineFile } from './timeline-files.ts'
import { userAgent } from './user-agent.ts'

const LARGE = { px: 800, maxBytes: 80_000 }
const PORTRAIT = { px: 440, maxBytes: 40_000 }
const THUMB = { px: 264, quality: 58 }
const headers = { 'User-Agent': userAgent('timeline pictures') }
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function get(url: string) {
  for (let n = 0; ; n++) {
    const res = await fetch(url, { headers })
    if (res.ok) return res
    if (n >= 6 || res.status === 404 || res.status === 400) throw new Error(`${res.status} for ${url}`)
    await sleep(Math.max(Number(res.headers.get('retry-after') ?? 0) * 1000, 4000 * 2 ** n))
  }
}
const plain = (s = '') =>
  s
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(.+?)\s*\1$/, '$1') // Commons sometimes repeats it: "Unknown authorUnknown author"

async function small(src: Buffer, rule: { px: number; maxBytes: number }) {
  for (let quality = 60; ; quality -= 8) {
    const out = await sharp(src, { failOn: 'none', limitInputPixels: false })
      .rotate()
      .flatten({ background: '#ffffff' })
      .resize(rule.px, rule.px, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality, effort: 6 })
      .toBuffer({ resolveWithObject: true })
    if (out.data.length <= rule.maxBytes || quality <= 36) return out
  }
}

/** Every picture of a page, with a way to find it again after the file has been read anew. */
type Doc = any
const pictures = (d: Doc) => (d.items ? Object.entries<any>(d.items).flatMap(([id, i]) => (i.picture ? [{ key: id, m: i.picture }] : [])) : d.portrait ? [{ key: '', m: d.portrait }] : [])

let done = 0
let failed = 0
const asked = process.argv.slice(2).map((s) => s.replace(/^timeline\//, ''))
for (const page of asked.length ? asked : allPages()) {
  const url = timelineFile(page)
  if (!url) throw new Error(`There is no Timeline page "${page}"`)
  const read = (): Doc => JSON.parse(readFileSync(url, 'utf8'))
  const folder = `timeline/${page}`
  const dir = new URL(`${folder}/`, MEDIA)
  for (const { key, m } of pictures(read())) {
    if (!m.commons || (m.file && m.thumb && existsSync(new URL(m.file, MEDIA)) && existsSync(new URL(m.thumb, MEDIA)))) continue
    try {
      const api = `https://commons.wikimedia.org/w/api.php?action=query&format=json&redirects=1&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1280&titles=${encodeURIComponent(m.commons)}`
      const found: any = Object.values(((await (await get(api)).json()) as any).query.pages)[0]
      const info = found.imageinfo?.[0]
      if (!info) throw new Error('not found on Commons')
      const src = Buffer.from(await (await get(info.thumburl && info.width > 1280 ? info.thumburl : info.url)).arrayBuffer())
      const large = await small(src, key ? LARGE : PORTRAIT)
      const thumb = await sharp(src, { failOn: 'none', limitInputPixels: false }).rotate().flatten({ background: '#ffffff' }).resize(THUMB.px, THUMB.px, { fit: 'inside', withoutEnlargement: true }).webp({ quality: THUMB.quality, effort: 6 }).toBuffer()
      const name = `${key || page}-${createHash('sha1').update(m.commons).digest('hex').slice(0, 6)}`
      mkdirSync(dir, { recursive: true })
      writeFileSync(new URL(`${name}.webp`, dir), large.data)
      writeFileSync(new URL(`${name}-thumb.webp`, dir), thumb)
      const meta = info.extmetadata ?? {}
      const author = plain(meta.Artist?.value) || plain(meta.Credit?.value)
      // Somebody else may have changed the file in the meantime: read it again and touch only this picture.
      const now = read()
      const mine = pictures(now).find((p) => p.key === key && p.m.commons === m.commons)?.m
      if (!mine) continue
      Object.assign(mine, {
        file: `${folder}/${name}.webp`,
        thumb: `${folder}/${name}-thumb.webp`,
        width: large.info.width,
        height: large.info.height,
        license: plain(meta.LicenseShortName?.value) || 'Unknown',
        licenseUrl: meta.LicenseUrl?.value,
        author: mine.author ?? (author && !/^https?:/.test(author) ? author.slice(0, 80) : 'Unknown (see source)'),
        source: info.descriptionurl,
      })
      const next = new URL(`${url.href}.media`)
      writeFileSync(next, JSON.stringify(now, null, 2) + '\n')
      renameSync(next, url)
      done++
      console.log(`✓ ${page} ${key}: ${Math.round(large.data.length / 1000)} + ${Math.round(thumb.length / 1000)} KB, ${info.width} × ${info.height} original; ${mine.license}`)
      await sleep(800)
    } catch (e) {
      failed++
      console.error(`✗ ${page} ${key} (${m.commons}): ${(e as Error).message}`)
    }
  }
  const used = new Set(pictures(read()).flatMap(({ m }) => [m.file, m.thumb]))
  if (existsSync(dir)) for (const f of readdirSync(dir)) if (f !== 'audio' && !used.has(`${folder}/${f}`)) rmSync(new URL(f, dir))
}
console.log(`${done} fetched, ${failed} failed`)
if (failed) process.exit(1)
