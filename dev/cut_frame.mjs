// Uses a Commons photo that shows the painting in its frame: cuts it to the painting (only when no good frameless file exists).
// node dev/cut_frame.mjs gustave-caillebotte the-floor-scrapers photo.jpg "File:…" left top width height "Photographer" "CC BY-SA 2.0"
// Colours are not touched. Large (1920 px) goes to public/media/art-large/, small as usual.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

const [artist, id, file, commons, left, top, width, height, author, license] = process.argv.slice(2)
const path = `src/categories/art/data/artists/${artist}.json`
const page = JSON.parse(readFileSync(path, 'utf8'))
const p = page.paintings.find((x) => x.id === id)
const cut = await sharp(file).extract({ left: +left, top: +top, width: +width, height: +height }).png().toBuffer()
const name = `${id}-${createHash('sha1').update(cut).digest('hex').slice(0, 6)}.webp`
let small
for (const [px, quality] of [900, 800, 700].flatMap((px) => [66, 58, 50, 42].map((q) => [px, q])))
  if ((small = await sharp(cut).resize(px, px, { fit: 'inside' }).webp({ quality, effort: 6 }).toBuffer()).length <= 52_000) break
const large = await sharp(cut).resize(1920, 1920, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 84, effort: 6 }).toBuffer()
mkdirSync('public/media/art-large', { recursive: true })
if (p.img.small) rmSync(`public/media/${p.img.small}`, { force: true })
writeFileSync(`public/media/art/${artist}/${name}`, small)
writeFileSync(`public/media/art-large/${name}`, large)
const source = `https://commons.wikimedia.org/wiki/${encodeURIComponent(commons.replaceAll(' ', '_')).replace('%3A', ':')}`
p.img = {
  commons,
  cut: true,
  small: `art/${artist}/${name}`,
  width: +width,
  height: +height,
  large: { url: `art-large/${name}`, width: Math.min(+width, 1920), bytes: large.length },
  license,
  author,
  source,
}
writeFileSync(path, JSON.stringify(page, null, 2) + '\n')
console.log(`${name}: small ${small.length}, large ${large.length} bytes`)
