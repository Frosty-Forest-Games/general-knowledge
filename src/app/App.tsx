import { createHashRouter, Navigate, RouterProvider } from 'react-router'
import { Home } from './Home'
import { SourcesProvider } from '../sources/Sources'
import { CountriesLayout } from '../categories/countries/CountriesLayout'
import { ReadPage } from '../categories/countries/pages/ReadPage'
import { ListPage } from '../categories/countries/pages/ListPage'
import { WorldMapPage } from '../categories/countries/pages/WorldMapPage'
import { QuizPage } from '../categories/countries/pages/QuizPage'
import { QuizDeckPage } from '../categories/countries/pages/QuizDeckPage'
import { CountryPage } from '../categories/countries/pages/CountryPage'
import { DetailSheet } from '../categories/countries/pages/DetailSheet'
import { SolarLayout } from '../categories/solar-system/SolarLayout'
import { SolarPage } from '../categories/solar-system/pages/SolarPage'
import { BodyPage } from '../categories/solar-system/pages/BodyPage'
import { ComparePage } from '../categories/solar-system/pages/ComparePage'
import { DwarfsPage } from '../categories/solar-system/pages/DwarfsPage'

// Hash-based addresses (…/#/countries/read) so reloading any screen works on GitHub Pages.
const router = createHashRouter([
  { path: '/', element: <Home /> },
  {
    path: '/countries',
    element: <CountriesLayout />,
    children: [
      { index: true, element: <Navigate to="read" replace /> },
      { path: 'read', element: <ReadPage /> },
      { path: 'read/list', element: <ListPage /> },
      { path: 'map', element: <WorldMapPage /> },
      { path: 'quiz', element: <QuizPage /> },
      // One deck: …/quiz/capital?in=Caucasus, …/quiz/mixed, …/quiz/gallery?of=coat
      { path: 'quiz/:type', element: <QuizDeckPage /> },
      {
        path: 'country/:iso3',
        element: <CountryPage />,
        // "Read more" panels: …/country/JPN/wonder/3, …/country/GEO/artists/0
        children: [{ path: ':kind/:id', element: <DetailSheet /> }],
      },
      { path: 'preview/:iso3', element: <Navigate to="../country/FIN" replace /> },
    ],
  },
  {
    path: '/solar-system',
    element: <SolarLayout />,
    children: [
      { index: true, element: <SolarPage /> },
      // …/solar-system/mars, …/solar-system/mars?open=moons
      { path: 'compare', element: <ComparePage /> },
      { path: 'dwarfs', element: <DwarfsPage /> },
      { path: ':id', element: <BodyPage /> },
    ],
  },
  // The Art section brings its own list of pages (src/categories/art/ArtSection.tsx).
  { path: '/art/*', lazy: async () => ({ Component: (await import('../categories/art/ArtSection')).ArtSection }) },
  // The Timeline brings its own list of pages (src/categories/timeline/TimelineSection.tsx).
  { path: '/timeline/*', lazy: async () => ({ Component: (await import('../categories/timeline/TimelineSection')).TimelineSection }) },
  ...(import.meta.env.DEV ? [{ path: '/dev/maps', lazy: async () => ({ Component: (await import('../dev/MapTest')).MapTest }) }] : []),
  { path: '*', element: <Navigate to="/" replace /> },
])

export function App() {
  return (
    <SourcesProvider>
      <RouterProvider router={router} />
    </SourcesProvider>
  )
}
