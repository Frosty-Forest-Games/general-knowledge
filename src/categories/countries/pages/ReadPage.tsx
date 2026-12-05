import { ComingSoon } from '../../../components/ComingSoon'

export function ReadPage() {
  return (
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
  )
}
