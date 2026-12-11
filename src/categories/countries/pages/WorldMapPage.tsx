// World Map tab: the blank map fills the screen; small switches at the top for region,
// names and capitals; a label with flag and names appears on the country you tap.
// The same map opens full screen from a country page (`start`), centred on that country.
// Back (or ✕) closes it: opening it adds a history step, as the picture viewer does.
import { useCallback, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation, useNavigate } from 'react-router'
import { useSetting } from '../../../app/settings'
import { ExploreMap, territoryPick, type Picked } from '../../../maps/ExploreMap'
import { TERRITORIES } from '../../../maps/territories'
import { Flag } from '../../../components/Flag'
import { byRegion, entryOf } from '../lists'
import { REGIONS, type Region } from '../schema'
import { alike } from './parts'
import styles from './WorldMapPage.module.css'

// Kept while visiting a country page and coming back.
let lastRegion: Region | 'World' = 'World'
let lastPicked: Picked | null = null

/** Opens the full-screen map on the current page (see `CountryMap`). */
/** Opens the full-screen map on the current page, centred on the country or one of its territories. */
export function useOpenMap() {
  const location = useLocation()
  const navigate = useNavigate()
  return (territory?: string) =>
    navigate(location.pathname + location.search, {
      state: { ...(location.state ?? {}), map: true, territory: typeof territory === 'string' ? territory : undefined },
    })
}

/** The full-screen map for a country page, shown while the history step says so. */
export function CountryMap({ iso3 }: { iso3: string }) {
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as { map?: boolean; territory?: string } | null
  if (!state?.map) return null
  return <WorldMapPage start={iso3} territory={state.territory} onClose={() => navigate(-1)} />
}

export function WorldMapPage({ start, territory, onClose }: { start?: string; territory?: string; onClose?: () => void }) {
  const startTerritory = TERRITORIES.find((t) => t.en === territory)
  const [names, setNames] = useSetting<'on' | 'off'>('mapNames', 'off')
  const [capitals, setCapitals] = useSetting<'on' | 'off'>('mapCapitals', 'off')
  const [region, setRegion] = useState(lastRegion)
  const [focus, setFocus] = useState<{ isos: string[] | null; tick: number }>({ isos: null, tick: 0 })
  const [picked, setPickedState] = useState<Picked | null>(
    startTerritory ? territoryPick(startTerritory) : start ? { iso3: start, name: entryOf(start)?.en ?? start } : lastPicked,
  )
  const cardRef = useRef<HTMLDivElement>(null)

  const setPicked = (p: Picked | null) => {
    if (!start) lastPicked = p
    setPickedState(p)
  }

  const chooseRegion = (r: Region | 'World') => {
    lastRegion = r
    setRegion(r)
    setFocus((f) => ({ isos: r === 'World' ? null : byRegion.find((g) => g.region === r)!.countries.map((e) => e.iso3), tick: f.tick + 1 }))
  }

  // Moves the label to the country as the map moves (no re-render: it happens every frame).
  const onAnchor = useCallback((xy: [number, number] | null) => {
    const card = cardRef.current
    if (!card) return
    if (!xy) return void (card.style.visibility = 'hidden')
    const stage = card.parentElement!
    const w = card.offsetWidth
    const h = card.offsetHeight
    const left = Math.min(stage.clientWidth - w - 8, Math.max(8, xy[0] - w / 2))
    let top = xy[1] - h - 18
    if (top < 64) top = xy[1] + 18
    card.style.transform = `translate(${left}px, ${top}px)`
    card.style.visibility = xy[0] < -20 || xy[1] < -20 || xy[0] > stage.clientWidth + 20 || xy[1] > stage.clientHeight + 20 ? 'hidden' : 'visible'
  }, [])

  const entry = picked?.iso3 ? entryOf(picked.iso3) : undefined

  return createPortal(
    <div className={`${styles.stage} ${start ? styles.full : ''}`} {...(start ? { role: 'dialog', 'aria-label': 'Map' } : {})}>
      <ExploreMap
        showNames={names === 'on'}
        showCapitals={capitals === 'on'}
        focus={focus}
        picked={picked}
        onPick={setPicked}
        onAnchor={onAnchor}
        start={start}
      />

      <div className={styles.tools}>
        {start && (
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close the map">
            ✕
          </button>
        )}
        {!start && (
          <label className={styles.region}>
            <span className={styles.srOnly}>Zoom to a region</span>
            <select value={region} onChange={(e) => chooseRegion(e.target.value as Region | 'World')}>
              <option value="World">🌍 Whole world</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
        )}
        <button type="button" aria-pressed={names === 'on'} onClick={() => setNames(names === 'on' ? 'off' : 'on')}>
          Names
        </button>
        <button type="button" aria-pressed={capitals === 'on'} onClick={() => setCapitals(capitals === 'on' ? 'off' : 'on')}>
          Capitals
        </button>
      </div>

      {picked && (
        <div ref={cardRef} className={styles.card} style={{ visibility: 'hidden' }}>
          {picked.territory ? (
            // A territory: its names, what it is, and a link to the country it belongs to.
            (() => {
              const t = picked.territory
              const owner = t.owner ? entryOf(t.owner) : undefined
              const text = (
                <span className={styles.cardText}>
                  <b>{t.en}</b>
                  <small>{t.ru}</small>
                  <small className={styles.status}>{t.status}</small>
                </span>
              )
              return owner ? (
                <Link to={`/countries/country/${owner.iso3}`} className={styles.cardLink} aria-label={`${t.en}: ${t.status}. Open ${owner.en}`}>
                  <Flag iso2={owner.iso2} />
                  {text}
                  <span className={styles.chevron} aria-hidden>
                    ›
                  </span>
                </Link>
              ) : (
                <div className={styles.cardLink}>{text}</div>
              )
            })()
          ) : entry ? (
            <Link
              to={`/countries/country/${entry.iso3}`}
              className={styles.cardLink}
              // The country this map was opened from: just go back to its page.
              onClick={(ev) => {
                if (entry.iso3 === start) {
                  ev.preventDefault()
                  onClose?.()
                }
              }}
            >
              <Flag iso2={entry.iso2} />
              <span className={styles.cardText}>
                <b>{entry.en}</b>
                <small>{[...entry.natives.filter((n) => !alike(n.text, entry.en, 0) && n.text !== entry.ru).map((n) => n.text), entry.ru].join(' · ')}</small>
                {(picked.capital !== undefined || capitals === 'on') &&
                  entry.capitals.map((c, n) => (
                    <small key={c.en} className={`${styles.capital} ${picked.capital === n && entry.capitals.length > 1 ? styles.capitalOn : ''}`}>
                      ★ {c.en} · {c.ru}
                      {c.role && <span className={styles.role}>{c.role}</span>}
                    </small>
                  ))}
              </span>
              <span className={styles.chevron} aria-hidden>
                ›
              </span>
            </Link>
          ) : (
            <div className={styles.cardLink}>
              <span className={styles.cardText}>
                <b>{picked.name}</b>
                <small>Not one of the 197 countries</small>
              </span>
            </div>
          )}
        </div>
      )}
    </div>,
    document.body,
  )
}
