// TEMPORARY review screen for Phase 2: shows everything in one country file so the
// owner can check facts and pictures. Replaced by the real country page in Phase 4.
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { countryIndex, loadCountry, mediaUrl } from '../data'
import type { Country, Media } from '../schema'
import styles from './DataPreview.module.css'

const fmt = (n: number) => n.toLocaleString('en-GB')

export function DataPreview() {
  const { iso3 = '' } = useParams()
  const [c, setC] = useState<Country | null | undefined>(undefined)

  useEffect(() => {
    loadCountry(iso3).then(setC)
  }, [iso3])

  const ready = countryIndex.filter((e) => e.hasData)

  if (c === undefined) return <p className={styles.muted}>Loading…</p>
  if (c === null) return <p>No data for {iso3} yet.</p>

  return (
    <article className={styles.page}>
      <p className={styles.banner}>
        Data preview: for checking facts and pictures. The real country page arrives in phase 4.
      </p>
      <nav className={styles.switcher}>
        {ready.map((e) => (
          <Link key={e.iso3} to={`../preview/${e.iso3}`} className={e.iso3 === c.iso3 ? styles.on : ''}>
            {e.en}
          </Link>
        ))}
      </nav>

      <header className={styles.head}>
        <h1>{c.names.en}</h1>
        <p className={styles.sub}>
          {c.names.ru} · {c.names.native.map((n) => n.script).join(' · ')}
        </p>
        <p className={styles.hook}>“{c.hook}”</p>
      </header>

      <Facts
        rows={[
          ['Capital', c.capital.name],
          ['Population', `${fmt(c.population.value)} (${c.population.year}, ${c.population.source})`],
          ['Area', `${fmt(c.areaKm2)} km²`],
          ['Region', `${c.region} · ${c.continent}`],
        ]}
      />

      <Section title="Name & pronunciation">
        {c.names.native.map((n) => (
          <Facts
            key={n.lang}
            rows={[
              [n.language, n.script + (n.latin !== n.script ? ` (${n.latin})` : '')],
              ['IPA', `/${n.ipa}/`],
              ['English', n.simpleEn],
              ['Russian', n.simpleRu],
            ]}
          />
        ))}
      </Section>

      <Section title="Capital & biggest cities">
        {[c.capital, ...c.largestCities].map((city, i) => (
          <div key={city.name} className={styles.item}>
            <Pictures media={city.media} />
            <h3>
              {i === 0 ? '★ ' : ''}
              {city.name} <span className={styles.muted}>{city.nativeName}</span>
            </h3>
            <p className={styles.muted}>
              {fmt(city.population)} ({city.year}) · {city.location}
            </p>
            <p>{city.about}</p>
          </div>
        ))}
      </Section>

      <Section title="Borders">
        <p>Land: {c.borders.join(', ')}</p>
        <p>Sea: {c.seaNeighbours.join(', ') || 'none'}</p>
      </Section>

      <Section title="Birth of the country">
        <ul className={styles.timeline}>
          {c.timeline.map((t) => (
            <li key={t.date}>
              <b>{t.date}</b> {t.event}
            </li>
          ))}
        </ul>
        <p className={styles.muted}>National day: {c.nationalDay}</p>
      </Section>

      <Section title="Flag & coat of arms">
        <p>{c.flag.meaning}</p>
        <div className={styles.coa}>
          {c.coatOfArms.image && <img src={mediaUrl(c.coatOfArms.image)} alt="Coat of arms" />}
          <p>{c.coatOfArms.meaning}</p>
        </div>
        <p>
          Anthem: <b>{c.anthem.native}</b> “{c.anthem.en}”
        </p>
        {c.anthem.note && <p className={styles.muted}>{c.anthem.note}</p>}
        {c.anthem.audio && <audio controls preload="none" src={mediaUrl(c.anthem.audio)} className={styles.audio} />}
        <Credit m={c.anthem.audio} />
      </Section>

      <Section title="Currency">
        <p>
          <span className={styles.symbol}>{c.currency.symbol}</span> {c.currency.name} ({c.currency.nativeName}) ·{' '}
          {c.currency.code}
        </p>
        <p className={styles.muted}>{c.currency.subunit}</p>
        {c.currency.notesFeature && <p>{c.currency.notesFeature}</p>}
        <Pictures media={c.currency.media} />
      </Section>

      <Section title="Key numbers">
        <Facts
          rows={[
            ['Density', `${fmt(Math.round(c.population.value / c.areaKm2))} per km²`],
            ['Languages', c.languages.join(', ')],
            ['Time zone', c.timeZones.join(', ')],
            ['Calling code', c.callingCode],
            ['Internet', c.tld],
            ['Drives on the', c.drivingSide],
          ]}
        />
      </Section>

      <Section title="Economy">
        <p>{c.exports.map((e) => `${e.icon} ${e.item}`).join('   ')}</p>
        <p>{c.economySummary}</p>
      </Section>

      <Section title={`People & religion (${c.religionYear})`}>
        <div className={styles.bar}>
          {c.religion.map((r) => (
            <span key={r.name} style={{ flex: r.percent }} title={r.name} />
          ))}
        </div>
        <p>{c.religion.map((r) => `${r.name} ${r.percent}%`).join(' · ')}</p>
        <p className={styles.muted}>Main groups: {c.ethnicGroups.join(', ')}</p>
      </Section>

      <Section title="Nature">
        {[c.nature.highestPeak, c.nature.longestRiver, c.nature.largestLake].map(
          (n, i) =>
            n && (
              <div key={n.name} className={styles.item}>
                <Pictures media={n.image ? [n.image] : []} />
                <h3>
                  {['⛰ Highest', '〰 Longest river', '💧 Largest lake'][i]}: {n.name} — {n.fact}
                </h3>
                {n.note && <p className={styles.muted}>{n.note}</p>}
              </div>
            ),
        )}
        <p>{c.nature.climate}</p>
      </Section>

      <Section title="Culture & people to know">
        {Object.entries(c.people).map(([group, list]) => (
          <div key={group}>
            <h3 className={styles.group}>{group}</h3>
            {list.map((p) => (
              <div key={p.name} className={styles.person}>
                <div className={styles.personHead}>
                  {p.portrait ? (
                    <img className={styles.portrait} src={mediaUrl(p.portrait, 'thumb')} alt="" loading="lazy" />
                  ) : (
                    <span className={styles.portrait} />
                  )}
                  <div>
                    <b>{p.name}</b> <span className={styles.muted}>{p.years}</span>
                    <p className={styles.muted}>{p.knownFor}</p>
                  </div>
                </div>
                <p>{p.about}</p>
                {p.works.length > 0 && (
                  <p className={styles.muted}>Works: {p.works.map((w) => `${w.title} (${w.year})`).join(' · ')}</p>
                )}
                <Pictures media={p.media} strip />
                <Credit m={p.portrait} label="Portrait" />
              </div>
            ))}
          </div>
        ))}
      </Section>

      <Section title="10 wonders">
        {c.wonders.map((w) => (
          <div key={w.rank} className={styles.item}>
            <Pictures media={w.media} />
            <h3>
              {w.rank}. {w.name} {w.unesco.listed && <span className={styles.badge}>UNESCO {w.unesco.year}</span>}
            </h3>
            <p className={styles.muted}>
              {w.nativeName} · {w.type} · {w.location}
            </p>
            <p>{w.about}</p>
            <p className={styles.muted}>
              {w.natural ? w.keyFact : `Built ${w.built} by ${w.builtBy}`}
            </p>
          </div>
        ))}
      </Section>

      <Section title="Extras">
        <div className={styles.item}>
          <Pictures media={c.extras.nationalDish.image ? [c.extras.nationalDish.image] : []} />
          <h3>
            {c.extras.nationalDish.name} <span className={styles.muted}>{c.extras.nationalDish.nativeName}</span>
          </h3>
          <p>{c.extras.nationalDish.about}</p>
        </div>
        <p>🏅 {c.extras.sport}</p>
        <p>💡 {c.extras.contribution}</p>
      </Section>

      <Section title="Sources">
        <ul>
          {c.sources.map((s) => (
            <li key={s} className={styles.muted}>
              {s}
            </li>
          ))}
        </ul>
      </Section>
    </article>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2>{title}</h2>
      {children}
    </section>
  )
}

function Facts({ rows }: { rows: [string, string][] }) {
  return (
    <dl className={styles.facts}>
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

function Pictures({ media, strip = false }: { media: Media[]; strip?: boolean }) {
  if (!media.length) return null
  return (
    <div className={strip ? styles.strip : styles.pictures}>
      {media.map((m) => (
        <figure key={m.file}>
          <a href={mediaUrl(m)} target="_blank" rel="noreferrer">
            <img src={mediaUrl(m, strip ? 'thumb' : 'large')} alt={m.title ?? ''} loading="lazy" />
          </a>
          {m.title && (
            <figcaption>
              {m.title}
              {m.year ? `, ${m.year}` : ''}
            </figcaption>
          )}
          {!strip && <Credit m={m} />}
        </figure>
      ))}
    </div>
  )
}

function Credit({ m, label }: { m: Media | null | undefined; label?: string }) {
  if (!m?.license) return null
  return (
    <p className={styles.credit}>
      {label ? `${label}: ` : ''}
      {m.author} ·{' '}
      <a href={m.source} target="_blank" rel="noreferrer">
        {m.license}
      </a>
    </p>
  )
}
