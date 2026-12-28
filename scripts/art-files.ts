// Where the Art section's files are, for its scripts.
import { existsSync, readdirSync, readFileSync } from 'node:fs'

export const ART = new URL('../src/categories/art/data/', import.meta.url)
export const MEDIA = new URL('../public/media/', import.meta.url)
export const ids = (kind: 'artists' | 'groups') =>
  existsSync(new URL(`${kind}/`, ART))
    ? readdirSync(new URL(`${kind}/`, ART))
        .flatMap((f) => f.match(/^([a-z0-9-]+)\.json$/)?.[1] ?? [])
        .sort()
    : []
export const read = <T>(path: string): T => JSON.parse(readFileSync(new URL(path, ART), 'utf8'))
/** The file of an artist, a movement or school, or "compare"; null when there is none. */
export const artFile = (id: string) =>
  [`artists/${id}.json`, `groups/${id}.json`, ...(id === 'compare' ? ['compare.json'] : [])].map((p) => new URL(p, ART)).find((u) => existsSync(u)) ?? null
