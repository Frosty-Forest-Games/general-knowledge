// Where the Timeline's files are. In the scripts its pages are called "timeline/1884", "timeline/ongoing" and
// "timeline/leo-tolstoy", so that they never clash with a page of another category.
import { existsSync, readdirSync, readFileSync } from 'node:fs'

export const TIMELINE = new URL('../src/categories/timeline/data/', import.meta.url)
export const MEDIA = new URL('../public/media/', import.meta.url)
const names = (dir: string) => readdirSync(new URL(dir, TIMELINE)).flatMap((f) => (f.endsWith('.json') ? [f.slice(0, -5)] : [])).sort()
export const years = () => names('years/')
export const people = () => names('people/')
/** "1884" → its data file; null when there is none. */
export function timelineFile(id: string): URL | null {
  const file = [`years/${id}.json`, `people/${id}.json`, ...(id === 'ongoing' ? ['ongoing.json'] : [])].map((p) => new URL(p, TIMELINE)).find((u) => existsSync(u))
  return file ?? null
}
export const allPages = () => [...years(), ...(timelineFile('ongoing') ? ['ongoing'] : []), ...people()]
export const readPage = <T>(id: string): T => JSON.parse(readFileSync(timelineFile(id)!, 'utf8')) as T
