import { ComingSoon } from '../../../components/ComingSoon'

export function WorldMapPage() {
  return (
    <ComingSoon
      title="World Map"
      lead="A blank map of the world. Zoom in, tap a country, and its name appears."
      items={[
        'Pinch to zoom, drag to move',
        'Tap a country to see its flag and name',
        'Dots for tiny countries and islands',
        'Jump to a region, show all names, show capitals',
      ]}
      phase={6}
    />
  )
}
