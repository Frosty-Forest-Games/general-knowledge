// Loading the Solar System's data. Each page's file is its own small chunk, loaded when the page is opened.
import type { Body, SolarEntry } from './schema'
import indexJson from './data/index.json'

/** Everything on the main screen, in order from the Sun outwards. */
export const solarIndex = indexJson as SolarEntry[]
export const entryOf = (id: string) => solarIndex.find((e) => e.id === id)

const loaders = import.meta.glob<{ default: Body }>(['./data/*.json', '!./data/index.json'])

/** Whether the page has been written. */
export const hasPage = (id: string) => `./data/${id}.json` in loaders

export async function loadBody(id: string): Promise<Body | null> {
  const load = loaders[`./data/${id}.json`]
  return load ? (await load()).default : null
}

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
  neptune: '#5c80bf',
}
export const colourOf = (id: string) => COLOURS[id] ?? '#a8a196'
