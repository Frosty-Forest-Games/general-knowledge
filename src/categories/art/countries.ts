// Which country pages link to the Art section (kept apart from the paintings, so that a country page stays light).
// The validator compares it with the artists' countries.
import { Link } from 'react-router'
import { createElement } from 'react'

const ART_COUNTRIES = ['NLD', 'FRA', 'GBR', 'DEU', 'CHE', 'TUN', 'USA', 'NOR', 'AUT', 'DNK', 'JPN', 'RUS']

/** "Paintings and painters from here", on the page of a country that has them. */
export function ArtLink({ iso3, className }: { iso3: string; className?: string }) {
  if (!ART_COUNTRIES.includes(iso3)) return null
  return createElement('p', null, createElement(Link, { to: `/art/place/${iso3}`, className }, 'Paintings and painters in the Art section ›'))
}
