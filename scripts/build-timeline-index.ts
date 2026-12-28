// Makes src/categories/timeline/data/index.json (what the slider and the lists need) from the years, the long-lasting
// things and the people. Run: npm run timeline:index   (after every change to these files)
import { writeFileSync } from 'node:fs'
import type { IndexItem, IndexPerson, Item, OngoingFile, Person, TimelineIndex, YearFile } from '../src/categories/timeline/schema.ts'
import { people, readPage, TIMELINE, timelineFile, years } from './timeline-files.ts'
import { FINISHED_DECADES } from '../src/categories/timeline/decades.ts'

const yearOf = (d: string) => Number(d.slice(0, 4))
const short = (id: string, year: number | null, i: Partial<Item> & OngoingFile['items'][string]): IndexItem => ({
  id,
  year,
  kind: i.kind ?? 'event',
  ...(i.date && { date: i.date }),
  ...(i.approx && { approx: true }),
  title: i.title,
  line: i.line,
  form: i.form,
  region: i.region,
  country: i.country,
  highlight: i.highlight ?? true,
  ...(i.major && { major: true }),
  ...(i.people?.length && { people: i.people }),
  ...(i.span && { span: i.span }),
  ...(i.picture?.thumb && { thumb: i.picture.thumb }),
})

export function makeIndex(): TimelineIndex {
  const items = years().flatMap((y) => {
    const f = readPage<YearFile>(y)
    return Object.entries(f.items)
      .sort(([a, x], [b, z]) => x.date.localeCompare(z.date) || a.localeCompare(b))
      .map(([id, i]) => short(id, f.year, i as never))
  })
  const long = timelineFile('ongoing') ? Object.entries(readPage<OngoingFile>('ongoing').items).map(([id, i]) => short(id, null, i)) : []
  long.sort((a, b) => a.span!.from - b.span!.from || a.id.localeCompare(b.id))
  const all: IndexPerson[] = people().map((id) => {
    const p = readPage<Person>(id)
    return {
      id,
      name: p.name,
      ru: p.ru,
      born: yearOf(p.born),
      died: p.died ? yearOf(p.died) : null,
      ...(p.bornApprox && { bornApprox: true }),
      region: p.region,
      country: p.country,
      known: p.known,
      say: [p.native?.simpleEn ?? '', p.native?.simpleRu ?? ''],
      wikis: p.wikis ?? 1,
      ...(p.portrait?.thumb && { thumb: p.portrait.thumb }),
    }
  })
  all.sort((a, b) => a.born - b.born || a.id.localeCompare(b.id))
  return { decades: [...FINISHED_DECADES], items: [...items, ...long], people: all }
}

/** One line per item: easy to compare in git. */
export function indexText(x: TimelineIndex) {
  const lines = (l: unknown[]) => (l.length ? `[\n${l.map((i) => JSON.stringify(i)).join(',\n')}\n]` : '[]')
  return `{"decades":${JSON.stringify(x.decades)},\n"items":${lines(x.items)},\n"people":${lines(x.people)}}\n`
}

if (process.argv[1]?.endsWith('build-timeline-index.ts')) {
  const x = makeIndex()
  writeFileSync(new URL('index.json', TIMELINE), indexText(x))
  console.log(`Timeline index: ${x.items.length} items, ${x.people.length} people`)
}
