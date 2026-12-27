// The frame of the Solar System category: the same top bar as Countries, without tabs
// (there is one main screen; every page opens from it).
import { useEffect } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { ViewerProvider } from '../../components/Viewer'
import { SourcesButton } from '../../sources/Sources'
import styles from '../countries/CountriesLayout.module.css'
import own from './Solar.module.css'

export function SolarLayout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const atMain = /^\/solar-system\/?$/.test(pathname)
  // Opened straight from a link (no history yet): Back goes to the main screen.
  const back = () => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate('/solar-system'))

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <ViewerProvider>
      <div className={styles.shell}>
        <header className={styles.topbar}>
          {atMain ? (
            <Link to="/" className={styles.back} aria-label="Back to Home">
              <span aria-hidden>‹</span> Home
            </Link>
          ) : (
            <button type="button" className={styles.back} onClick={back}>
              <span aria-hidden>‹</span> Back
            </button>
          )}
          <div className={styles.right}>
            <SourcesButton />
            <span className={styles.category}>Solar System</span>
          </div>
        </header>
        <main key={pathname} className={`${styles.content} ${own.content} page-enter`}>
          <Outlet />
        </main>
      </div>
    </ViewerProvider>
  )
}
