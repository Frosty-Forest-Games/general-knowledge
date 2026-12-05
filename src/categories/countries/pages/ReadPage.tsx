import { Link } from 'react-router'
import { ComingSoon } from '../../../components/ComingSoon'
import { countryIndex } from '../data'

export function ReadPage() {
  const ready = countryIndex.filter((e) => e.hasData)
  return (
    <>
    <ComingSoon
      title="Read"
      lead="Open any country and read about it: short facts first, tap for more."
      items={[
        'Country list by region, or A–Z',
        'Random country, with “Another”',
        'Search by English, Russian or native name',
        'Favourites at the top',
      ]}
      phase={5}
    />
    {ready.length > 0 && (
      <p style={{ marginTop: 24 }}>
        Sample data to check:{' '}
        {ready.map((e, i) => (
          <span key={e.iso3}>
            {i > 0 && ' · '}
            <Link to={`../preview/${e.iso3}`} style={{ color: 'var(--accent)', fontWeight: 500 }}>
              {e.en} →
            </Link>
          </span>
        ))}
      </p>
    )}
    </>
  )
}
