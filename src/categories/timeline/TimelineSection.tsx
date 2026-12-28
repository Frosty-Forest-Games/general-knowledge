// The Timeline section: its frame (the same top bar as the other categories) and its pages. Loaded only when it is opened.
import { useLayoutEffect } from 'react'
import { Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router'
import { ViewerProvider } from '../../components/Viewer'
import { SourcesButton } from '../../sources/Sources'
import frame from '../countries/CountriesLayout.module.css'
import { ItemPage } from './pages/ItemPage'
import { PeoplePage } from './pages/PeoplePage'
import { PersonPage } from './pages/PersonPage'
import { SliderPage } from './pages/SliderPage'
import { YearPage } from './pages/YearPage'
import styles from './Timeline.module.css'

export function TimelineSection() {
  return (
    <Routes>
      <Route element={<TimelineLayout />}>
        {/* …/timeline, …/timeline?year=1884 */}
        <Route index element={<SliderPage />} />
        <Route path="year/:year" element={<YearPage />} />
        <Route path="item/:id" element={<ItemPage />} />
        <Route path="person/:id" element={<PersonPage />} />
        <Route path="people" element={<PeoplePage />} />
        <Route path="*" element={<Navigate to="/timeline" replace />} />
      </Route>
    </Routes>
  )
}

/** Where each screen was scrolled to, so that Back returns to the same place. */
const scrolled = new Map<string, number>()

function TimelineLayout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const how = useNavigationType()
  const atMain = /^\/timeline\/?$/.test(pathname)
  // Opened straight from a link (no history yet): Back goes to the slider.
  const back = () => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate('/timeline'))

  useLayoutEffect(() => {
    const to = how === 'POP' ? (scrolled.get(pathname) ?? 0) : 0
    window.scrollTo(0, to)
    // The page may still be loading its file: try again until it is long enough.
    let tries = 0
    const timer = to
      ? window.setInterval(() => (Math.abs(window.scrollY - to) < 4 || ++tries > 20 ? window.clearInterval(timer) : window.scrollTo(0, to)), 50)
      : 0
    // On the way to another screen the browser may jump to the top before this one is gone: that is not a place to remember.
    const note = () => window.location.hash.slice(1).split('?')[0] === pathname && scrolled.set(pathname, window.scrollY)
    window.addEventListener('scroll', note, { passive: true })
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('scroll', note)
    }
    // Only when the screen changes: opening a picture full-screen is a history step on the same screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  return (
    <ViewerProvider>
      <div className={frame.shell}>
        <header className={frame.topbar}>
          {atMain ? (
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
            <span className={frame.category}>Timeline</span>
          </div>
        </header>
        <main key={pathname} className={`${frame.content} ${styles.content} page-enter`}>
          <Outlet />
        </main>
      </div>
    </ViewerProvider>
  )
}
