// The Art section: its frame (the same top bar and tabs as Countries) and its pages. Loaded only when it is opened.
import { useEffect, useLayoutEffect } from 'react'
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router'
import { SourcesButton } from '../../sources/Sources'
import frame from '../countries/CountriesLayout.module.css'
import { FullScreenProvider } from './FullScreen'
import { saveSmall } from './offline'
import { ArtistPage } from './pages/ArtistPage'
import { CollectionPage } from './pages/CollectionPage'
import { ComparePage, ConfusedPage, SubjectPage, TwoPage } from './pages/ComparePages'
import { GenrePage, PlacePage } from './pages/WallPages'
import { GroupPage } from './pages/GroupPage'
import { PaintingPage } from './pages/PaintingPage'
import { UnlabelledPage } from './pages/UnlabelledPage'

export function ArtSection() {
  return (
    <Routes>
      <Route element={<ArtLayout />}>
        <Route index element={<CollectionPage />} />
        {/* …/art/group/delft (a school), …/art/group/dutch-17th-century (a movement) */}
        <Route path="group/:id" element={<GroupPage />} />
        <Route path="artist/:id" element={<ArtistPage />} />
        <Route path="painting/:id" element={<PaintingPage />} />
        <Route path="genre/:id" element={<GenrePage />} />
        {/* …/art/place/NLD, …/art/place/NLD/1600 */}
        <Route path="place/:iso3/:century?" element={<PlacePage />} />
        <Route path="compare" element={<ComparePage />} />
        <Route path="compare/two" element={<TwoPage />} />
        <Route path="compare/subject/:id" element={<SubjectPage />} />
        <Route path="compare/confused/:id" element={<ConfusedPage />} />
        <Route path="wall" element={<UnlabelledPage />} />
        <Route path="*" element={<Navigate to="/art" replace />} />
      </Route>
    </Routes>
  )
}

/** Where each screen was scrolled to, so that Back returns to the same painting on a long wall. */
const scrolled = new Map<string, number>()

function ArtLayout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const how = useNavigationType()
  const atTab = /^\/art(\/compare|\/wall)?\/?$/.test(pathname)
  // Opened straight from a link (no history yet): Back goes to the collection.
  const back = () => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate(pathname.startsWith('/art/compare') ? '/art/compare' : '/art'))

  useEffect(() => void saveSmall(), [])

  useLayoutEffect(() => {
    const to = how === 'POP' ? (scrolled.get(pathname) ?? 0) : 0
    window.scrollTo(0, to)
    // The page may still be loading its file: try again until it is long enough.
    let tries = 0
    const timer = to ? window.setInterval(() => (Math.abs(window.scrollY - to) < 4 || ++tries > 20 ? window.clearInterval(timer) : window.scrollTo(0, to)), 50) : 0
    const note = () => scrolled.set(pathname, window.scrollY)
    window.addEventListener('scroll', note, { passive: true })
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('scroll', note)
    }
    // Only when the screen changes: opening a picture full-screen is a history step on the same screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  return (
    <FullScreenProvider>
      <div className={frame.shell}>
        <header className={frame.topbar}>
          {atTab ? (
            <Link to="/" className={frame.back} aria-label="Back to Home">
              <span aria-hidden>‹</span> Home
            </Link>
          ) : (
            <button type="button" className={frame.back} onClick={back}>
              <span aria-hidden>‹</span> Back
            </button>
          )}
          <div className={frame.right}>
            <SourcesButton />
            <span className={frame.category}>Art</span>
          </div>
        </header>
        <main key={pathname} className={`${frame.content} page-enter`}>
          <Outlet />
        </main>
        <nav className={frame.tabbar} aria-label="Art sections">
          <Tab to="/art" label="Collection" on={!/^\/art\/(compare|wall)/.test(pathname)}>
            <rect x="3.5" y="4" width="17" height="16" rx="1.5" />
            <path d="M3.5 13h17M12 4v16" />
          </Tab>
          <Tab to="/art/compare" label="Compare" on={pathname.startsWith('/art/compare')}>
            <rect x="3" y="5" width="8" height="14" rx="1.5" />
            <rect x="13" y="5" width="8" height="14" rx="1.5" />
          </Tab>
          <Tab to="/art/wall" label="Without labels" on={pathname.startsWith('/art/wall')}>
            <path d="M2.8 12S6 5.8 12 5.8 21.2 12 21.2 12 18 18.2 12 18.2 2.8 12 2.8 12Z" />
            <circle cx="12" cy="12" r="2.8" />
          </Tab>
        </nav>
      </div>
    </FullScreenProvider>
  )
}

function Tab({ to, label, on, children }: { to: string; label: string; on: boolean; children: React.ReactNode }) {
  return (
    <NavLink to={to} end className={`${frame.tab} ${on ? frame.active : ''}`}>
      <svg viewBox="0 0 24 24" aria-hidden>
        {children}
      </svg>
      <span>{label}</span>
    </NavLink>
  )
}
