// Uses a museum's own photograph for a painting when Wikimedia Commons has no good one (allowed for non-commercial use).
// node dev/museum_picture.mjs jacob-van-ruisdael ruisdael-waterfall-rocky downloaded.jpg "The National Gallery, London" "CC BY-NC-ND 4.0" https://museum/page
// The whole picture is only made smaller and saved as WebP: one of 1600 px in public/media/art-large/, one small as usual.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

const [artist, id, file, museum, license, source] = process.argv.slice(2)
const path = `src/categories/art/data/artists/${artist}.json`
const page = JSON.parse(readFileSync(path, 'utf8'))
const p = page.paintings.find((x) => x.id === id)
const { width, height } = await sharp(file).metadata()
const name = `${id}-${createHash('sha1').update(readFileSync(file)).digest('hex').slice(0, 6)}.webp`
let small
for (const quality of [66, 58, 50, 42]) if ((small = await sharp(file).resize(900, 900, { fit: 'inside' }).webp({ quality, effort: 6 }).toBuffer()).length <= 52_000) break
const large = await sharp(file).resize(1920, 1920, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 84, effort: 6 }).toBuffer()
mkdirSync('public/media/art-large', { recursive: true })
if (p.img.small) rmSync(`public/media/${p.img.small}`, { force: true })
writeFileSync(`public/media/art/${artist}/${name}`, small)
writeFileSync(`public/media/art-large/${name}`, large)
p.img = { museum, small: `art/${artist}/${name}`, width, height, large: { url: `art-large/${name}`, width: Math.min(width, 1920), bytes: large.length }, license, source }
writeFileSync(path, JSON.stringify(page, null, 2) + '\n')
console.log(`${name}: small ${small.length}, large ${large.length} bytes, ${width} × ${height}`)
