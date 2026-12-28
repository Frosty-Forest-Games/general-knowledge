// Every category the app knows about. Adding a category = adding an entry here
// plus a folder under src/categories/. Categories marked 'soon' show as "Coming soon".

export interface CategoryInfo {
  id: string
  title: string
  blurb: string
  emoji: string
  status: 'ready' | 'soon'
}

export const categories: CategoryInfo[] = [
  {
    id: 'countries',
    title: 'Countries',
    blurb: 'Read about every country, find it on the map, and quiz yourself.',
    emoji: '🌍',
    status: 'ready',
  },
  {
    id: 'solar-system',
    title: 'Solar System',
    blurb: 'The Sun, the planets and their moons: sizes, missions and what is still unknown.',
    emoji: '🪐',
    status: 'ready',
  },
  {
    id: 'art',
    title: 'Art',
    blurb: 'Movements, schools and painters: learn to recognise them by eye and compare paintings.',
    emoji: '🎨',
    status: 'ready',
  },
  {
    id: 'timeline',
    title: 'Timeline',
    blurb: 'Slide through the years and see what was happening around the world at the same time.',
    emoji: '⏳',
    status: 'ready',
  },
  { id: 'records', title: 'World records', blurb: '', emoji: '🏔️', status: 'soon' },
  { id: 'empires', title: 'Historical empires', blurb: '', emoji: '🏛️', status: 'soon' },
  { id: 'inventions', title: 'Inventions', blurb: '', emoji: '💡', status: 'soon' },
  { id: 'body', title: 'The human body', blurb: '', emoji: '🫀', status: 'soon' },
  { id: 'elements', title: 'Chemical elements', blurb: '', emoji: '⚗️', status: 'soon' },
]
