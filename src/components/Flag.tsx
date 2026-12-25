// Country flags from the flag-icons package (MIT). They are bundled with the app, so
// they are saved for offline use on install.
import styles from './Flag.module.css'

const flags = import.meta.glob<string>('/node_modules/flag-icons/flags/4x3/*.svg', {
  eager: true,
  query: '?no-inline',
  import: 'default',
})

// Our own drawings, used instead of the package's where that one is out of date:
// South Sudan (light blue triangle and upright star, fixed in August 2023) and Honduras (navy blue again since 27 January 2026).
// All 197 were compared with the flags that Wikidata names as current on 25 December 2026.
const newer = import.meta.glob<string>('/src/assets/flags/*.svg', { eager: true, query: '?no-inline', import: 'default' })

export function flagUrl(iso2: string) {
  return newer[`/src/assets/flags/${iso2.toLowerCase()}.svg`] ?? flags[`/node_modules/flag-icons/flags/4x3/${iso2.toLowerCase()}.svg`]
}

export function Flag({ iso2, size = 'small', alt = '' }: { iso2: string; size?: 'small' | 'medium' | 'large'; alt?: string }) {
  const src = flagUrl(iso2)
  if (!src) return null
  return <img src={src} alt={alt} className={`${styles.flag} ${styles[size]}`} />
}
