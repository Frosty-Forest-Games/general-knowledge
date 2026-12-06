// One numbered picture of all a country's downloaded images, to look at every one before
// publishing. Run: npm run data:sheet -- ISO3 /path/to/sheet.png
// Prints a legend (number → where the picture is used → Commons file).
import { readFileSync } from 'node:fs'
import sharp from 'sharp'

const [iso3, out] = process.argv.slice(2)
if (!iso3 || !out) throw new Error('Usage: npm run data:sheet -- ISO3 /path/to/sheet.png')

const data = JSON.parse(readFileSync(new URL(`../src/categories/countries/data/${iso3.toUpperCase()}.json`, import.meta.url), 'utf8'))
const media = new URL('../public/media/countries/', import.meta.url)

// Walk the whole file and collect every downloaded picture with the path that leads to it.
const found: { where: string; file: string; commons: string }[] = []
function walk(v: any, path: string) {
  if (Array.isArray(v)) return v.forEach((x, i) => walk(x, `${path}[${i}]`))
  if (v && typeof v === 'object') {
    if (typeof v.file === 'string' && v.type !== 'audio' && !/\.(m4a|mp3|ogg)$/.test(v.file)) {
      found.push({ where: `${path}${v.title ? ` "${v.title}"` : ''}`, file: v.thumb ?? v.file, commons: v.commons ?? '(own file)' })
    }
    for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k)
  }
}
walk(data, '')

const CELL = 220
const COLS = 6
const rows = Math.ceil(found.length / COLS)
const tiles = await Promise.all(
  found.map(async (f, i) => {
    const img = await sharp(new URL(f.file, media).pathname, { density: 72 })
      .resize(CELL - 10, CELL - 34, { fit: 'contain', background: '#ffffff' })
      .flatten({ background: '#ffffff' })
      .png()
      .toBuffer()
    const label = Buffer.from(
      `<svg width="${CELL}" height="28"><rect width="100%" height="100%" fill="#fff"/><text x="6" y="20" font-family="sans-serif" font-size="18" font-weight="bold" fill="#000">${i + 1}</text></svg>`,
    )
    return [
      { input: label, left: (i % COLS) * CELL, top: Math.floor(i / COLS) * CELL },
      { input: img, left: (i % COLS) * CELL + 5, top: Math.floor(i / COLS) * CELL + 28 },
    ]
  }),
)

await sharp({ create: { width: COLS * CELL, height: rows * CELL, channels: 3, background: '#e8e8e8' } })
  .composite(tiles.flat())
  .png()
  .toFile(out)

found.forEach((f, i) => console.log(`${i + 1}. ${f.where} — ${f.commons}`))
console.log(`\n${found.length} pictures → ${out}`)
