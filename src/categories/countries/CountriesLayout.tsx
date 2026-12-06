import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { ViewerProvider } from '../../components/Viewer'
import styles from './CountriesLayout.module.css'

const tabs = [
  { to: 'read', label: 'Read', icon: <BookIcon /> },
  { to: 'map', label: 'World Map', icon: <MapIcon /> },
  { to: 'quiz', label: 'Quiz Yourself', icon: <CardsIcon /> },
]

export function CountriesLayout() {
  const { pathname } = useLocation()
  // One screen per tab or country: a "read more" panel (…/country/JPN/wonder/3) opens
  // on top of its country page instead of replacing it.
  const screen = pathname.split('/').slice(0, 4).join('/')

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen])

  return (
    <ViewerProvider>
      <div className={styles.shell}>
        <header className={styles.topbar}>
          <Link to="/" className={styles.back} aria-label="Back to Home">
            <span aria-hidden>‹</span> Home
          </Link>
          <span className={styles.category}>Countries</span>
        </header>

        {/* key: replay the fade-in each time the tab changes */}
        <main key={screen} className={`${styles.content} page-enter`}>
          <Outlet />
        </main>

        <nav className={styles.tabbar} aria-label="Countries sections">
          {tabs.map((t) => (
            <NavLink key={t.to} to={t.to} className={({ isActive }) => `${styles.tab} ${isActive ? styles.active : ''}`}>
              {t.icon}
              <span>{t.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </ViewerProvider>
  )
}

function BookIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M12 6.5C10.3 5.2 7.9 4.6 4 4.6v13.2c3.9 0 6.3.6 8 1.9 1.7-1.3 4.1-1.9 8-1.9V4.6c-3.9 0-6.3.6-8 1.9Z" />
      <path d="M12 6.5v13.2" />
    </svg>
  )
}

function MapIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="8.5" />
      <ellipse cx="12" cy="12" rx="3.6" ry="8.5" />
      <path d="M3.5 12h17" />
    </svg>
  )
}

function CardsIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <rect x="7" y="3.5" width="12" height="15" rx="2.2" />
      <path d="M4.5 7.2v11.3a2 2 0 0 0 2 2H15" />
    </svg>
  )
}
