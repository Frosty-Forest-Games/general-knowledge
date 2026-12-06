// What a full country file offers the quiz, in a fixed order. Shared by the app (to
// build cards) and scripts/build-index.ts (to store the counts in index.json, so the quiz
// can count and shuffle cards without loading every country file).
import type { Country } from './schema'

const PEOPLE_ORDER = ['historical', 'artists', 'writers', 'composers', 'directors'] as const

export function quizItems(c: Country) {
  const people = PEOPLE_ORDER.flatMap((kind) => c.people[kind].map((person) => ({ kind, person })))
  return {
    coat: c.coatOfArms.image?.file ? c.coatOfArms.image : null,
    cities: [...c.capitals.map((city) => ({ city, capital: true })), ...c.largestCities.map((city) => ({ city, capital: false }))],
    portraits: people.filter(({ person }) => person.portrait?.file),
    paintings: c.people.artists.flatMap((artist) => artist.media.filter((m) => m.type !== 'audio' && m.file).map((painting) => ({ artist, painting }))),
    wonders: c.wonders.filter((w) => w.media[0]?.file),
    pins: c.wonders,
  }
}

export interface QuizCounts {
  coat: number
  cities: number
  portraits: number
  paintings: number
  wonders: number
  pins: number
}

export function quizCounts(c: Country): QuizCounts {
  const q = quizItems(c)
  return {
    coat: q.coat ? 1 : 0,
    cities: q.cities.length,
    portraits: q.portraits.length,
    paintings: q.paintings.length,
    wonders: q.wonders.length,
    pins: q.pins.length,
  }
}
