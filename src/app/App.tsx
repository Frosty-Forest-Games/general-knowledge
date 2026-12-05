import { createHashRouter, Navigate, RouterProvider } from 'react-router'
import { Home } from './Home'
import { CountriesLayout } from '../categories/countries/CountriesLayout'
import { ReadPage } from '../categories/countries/pages/ReadPage'
import { WorldMapPage } from '../categories/countries/pages/WorldMapPage'
import { QuizPage } from '../categories/countries/pages/QuizPage'
import { DataPreview } from '../categories/countries/pages/DataPreview'

// Hash-based addresses (…/#/countries/read) so reloading any screen works on GitHub Pages.
const router = createHashRouter([
  { path: '/', element: <Home /> },
  {
    path: '/countries',
    element: <CountriesLayout />,
    children: [
      { index: true, element: <Navigate to="read" replace /> },
      { path: 'read', element: <ReadPage /> },
      { path: 'map', element: <WorldMapPage /> },
      { path: 'quiz', element: <QuizPage /> },
      { path: 'preview/:iso3', element: <DataPreview /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])

export function App() {
  return <RouterProvider router={router} />
}
