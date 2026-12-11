// Applies the size rules (media-rules.ts) to pictures already downloaded: any picture larger than its
// rule is made smaller, in place, and its width/height in the data file are updated. Files already
// within their rule are left alone (never enlarged or compressed again). fetch-media.ts runs this
// at the end, so new countries are covered automatically. Run alone: npm run data:shrink [-- ISO3…]
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { RULES, ruleFor } from './media-rules.ts'

const DATA_DIR = new URL('../src/categories/countries/data/', import.meta.url)
const MEDIA_DIR = new URL('../public/media/countries/', import.meta.url)

function* pictures(node: any, path: string[] = []): Generator<{ m: any; path: string[] }> {
  if (Array.isArray(node)) for (let i = 0; i < node.length; i++) yield* pictures(node[i], [...path, String(i)])
  else if (node && typeof node === 'object') {
    if ('commons' in node && typeof node.file === 'string' && node.file.endsWith('.webp')) yield { m: node, path }
    for (const [k, v] of Object.entries(node)) yield* pictures(v, [...path, k])
  }
}

/** Shrinks oversized pictures of these countries (country and government files). Returns bytes saved. */
export async function shrink(isoList: string[]): Promise<number> {
  let saved = 0
  for (const iso3 of isoList) {
    for (const url of [new URL(`${iso3}.json`, DATA_DIR), new URL(`gov/${iso3}.json`, DATA_DIR)]) {
      if (!existsSync(url)) continue
      const data = JSON.parse(readFileSync(url, 'utf8'))
      let changed = false
      for (const { m, path } of pictures(data)) {
        const sizes: [string, { px: number; quality: number }][] = [['file', ruleFor(path)]]
        if (m.thumb && m.thumb !== m.file) sizes.push(['thumb', RULES.thumb])
        for (const [key, rule] of sizes) {
          const file = new URL(m[key], MEDIA_DIR)
          if (!existsSync(file)) continue
          const before = readFileSync(file)
          const meta = await sharp(before).metadata()
          if (Math.max(meta.width ?? 0, meta.height ?? 0) <= rule.px) continue
          const out = await sharp(before)
            .resize(rule.px, rule.px, { fit: 'inside', withoutEnlargement: true })
            .webp({ quality: rule.quality, effort: 6 })
            .toBuffer({ resolveWithObject: true })
          if (out.data.length >= before.length && key === 'thumb') continue
          writeFileSync(file, out.data)
          saved += before.length - statSync(file).size
          if (key === 'file') {
            m.width = out.info.width
            m.height = out.info.height
            changed = true
          }
          console.log(`↓ ${m[key]}: ${meta.width}×${meta.height} → ${out.info.width}×${out.info.height}`)
        }
      }
      if (changed) writeFileSync(url, JSON.stringify(data, null, 2) + '\n')
    }
  }
  return saved
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const only = process.argv.slice(2).map((s) => s.toUpperCase())
  const all = [
    ...new Set([...readdirSync(DATA_DIR), ...readdirSync(new URL('gov/', DATA_DIR))].filter((f) => /^[A-Z]{3}\.json$/.test(f)).map((f) => f.slice(0, 3))),
  ]
  const saved = await shrink(only.length ? only : all)
  console.log(`\nSaved ${(saved / 1e6).toFixed(1)} MB.`)
}
