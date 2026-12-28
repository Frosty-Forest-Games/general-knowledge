import { Link } from 'react-router'
import { categories } from '../categories/registry'
import paintingUrl from '../assets/art-tile.webp'
import tower from '../assets/timeline-tile.webp'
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
            {c.id === 'art' ? (
              <PaintingArt className={styles.art} />
            ) : c.id === 'timeline' ? (
              <TowerArt className={styles.art} />
            ) : c.id === 'solar-system' ? (
              <PlanetArt className={styles.art} />
            ) : (
              <GlobeArt className={styles.art} />
            )}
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

/** A real painting instead of a drawing: a round cut-out of the Girl with a Pearl Earring. */
function PaintingArt({ className }: { className?: string }) {
  return (
    <span className={`${className} ${styles.painting}`} aria-hidden>
      <img src={paintingUrl} alt="" />
    </span>
  )
}

function PlanetArt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden>
      <circle cx="60" cy="60" r="30" fill="var(--accent-soft)" />
      <g fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round">
        <circle cx="60" cy="60" r="30" />
        <path d="M35 74C17 85 7 94 10 98c5 6 32-4 60-23s46-38 42-44c-3-4-15-1-31 6" />
      </g>
      <circle cx="98" cy="86" r="4" fill="var(--accent)" />
      <circle cx="22" cy="26" r="2.5" fill="var(--accent)" />
    </svg>
  )
}

/** The Eiffel Tower in 1889, the year it was finished (Neurdein Frères, no known restrictions): a real picture of the Timeline. */
function TowerArt({ className }: { className?: string }) {
  return <img className={className} src={tower} alt="" style={{ padding: 8, borderRadius: '50%', clipPath: 'circle(30px)' }} />
}
