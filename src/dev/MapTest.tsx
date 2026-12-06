// Development-only screen for checking maps of awkward countries. Not in the published app.
import { WorldMap } from '../maps/WorldMap'
import { CountryOutline } from '../maps/CountryOutline'

const CASES = ['VAT', 'MLT', 'SGP', 'TUV', 'FRA', 'RUS', 'FJI', 'USA', 'NZL', 'CHL', 'IDN', 'XKX', 'GEO', 'JPN']

export function MapTest() {
  // #/dev/maps?c=NOR,DNK checks other countries (e.g. a new batch).
  const asked = new URLSearchParams(location.hash.split('?')[1] ?? '').get('c')
  const cases = asked ? asked.split(',') : CASES
  return (
    <div style={{ padding: 16, display: 'grid', gap: 24 }}>
      {cases.map((iso) => (
        <section key={iso} data-case={iso}>
          <h2>{iso}</h2>
          <WorldMap iso3={iso} compact />
          <div style={{ height: 8 }} />
          <WorldMap iso3={iso} initialZoom />
          <div style={{ width: 220 }}>
            <CountryOutline iso3={iso} />
          </div>
        </section>
      ))}
    </div>
  )
}
