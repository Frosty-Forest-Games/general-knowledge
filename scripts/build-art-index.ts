// Makes src/categories/art/data/index.json from the artists' and groups' files. Run: npm run art:index
import { writeFileSync } from 'node:fs'
import type { ArtIndex, Artist, Group } from '../src/categories/art/schema.ts'
import { ART, ids, read } from './art-files.ts'

const artists = ids('artists').map((id) => read<Artist>(`artists/${id}.json`))
const groups = ids('groups').map((id) => read<Group>(`groups/${id}.json`))
const index: ArtIndex = {
  groups: groups
    .sort((a, b) => a.from - b.from || a.to - b.to || a.name.localeCompare(b.name))
    .map(({ id, kind, parent, name, ru, years, from, to, hook, signs }) => ({
      id,
      kind,
      parent,
      name,
      ru,
      years,
      from,
      to,
      hook,
      pictures: [...new Set(signs.map((s) => s.painting))],
    })),
  artists: artists
    .sort((a, b) => a.sort.localeCompare(b.sort))
    .map(({ id, name, ru, sort, years, born, died, country, schools, face }) => ({ id, name, ru, sort, years, born, died, country, schools, face })),
  paintings: artists
    .flatMap((a) =>
      a.paintings
        .flatMap((p) => (p.img?.small ? [{ ...p, img: p.img }] : []))
        .map((p) => ({
          id: p.id,
          title: p.title,
          artist: a.id,
          attribution: p.attribution,
          date: p.date,
          from: p.from,
          to: p.to,
          schools: p.schools ?? a.schools,
          countries: p.countries ?? [a.country, ...(a.also ?? [])],
          print: /woodblock|woodcut|lithograph/i.test(p.technique) || undefined,
          genres: p.genres,
          subjects: p.subjects,
          small: p.img.small,
          width: p.img.width,
          height: p.img.height,
          large: p.img.large,
          zoom: p.img.zoom,
        })),
    )
    .sort((a, b) => a.from - b.from || a.to - b.to || a.id.localeCompare(b.id)),
  textOnly: artists.flatMap((a) =>
    a.paintings
      .filter((p) => p.textOnly)
      .map((p) => ({ id: p.id, title: p.title, artist: a.id, attribution: p.attribution, date: p.date, schools: p.schools ?? a.schools })),
  ),
}
// One line per item: small, and easy to compare in git.
const lines = (l: unknown[]) => `[\n${l.map((x) => JSON.stringify(x)).join(',\n')}\n]`
writeFileSync(
  new URL('index.json', ART),
  `{"groups":${lines(index.groups)},\n"artists":${lines(index.artists)},\n"paintings":${lines(index.paintings)},\n"textOnly":${lines(index.textOnly)}}\n`,
)
const mb = index.paintings.reduce((s, p) => s + p.large.bytes, 0) / 1e6
console.log(
  `Art index: ${index.groups.length} movements and schools, ${index.artists.length} artists, ${index.paintings.length} paintings and ${index.textOnly.length} without a picture (large versions: ${mb.toFixed(0)} MB)`,
)
