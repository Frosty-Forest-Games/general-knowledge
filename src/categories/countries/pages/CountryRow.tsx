import { Link } from 'react-router'
import type { IndexEntry } from '../schema'
import type { From } from '../lists'
import { Flag } from '../../../components/Flag'
import { alike } from './parts'
import styles from './Read.module.css'

/** One country in a list: small flag, English name, native name in grey. */
export function CountryRow({ e, from = 'region' }: { e: IndexEntry; from?: From }) {
  // Owner's rule: never repeat the English name.
  const native = alike(e.native, e.en, 0) || e.native === e.ru ? null : e.native
  return (
    <Link to={`/countries/country/${e.iso3}?from=${from}`} className={styles.row}>
      <Flag iso2={e.iso2} />
      <span className={styles.names}>
        <span className={styles.en}>{e.en}</span>
        {native && <span className={styles.native}>{native}</span>}
      </span>
      {e.hasData && (
        <span className={styles.ready} title="Full page ready" aria-label="Full page ready">
          ●
        </span>
      )}
      <span className={styles.chevron} aria-hidden>
        ›
      </span>
    </Link>
  )
}
