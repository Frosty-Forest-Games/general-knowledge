// Draws paintings with their numbered marks, to check that every mark sits on the thing its text describes.
// node scripts/art-sheet.ts out.png vermeer            all paintings of an artist, with the details' marks
// node scripts/art-sheet.ts out.png signs:vermeer      the pictures and marks of "how to recognise" (artist or school)
// node scripts/art-sheet.ts out.png the-milkmaid …     single paintings, larger; add a grid of tenths with --grid
import { existsSync } from 'node:fs'
import sharp, { type OverlayOptions } from 'sharp'
import type { Artist, Compare, Group, Painting, Sign } from '../src/categories/art/schema.ts'
import { ART, ids, MEDIA, read } from './art-files.ts'

const args = process.argv.slice(2)
const grid = args.includes('--grid')
const [out, ...what] = args.filter((a) => a !== '--grid')
const artists = ids('artists').map((id) => read<Artist>(`artists/${id}.json`))
const all = new Map(artists.flatMap((a) => a.paintings.map((p) => [p.id, p] as const)))
type Item = { p: Painting; marks: { x: number; y: number }[] }
const items: Item[] = what.flatMap((w): Item[] => {
  const a = artists.find((x) => x.id === w)
  if (a) return a.paintings.map((p) => ({ p, marks: p.details }))
  if (all.has(w)) return [{ p: all.get(w)!, marks: all.get(w)!.details }]
  if (w === 'compare') return read<Compare>('compare.json').confused.flatMap((c) => c.rounds.flatMap((r) => (['a', 'b'] as const).map((s) => ({ p: all.get(r[s])!, marks: r.points.map((x) => x[s]) }))))
  const id = w.replace(/^signs:/, '')
  const file = [`artists/${id}.json`, `groups/${id}.json`].find((f) => existsSync(new URL(f, ART)))
  if (!file) throw new Error(`Nothing called "${w}"`)
  const by = new Map<string, Sign[]>()
  for (const s of read<Artist | Group>(file).signs) if ('painting' in s) by.set(s.painting, [...(by.get(s.painting) ?? []), s])
  return [...by].map(([pid, marks]) => ({ p: all.get(pid)!, marks }))
})
// Works shown as text only have no picture to draw.
const shown = items.flatMap(({ p, marks }) => (p.img ? [{ p, img: p.img, marks }] : []))
const cols = Math.min(shown.length, shown.length > 6 ? 4 : shown.length > 2 ? 3 : shown.length)
const W = Math.floor(1560 / cols)
const cells = await Promise.all(
  shown.map(async ({ p, img: pic, marks }) => {
    const img = await sharp(new URL(pic.small, MEDIA).pathname).resize(W - 12, Math.round(W * 1.15), { fit: 'inside' }).png().toBuffer({ resolveWithObject: true })
    const { width: w, height: h } = img.info
    const lines = grid ? Array.from({ length: 9 }, (_, i) => `<path d="M${((i + 1) * w) / 10} 0V${h}M0 ${((i + 1) * h) / 10}H${w}" stroke="#0ff" stroke-width="${i === 4 ? 1.6 : 0.6}" opacity=".7"/>`).join('') : ''
    const dots = marks.map((m, i) => `<g transform="translate(${m.x * w} ${m.y * h})"><circle r="11" fill="#e11" fill-opacity=".85" stroke="#fff" stroke-width="2"/><text y="5" text-anchor="middle" font-size="14" font-weight="700" font-family="sans-serif" fill="#fff">${i + 1}</text></g>`).join('')
    const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h + 22}">${lines}${dots}<rect y="${h}" width="${w}" height="22" fill="#fff"/><text x="3" y="${h + 16}" font-size="14" font-family="sans-serif">${p.id}</text></svg>`)
    return { data: await sharp(img.data).extend({ bottom: 22, background: '#fff' }).composite([{ input: svg }]).png().toBuffer(), h: h + 22 }
  }),
)
let top = 0
const comp: OverlayOptions[] = []
for (let i = 0; i < cells.length; i += cols) {
  const row = cells.slice(i, i + cols)
  row.forEach((c, j) => comp.push({ input: c.data, left: j * W, top }))
  top += Math.max(...row.map((c) => c.h)) + 8
}
await sharp({ create: { width: cols * W, height: top, channels: 3, background: '#ffffff' } }).composite(comp).png().toFile(out)
console.log(`${shown.length} pictures → ${out}`)
