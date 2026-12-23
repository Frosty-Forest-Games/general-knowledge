// The countries' question types for Quiz Yourself (spec section 7). Each type says how
// many cards a country gives and what the two sides of card number i show; the shared
// engine (src/quiz/QuizDeck.tsx) does the rest.
//
// Types marked `full` need a written country file (pictures, people, wonders); the
// others work for all 197 countries from index.json alone.
import type { ReactNode } from 'react'
import { shuffle, type DeckItem, type QuizCard } from '../../quiz/QuizDeck'
import { Flag, flagUrl } from '../../components/Flag'
import { Speak } from '../../components/Speak'
import { WorldMap } from '../../maps/WorldMap'
import { CountryOutline } from '../../maps/CountryOutline'
import { countryIndex, loadCountry, mediaUrl } from './data'
import { quizItems } from './quizItems'
import { REGIONS, type Country, type IndexEntry, type Media } from './schema'
import { alike, capitalTag, fmt, LangContext, NativeLine, Sounds } from './pages/parts'
import s from './pages/QuizCards.module.css'

export interface QuestionType {
  id: string
  icon: string
  label: string
  /** Prompt → answer, for the picker. */
  hint: string
  full?: boolean
  count: (e: IndexEntry) => number
  card: (e: IndexEntry, c: Country | null, i: number) => QuizCard
}

// ---------- Small pieces ----------

const BigFlag = ({ e }: { e: IndexEntry }) => <img src={flagUrl(e.iso2)} alt={`Flag of ${e.en}`} className={s.bigFlag} draggable={false} />

/** A stored picture, or nothing at all (so the card keeps no empty space for it). */
const photo = (m: Media | null | undefined, alt: string) => (m?.file ? <img src={mediaUrl(m)} alt={alt} className={s.photo} draggable={false} /> : undefined)

/** Map pictures get a box of their own so they shrink to fit the card. */
const MapBox = ({ children }: { children: ReactNode }) => <div className={s.mapBox}>{children}</div>

const Ask = ({ children }: { children: ReactNode }) => <small className={s.ask}>{children}</small>

/** Own-language names that differ from the English and the Russian one (owner's rule: never repeat the English name). */
const ownNames = (e: IndexEntry) => e.natives.filter((n) => !alike(n.text, e.en, 0) && n.text !== e.ru)

/** Under a country name: its own-language names, then the Russian name. */
const Names = ({ e }: { e: IndexEntry }) => <p className={s.names}>{[...ownNames(e).map((n) => n.text), e.ru].join(' · ')}</p>

/** A small flag and the country's name, for answers about people, paintings and places. */
const From = ({ e }: { e: IndexEntry }) => (
  <p className={s.from}>
    <Flag iso2={e.iso2} /> {e.en}
  </p>
)

const urls = (...ms: (Media | null | undefined)[]) => ms.map((m) => mediaUrl(m)).filter((u): u is string => !!u)
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

function spoken(c: Country) {
  return c.names.native.map((n) => ({
    n,
    native: { text: n.script, latin: n.latin !== n.script ? n.latin : undefined, simpleEn: n.simpleEn, simpleRu: n.simpleRu, stressUnknown: n.stressUnknown },
    audio: n.audioFile ? mediaUrl({ commons: null, file: n.audioFile }) : null,
  }))
}

const hasOwnName = (e: IndexEntry) => (ownNames(e).length ? 1 : 0)

// ---------- The question types ----------

export const QUIZ_TYPES: QuestionType[] = [
  {
    id: 'capital',
    icon: '🏛️',
    label: 'Capitals',
    hint: 'Country → capital',
    count: () => 1,
    card: (e, c) => {
      const caps = e.capitals
      const pic = c?.capitals[0].media[0]
      return {
        kind: plural(caps.length, 'Capital', 'Capitals'),
        promptImage: <BigFlag e={e} />,
        prompt: (
          <>
            {e.en}
            <Ask>{caps.length > 1 ? `Its ${caps.length} capitals?` : 'Capital?'}</Ask>
          </>
        ),
        answer: caps.map((cap) => (
          <span key={cap.en} className={s.line}>
            {cap.en}
            {cap.role && <small>{cap.role}</small>}
          </span>
        )),
        answerImage: pic?.file ? (
          photo(pic, caps[0].en)
        ) : (
          <MapBox>
            <CountryOutline
              iso3={e.iso3}
              mapBounds={c?.mapBounds}
              cities={caps.map((x) => ({ name: x.en, lat: x.lat, lon: x.lon, capital: true }))}
              label={`Map of ${e.en}`}
            />
          </MapBox>
        ),
        extra: (
          <>
            <p>{caps.map((x) => x.ru).join(' · ')}</p>
            {c && c.capitals.length === 1 && <NativeLine n={c.capitals[0].native} en={c.capitals[0].name} />}
          </>
        ),
        preload: urls(pic),
      }
    },
  },
  {
    id: 'capitalCountry',
    icon: '📍',
    label: 'Whose capital?',
    hint: 'Capital → country',
    count: (e) => e.capitals.length,
    card: (e, c, i) => {
      const cap = e.capitals[i]
      const pic = c?.capitals[i]?.media[0]
      return {
        kind: 'Whose capital?',
        promptImage: photo(pic, cap.en),
        prompt: (
          <>
            {cap.en}
            {cap.role && <small className={s.role}>{cap.role}</small>}
            <Ask>Capital of which country?</Ask>
          </>
        ),
        answer: e.en,
        answerImage: <BigFlag e={e} />,
        extra: <Names e={e} />,
        preload: urls(pic),
      }
    },
  },
  {
    id: 'flag',
    icon: '🏳️',
    label: 'Flags',
    hint: 'Flag → country',
    count: () => 1,
    card: (e, c) => ({
      kind: 'Flag',
      promptImage: <BigFlag e={e} />,
      prompt: <Ask>Which country?</Ask>,
      answer: e.en,
      answerImage: <BigFlag e={e} />,
      extra: (
        <>
          <Names e={e} />
          {c && <p className={s.note}>{c.flag.meaning}</p>}
        </>
      ),
    }),
  },
  {
    id: 'coat',
    icon: '🛡️',
    label: 'Coats of arms',
    hint: 'Coat of arms → country',
    full: true,
    count: (e) => e.quiz?.coat ?? 0,
    card: (e, c) => {
      const coat = quizItems(c!).coat
      return {
        kind: 'Coat of arms',
        promptImage: photo(coat, 'Coat of arms'),
        prompt: <Ask>Which country?</Ask>,
        answer: e.en,
        answerImage: <BigFlag e={e} />,
        extra: (
          <>
            <Names e={e} />
            <p className={s.note}>{c!.coatOfArms.meaning}</p>
          </>
        ),
        preload: urls(coat),
      }
    },
  },
  {
    id: 'map',
    icon: '🌍',
    label: 'On the map',
    hint: 'Highlighted country → name',
    count: () => 1,
    card: (e, c) => ({
      kind: 'On the map',
      promptImage: (
        <MapBox>
          <WorldMap iso3={e.iso3} mapBounds={c?.mapBounds} zoom="near" choices={['world', 'near']} label="A country on the map" />
        </MapBox>
      ),
      prompt: <Ask>Which country is this?</Ask>,
      answer: e.en,
      answerImage: <BigFlag e={e} />,
      extra: <Names e={e} />,
    }),
  },
  {
    id: 'nativeName',
    icon: '🗣️',
    label: 'Own names',
    hint: 'Native name → country',
    count: hasOwnName,
    card: (e, c) => {
      const own = ownNames(e)[0]
      const said = c && spoken(c).find((x) => x.n.script === own.text)
      return {
        kind: 'In its own language',
        prompt: (
          <>
            <span className={s.nativeBig}>
              {own.text}
              <Speak text={own.text} lang={own.lang} audio={said?.audio} />
            </span>
            {own.latin && !alike(own.latin, e.en, 2) && <small className={s.role}>{own.latin}</small>}
            <Ask>Which country calls itself this?</Ask>
          </>
        ),
        answer: e.en,
        answerImage: <BigFlag e={e} />,
        extra: said ? (
          <p>
            {own.text}: <Sounds n={said.native} />
          </p>
        ) : (
          <Names e={e} />
        ),
      }
    },
  },
  {
    id: 'countryNative',
    icon: '💬',
    label: 'Say it their way',
    hint: 'Country → native name',
    count: hasOwnName,
    card: (e, c) => {
      const said = c ? spoken(c) : []
      return {
        kind: 'In its own language',
        promptImage: <BigFlag e={e} />,
        prompt: (
          <>
            {e.en}
            <Ask>Its name in its own language?</Ask>
          </>
        ),
        answer: ownNames(e).map((n) => {
          const full = said.find((x) => x.n.script === n.text)
          return (
            <span key={n.text} className={s.line}>
              {n.text}
              <Speak text={n.text} lang={n.lang} audio={full?.audio} />
              {(full?.n.language || (n.latin && !alike(n.latin, e.en, 2))) && (
                <small>{[n.latin && !alike(n.latin, e.en, 2) ? n.latin : null, full?.n.language].filter(Boolean).join(' · ')}</small>
              )}
            </span>
          )
        }),
        extra: said
          .filter((x) => !alike(x.n.script, e.en, 0))
          .map(({ n, native }) => (
            <p key={n.script}>
              {n.script}: <Sounds n={native} />
            </p>
          )),
      }
    },
  },
  {
    id: 'neighbours',
    icon: '🧭',
    label: 'Neighbours',
    hint: 'Country → neighbours',
    full: true,
    count: (e) => (e.hasData ? 1 : 0),
    card: (e, c) => {
      const names = (codes: string[]) => codes.map((code) => countryIndex.find((x) => x.iso3 === code)).filter((x): x is IndexEntry => !!x)
      const land = names(c!.borders)
      const sea = names(c!.seaNeighbours)
      return {
        kind: 'Neighbours',
        promptImage: <BigFlag e={e} />,
        prompt: (
          <>
            {e.en}
            <Ask>Which countries border it?</Ask>
          </>
        ),
        answer: land.length ? (
          <span className={s.list}>
            {land.map((x) => (
              <span key={x.iso3}>
                <Flag iso2={x.iso2} /> {x.en}
              </span>
            ))}
          </span>
        ) : (
          <span className={s.listNone}>No land borders</span>
        ),
        answerImage: (
          <MapBox>
            <WorldMap iso3={e.iso3} neighbours={c!.borders} mapBounds={c!.mapBounds} zoom="near" label={`${e.en} and its neighbours`} />
          </MapBox>
        ),
        extra: sea.length > 0 && <p>Across the sea: {sea.map((x) => x.en).join(', ')}</p>,
      }
    },
  },
  {
    id: 'city',
    icon: '🏙️',
    label: 'Cities',
    hint: 'Dot on the map → city',
    full: true,
    count: (e) => e.quiz?.cities ?? 0,
    card: (e, c, i) => {
      const { city, capital } = quizItems(c!).cities[i]
      return {
        kind: 'City',
        promptImage: (
          <MapBox>
            <CountryOutline
              iso3={e.iso3}
              mapBounds={c!.mapBounds}
              cities={[{ name: city.name, lat: city.lat, lon: city.lon }]}
              hideLabels
              label={`A city in ${e.en}`}
            />
          </MapBox>
        ),
        prompt: (
          <>
            {e.en}
            <Ask>Which city is the dot?</Ask>
          </>
        ),
        answer: (
          <>
            {city.name}
            {capital && <small className={s.tag}>{capitalTag(city.role)}</small>}
          </>
        ),
        answerImage: photo(city.media[0], city.name),
        extra: (
          <>
            <NativeLine n={city.native} en={city.name} />
            <p>Population {fmt(city.population)}</p>
          </>
        ),
        preload: urls(city.media[0]),
      }
    },
  },
  {
    id: 'currency',
    icon: '💰',
    label: 'Currencies',
    hint: 'Country → currency',
    full: true,
    count: (e) => (e.hasData ? 1 : 0),
    card: (e, c) => {
      const cur = c!.currency
      return {
        kind: 'Currency',
        promptImage: <BigFlag e={e} />,
        prompt: (
          <>
            {e.en}
            <Ask>Its money?</Ask>
          </>
        ),
        answer: cur.name,
        answerImage: photo(cur.media[0], `${cur.name} banknote`),
        extra: (
          <>
            <NativeLine n={cur.native} en={cur.name} />
            <p>
              {cur.code} · {cur.symbol}
            </p>
          </>
        ),
        preload: urls(cur.media[0]),
      }
    },
  },
  {
    id: 'exports',
    icon: '📦',
    label: 'Exports',
    hint: 'Country → main exports',
    full: true,
    count: (e) => (e.hasData ? 1 : 0),
    card: (e, c) => ({
      kind: 'Main exports',
      promptImage: <BigFlag e={e} />,
      prompt: (
        <>
          {e.en}
          <Ask>What does it sell abroad?</Ask>
        </>
      ),
      answer: (
        <span className={s.list}>
          {c!.exports.map((x) => (
            <span key={x.item}>
              {x.icon} {x.item}
            </span>
          ))}
        </span>
      ),
    }),
  },
  {
    id: 'portrait',
    icon: '👤',
    label: 'Famous people',
    hint: 'Portrait → country',
    full: true,
    count: (e) => e.quiz?.portraits ?? 0,
    card: (e, c, i) => {
      const { person } = quizItems(c!).portraits[i]
      return {
        kind: 'Famous person',
        promptImage: photo(person.portrait, person.name),
        prompt: (
          <>
            {person.name}
            <small className={s.role}>{person.years}</small>
            <Ask>From which country?</Ask>
          </>
        ),
        answer: e.en,
        answerImage: <BigFlag e={e} />,
        extra: (
          <>
            <NativeLine n={person.native} en={person.name} />
            <p className={s.note}>{person.knownFor}</p>
          </>
        ),
        preload: urls(person.portrait),
      }
    },
  },
  {
    id: 'painting',
    icon: '🎨',
    label: 'Paintings',
    hint: 'Painting → artist & country',
    full: true,
    count: (e) => e.quiz?.paintings ?? 0,
    card: (e, c, i) => {
      const { artist, painting } = quizItems(c!).paintings[i]
      return {
        kind: 'Painting',
        promptImage: photo(painting, 'A painting'),
        prompt: <Ask>Who painted it, and where are they from?</Ask>,
        answer: artist.name,
        answerImage: photo(artist.portrait, artist.name),
        extra: (
          <>
            <From e={e} />
            <p>
              <i>{painting.title}</i>
              {painting.year && <> ({painting.year})</>}
            </p>
          </>
        ),
        preload: urls(painting, artist.portrait),
      }
    },
  },
  {
    id: 'wonder',
    icon: '🏰',
    label: 'Wonders',
    hint: 'Photo → place & country',
    full: true,
    count: (e) => e.quiz?.wonders ?? 0,
    card: (e, c, i) => {
      const w = quizItems(c!).wonders[i]
      return {
        kind: 'Wonder',
        promptImage: photo(w.media[0], 'A famous place'),
        prompt: <Ask>What is this place, and where?</Ask>,
        answer: w.name,
        extra: (
          <>
            <From e={e} />
            <NativeLine n={w.native} en={w.name} />
            <p className={s.note}>{w.location}</p>
          </>
        ),
        preload: urls(w.media[0]),
      }
    },
  },
  {
    id: 'wonderPin',
    icon: '📌',
    label: 'Where’s the wonder?',
    hint: 'Pin on the map → wonder',
    full: true,
    count: (e) => e.quiz?.pins ?? 0,
    card: (e, c, i) => {
      const w = quizItems(c!).pins[i]
      return {
        kind: 'Wonder on the map',
        promptImage: (
          <MapBox>
            <CountryOutline
              iso3={e.iso3}
              mapBounds={c!.mapBounds}
              pins={[{ n: '?', lat: w.lat, lon: w.lon, label: 'A wonder' }]}
              label={`A place in ${e.en}`}
            />
          </MapBox>
        ),
        prompt: (
          <>
            {e.en}
            <Ask>Which wonder is at the pin?</Ask>
          </>
        ),
        answer: w.name,
        answerImage: photo(w.media[0], w.name),
        extra: (
          <>
            <NativeLine n={w.native} en={w.name} />
            <p className={s.note}>{w.location}</p>
          </>
        ),
        preload: urls(w.media[0]),
      }
    },
  },
]

export const typeById = (id: string) => QUIZ_TYPES.find((t) => t.id === id)

// ---------- Scope and decks ----------

export type Scope = 'World' | 'favourites' | (typeof REGIONS)[number]

export function scopeEntries(scope: string, favourites: string[]): IndexEntry[] {
  if (scope === 'favourites') return countryIndex.filter((e) => favourites.includes(e.iso3))
  if ((REGIONS as readonly string[]).includes(scope)) return countryIndex.filter((e) => e.region === scope)
  return countryIndex
}

export const scopeName = (scope: string) => (scope === 'favourites' ? 'Favourites' : scope === 'World' ? 'Whole world' : scope)

export function countCards(typeId: string, entries: IndexEntry[]) {
  const types = typeId === 'mixed' ? QUIZ_TYPES : [typeById(typeId)!]
  return types.reduce((n, t) => n + entries.reduce((m, e) => m + t.count(e), 0), 0)
}

function itemsOf(t: QuestionType, entries: IndexEntry[]): DeckItem[] {
  return entries.flatMap((e) =>
    Array.from({ length: t.count(e) }, (_, i) => ({
      id: `${t.id}:${e.iso3}:${i}`,
      load: async () => {
        const c = e.hasData ? await loadCountry(e.iso3) : null
        return inLanguage(c, t.card(e, c, i))
      },
    })),
  )
}

/** Speaker buttons on a card use the country's own language. */
function inLanguage(c: Country | null, card: QuizCard): QuizCard {
  const lang = c?.speechLang ?? c?.names.native[0].lang ?? 'en'
  const wrap = (node: ReactNode) => (node == null || node === false ? undefined : <LangContext.Provider value={lang}>{node}</LangContext.Provider>)
  return {
    ...card,
    prompt: wrap(card.prompt),
    answer: wrap(card.answer),
    extra: wrap(card.extra),
    promptImage: wrap(card.promptImage),
    answerImage: wrap(card.answerImage),
  }
}

/**
 * Shuffled cards, those not seen yet first: no repeats until the whole set has been shown.
 * Mixed takes turns between the kinds of question, so 15 paintings a country don't crowd out its capital.
 */
export function buildDeck(typeId: string, entries: IndexEntry[], seen: Set<string>): DeckItem[] {
  const order = (list: DeckItem[]) => [...shuffle(list.filter((x) => !seen.has(x.id))), ...shuffle(list.filter((x) => seen.has(x.id)))]
  if (typeId !== 'mixed') return order(itemsOf(typeById(typeId)!, entries))
  const lists = QUIZ_TYPES.map((t) => order(itemsOf(t, entries))).filter((l) => l.length)
  const out: DeckItem[] = []
  while (lists.length) {
    const k = Math.floor(Math.random() * lists.length)
    out.push(lists[k].shift()!)
    if (!lists[k].length) lists.splice(k, 1)
  }
  return out
}
