// Fetches the pictures of the Art section. Run: npm run art:media -- vermeer [more artists]   (none = all)
//
// In an artist's file a picture is written by hand as { "commons": "File:Name.jpg" }. This script saves one small
// version (about 50 KB) in public/media/art/{artist}/ and writes down the addresses and sizes of the larger versions,
// which stay on Wikimedia's servers: the app loads them when a painting is opened.
// Wikimedia only serves certain widths (960, 1280, 1920, 3840); anything else is refused.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import type { Artist, Remote } from '../src/categories/art/schema.ts'
import { ART, ids, MEDIA, read } from './art-files.ts'
import { userAgent } from './user-agent.ts'

const SMALL = { px: 900, maxBytes: 52_000 }
const WIDTHS = [960, 1280, 1920, 3840]
/** Enough for a phone or laptop screen and some zooming (about 1–1.5 MB). */
const LARGE_PIXELS = 2_400_000
/** At 1920 a little less will do: the next step, 3840, is four times as heavy. */
const enough = (w: number) => (w === 1920 ? 1_900_000 : LARGE_PIXELS)
const headers = { 'User-Agent': userAgent('art pictures') }
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function get(url: string, method = 'GET') {
  for (let n = 0; ; n++) {
    const res = await fetch(url, { headers, method })
    if (res.ok) return res
    if (n >= 5 || res.status === 404 || res.status === 400) throw new Error(`${res.status} for ${url}`)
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

async function small(src: Buffer) {
  for (const px of [SMALL.px, 800, 700, 620])
    for (const quality of [66, 58, 50, 42]) {
      const out = await sharp(src, { failOn: 'none' }).rotate().resize(px, px, { fit: 'inside', withoutEnlargement: true }).webp({ quality, effort: 6 }).toBuffer()
      if (out.length <= SMALL.maxBytes || (px === 620 && quality === 42)) return out
    }
  throw new Error('unreachable')
}

let done = 0
let failed = 0
const asked = process.argv.slice(2)
for (const id of asked.length ? asked : ids('artists')) {
  const file = new URL(`artists/${id}.json`, ART)
  const artist = read<Artist>(`artists/${id}.json`)
  const dir = new URL(`art/${id}/`, MEDIA)
  mkdirSync(dir, { recursive: true })
  for (const p of artist.paintings) {
    if (p.img.museum || p.img.cut) continue // a museum's own photograph or one we cut, made by hand (dev/ART-NOTES.md)
    const title = p.img.commons!
    const name = `${p.id}-${createHash('sha1').update(title).digest('hex').slice(0, 6)}.webp`
    if (p.img.small === `art/${id}/${name}` && existsSync(new URL(name, dir)) && p.img.large) continue
    try {
      const api = `https://commons.wikimedia.org/w/api.php?action=query&format=json&redirects=1&prop=imageinfo|categories|revisions&rvprop=content&rvslots=main&cllimit=500&iiprop=url|size|mime|extmetadata&iiurlwidth=${WIDTHS[0]}&titles=${encodeURIComponent(title)}`
      const page: any = Object.values(((await (await get(api)).json()) as any).query.pages)[0]
      const info = page.imageinfo?.[0]
      if (!info) throw new Error('not found on Commons')
      if (info.width < WIDTHS[0]) throw new Error(`only ${info.width} pixels wide: find a better picture`)
      const at = (w: number) => (w >= info.width ? info.url : info.thumburl).split('?')[0].replace(`${WIDTHS[0]}px-`, `${w}px-`)
      const remote = async (w: number): Promise<Remote> => {
        const width = Math.min(w, info.width)
        const head = await get(at(w), 'HEAD')
        return { url: at(w), width, bytes: Number(head.headers.get('content-length')) }
      }
      const web = /jpe?g|png|webp/.test(info.mime)
      // The original itself is only used when it is a kind of file every browser shows.
      const widths = WIDTHS.filter((w) => w < info.width || (web && w < info.width * 2))
      const area = (w: number) => (Math.min(w, info.width) ** 2 * info.height) / info.width
      const big = widths.find((w) => area(w) >= enough(w)) ?? widths.at(-1)!
      const large = await remote(big)
      const zoom = widths.at(-1)! > big && Math.min(widths.at(-1)!, info.width) > large.width * 1.2 ? await remote(widths.at(-1)!) : undefined
      const src = Buffer.from(await (await get(at(widths.includes(1280) ? 1280 : widths[0]))).arrayBuffer())
      const out = await small(src)
      writeFileSync(new URL(name, dir), out)
      const meta = info.extmetadata ?? {}
      // An old painting is free, but a photograph of it can have a licence of its own; Commons then still says "Public domain" first.
      // Its licence is found in the page's categories or in its text: {{Licensed-PD-Art|…|cc-by-4.0}}.
      const wiki: string = page.revisions?.[0].slots.main['*'] ?? ''
      const own =
        (page.categories ?? []).map((c: any) => /^Category:CC-(BY(?:-SA)?)-(\d\.\d)/.exec(c.title)).find(Boolean) ??
        /\{\{\s*Licensed[- ]PD[- ]Art[^}]*?\|\s*cc-(by(?:-sa)?)-(\d\.\d)/i.exec(wiki)
      const painter = plain(meta.Artist?.value).length > 60 ? artist.name : plain(meta.Artist?.value) || undefined
      const uploader = /\{\{own\}\}\s*\[\[User:([^|\]]+)/i.exec(wiki)?.[1]
      const photo = own && painter === artist.name ? `; photo: ${uploader ?? p.where.replace(/ \(.*/, '')}` : ''
      p.img = {
        commons: page.title,
        small: `art/${id}/${name}`,
        width: info.width,
        height: info.height,
        large,
        ...(zoom && zoom.bytes < 12_000_000 && { zoom }),
        license: own ? `CC ${own[1].toUpperCase()} ${own[2]}` : plain(meta.LicenseShortName?.value).replace(/^PDM.*/, 'Public domain') || 'Unknown',
        // Long author lines (life dates, album names) add nothing: then simply the painter.
        author: painter && painter + photo,
        source: info.descriptionurl,
      }
      writeFileSync(file, JSON.stringify(artist, null, 2) + '\n')
      done++
      console.log(`✓ ${p.id}: ${Math.round(out.length / 1000)} KB; large ${large.width}px ${(large.bytes / 1e6).toFixed(1)} MB${p.img.zoom ? `, zoom ${p.img.zoom.width}px` : ''}; ${p.img.license}`)
      await sleep(500)
    } catch (e) {
      failed++
      console.error(`✗ ${p.id} (${title}): ${(e as Error).message}`)
    }
  }
  const used = new Set(artist.paintings.map((p) => p.img.small?.split('/').at(-1)))
  for (const f of readdirSync(dir)) if (!used.has(f)) rmSync(new URL(f, dir))
}
console.log(`${done} fetched, ${failed} failed`)
if (failed) process.exit(1)
