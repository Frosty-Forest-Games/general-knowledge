import { Link } from 'react-router'
import { categories } from '../categories/registry'
import styles from './Home.module.css'

export function Home() {
  const ready = categories.filter((c) => c.status === 'ready')
  const soon = categories.filter((c) => c.status === 'soon')

  return (
    <main className={`${styles.page} page-enter`}>
      <header className={styles.header}>
        <h1 className={styles.title}>General Knowledge</h1>
        <p className={styles.subtitle}>Read, look, remember.</p>
      </header>

      <section className={styles.ready}>
        {ready.map((c) => (
          <Link key={c.id} to={`/${c.id}`} className={styles.featured}>
            <GlobeArt className={styles.art} />
            <div className={styles.featuredText}>
              <h2 className={styles.featuredTitle}>{c.title}</h2>
              <p className={styles.featuredBlurb}>{c.blurb}</p>
            </div>
            <span className={styles.arrow} aria-hidden>
              →
            </span>
          </Link>
        ))}
      </section>

      <section aria-labelledby="soon-heading">
        <h2 id="soon-heading" className={styles.sectionLabel}>
          Coming soon
        </h2>
        <ul className={styles.grid}>
          {soon.map((c) => (
            <li key={c.id} className={styles.soonTile}>
              <span className={styles.soonEmoji} aria-hidden>
                {c.emoji}
              </span>
              <span className={styles.soonTitle}>{c.title}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}

function GlobeArt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden>
      <circle cx="60" cy="60" r="44" fill="var(--accent-soft)" />
      <g fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round">
        <circle cx="60" cy="60" r="44" />
        <ellipse cx="60" cy="60" rx="19" ry="44" />
        <path d="M16 60h88M22 38h76M22 82h76" />
      </g>
    </svg>
  )
}
