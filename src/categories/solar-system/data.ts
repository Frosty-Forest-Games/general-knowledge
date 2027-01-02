// Loading the Solar System's data. Each page's file is its own small chunk, loaded when the page is opened.
import type { Body, Dwarfs, SolarEntry } from './schema'
import indexJson from './data/index.json'

/** Everything on the main screen, in order from the Sun outwards. */
export const solarIndex = indexJson as SolarEntry[]
export const entryOf = (id: string) => solarIndex.find((e) => e.id === id)

const loaders = import.meta.glob<{ default: Body }>(['./data/*.json', '!./data/index.json', '!./data/dwarfs.json'])
const dwarfs = import.meta.glob<{ default: Dwarfs }>('./data/dwarfs.json')

/** Whether the page has been written. */
export const hasPage = (id: string) => `./data/${id}.json` in loaders

export async function loadBody(id: string): Promise<Body | null> {
  const load = loaders[`./data/${id}.json`]
  return load ? (await load()).default : null
}

/** The cards of the dwarf planets: one page for all of them. */
export const hasDwarfs = Object.keys(dwarfs).length > 0
export const loadDwarfs = async (): Promise<Dwarfs | null> => (await Object.values(dwarfs)[0]?.())?.default ?? null

/** The planets that can be compared. */
export const comparable = solarIndex.filter((e) => e.kind === 'planet' && hasPage(e.id))

/** Where an entry of the list leads. A moon without a page of its own is a card on its planet's page, a dwarf planet one on theirs. */
export const linkOf = (e: SolarEntry) =>
  hasPage(e.id)
    ? `/solar-system/${e.id}`
    : e.of && hasPage(e.of)
      ? `/solar-system/${e.of}?open=moons&card=${e.id}`
      : e.kind === 'dwarf' && hasDwarfs
        ? `/solar-system/dwarfs?open=${e.id}`
        : null

/** Colours of the drawings: calm versions of what the planets look like. */
export const COLOURS: Record<string, string> = {
  sun: '#e9b44c',
  mercury: '#a59c93',
  venus: '#d9bd86',
  earth: '#5b8db3',
  moon: '#b5b1a9',
  mars: '#c26b4b',
  phobos: '#94877b',
  deimos: '#a89a8b',
  jupiter: '#cfa983',
  saturn: '#d8c190',
  uranus: '#98c8c9',
  neptune: '#83b3cf', // only slightly bluer than Uranus (Irwin 2024)
  mimas: '#b4b1ac',
  rhea: '#c2bfb9',
  hyperion: '#a58f78',
  iapetus: '#8d7a66',
  titania: '#b3a79d',
  oberon: '#a3958c',
  umbriel: '#7c7875',
  ariel: '#c0bab2',
  miranda: '#b0aeab',
  io: '#d9c36a',
  europa: '#c9b79f',
  ganymede: '#9c9184',
  callisto: '#7d746b',
  titan: '#d3a554',
  enceladus: '#dfe5e8',
  triton: '#c4b3ab',
  pluto: '#c9ad8c',
  ceres: '#8b8781',
  eris: '#cfcdc8',
  haumea: '#d2cfca',
  makemake: '#b98d72',
}
export const colourOf = (id: string) => COLOURS[id] ?? '#a8a196'
