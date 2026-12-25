// Two country-page sections that work for every country, written or not:
// Government (from data/gov/{ISO3}.json) and Territories (from src/maps/territories.ts).
import { useEffect, useState } from 'react'
import { loadGovernment, mediaUrl } from '../data'
import type { Government } from '../schema'
import { useViewer } from '../../../components/Viewer'
import { Src } from '../../../sources/Sources'
import { TERRITORIES, type TerritoryKind } from '../../../maps/territories'
import { entryOf } from '../lists'
import { Credit, initials, LangContext, NativeLine, SoundCredits, toViewer } from './parts'
import { useOpenMap } from './WorldMapPage'
import page from './CountryPage.module.css'
import styles from './Government.module.css'

const HEAD_OF = { state: 'Head of state', government: 'Head of government', both: 'Head of state and government' }

/** `heading`: for short pages, which have no topic sections; nothing is shown until the file exists. */
export function GovernmentSection({ iso3, heading }: { iso3: string; heading?: boolean }) {
  const [g, setG] = useState<Government | null | undefined>(undefined)
  const open = useViewer()
  useEffect(() => {
    setG(undefined)
    loadGovernment(iso3).then(setG)
  }, [iso3])
  if (g === undefined) return null
  if (!g) return heading ? null : <p className={page.muted}>Not written yet.</p>
  return (
    <LangContext.Provider value={entryOf(iso3)?.speechLang ?? entryOf(iso3)?.natives[0]?.lang ?? 'en'}>
      {heading && <h2 className={styles.heading}>Government</h2>}
      <p className={styles.system}>
        <Src p="gov:system">{g.system}</Src>
      </p>
      <p>
        <Src p="gov:summary">{g.summary}</Src>
      </p>
      {g.leaders.map((l, i) => (
        <div key={l.name} className={styles.leader}>
          <button
            type="button"
            className={styles.photo}
            disabled={!l.portrait}
            onClick={() => l.portrait && open(toViewer([l.portrait], `${l.role} ${l.name}`))}
            aria-label={l.portrait ? `View the portrait of ${l.name}` : undefined}
          >
            {l.portrait ? <img src={mediaUrl(l.portrait)} alt="" loading="lazy" /> : <span>{initials(l.name)}</span>}
          </button>
          <div className={styles.text}>
            <p className={styles.role}>
              <Src p={`gov:leaders.${i}.role`}>{l.role}</Src>
              {l.headOf && <span className={styles.tag}>
                  <Src p={`gov:leaders.${i}.headOf`}>{HEAD_OF[l.headOf]}</Src>
                </span>}
              {l.main && <span className={`${styles.tag} ${styles.main}`}>Holds most power</span>}
            </p>
            <h3>
              <Src p={`gov:leaders.${i}.name`}>{l.name}</Src>
            </h3>
            <p className={styles.ru}>
              <Src p={`gov:leaders.${i}.ru`}>{l.ru}</Src>
            </p>
            {l.native && <NativeLine n={l.native} en={l.name} p={`gov:leaders.${i}.native`} />}
            <p className={styles.since}>
              Since <Src p={`gov:leaders.${i}.since`}>{l.since}</Src>
            </p>
            <p className={styles.power}>
              <Src p={`gov:leaders.${i}.power`}>{l.power}</Src>
            </p>
            <Credit m={l.portrait} label="Photo" />
          </div>
        </div>
      ))}
      <p className={page.muted}>Office holders as of {g.checked}.</p>
      <SoundCredits data={g} />
    </LangContext.Provider>
  )
}

const KIND_LABEL: Record<TerritoryKind, (owner: string) => string> = {
  part: (o) => `Part of ${o}`,
  dependency: () => 'Territory',
  associated: () => 'Self-governing',
  disputed: () => 'Disputed',
}

export const territoriesOf = (iso3: string) => TERRITORIES.filter((t) => t.owner === iso3 && t.kind !== 'disputed')

export function TerritoriesSection({ iso3 }: { iso3: string }) {
  const openMap = useOpenMap()
  const list = territoriesOf(iso3)
  const owner = entryOf(iso3)?.en ?? iso3
  // Parts of the country first, then the lands that run their own affairs.
  const order: TerritoryKind[] = ['part', 'associated', 'dependency']
  return (
    <>
      {order.flatMap((k) =>
        list
          .filter((t) => t.kind === k)
          .map((t) => (
            <div key={t.en} className={styles.territory}>
              <h3>
                {t.en} <span className={styles.tag}>{KIND_LABEL[k](owner)}</span>
              </h3>
              <p className={styles.ru}>{t.ru}</p>
              <p className={styles.status}>{t.status}</p>
              {t.about && <p className={styles.power}>{t.about}</p>}
              <button type="button" className={styles.mapLink} onClick={() => openMap(t.en)}>
                🗺 See it on the map
              </button>
            </div>
          )),
      )}
      <button type="button" className={styles.mapButton} onClick={() => openMap()}>
        🗺 See them all on the map
      </button>
    </>
  )
}
