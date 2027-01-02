// Pluto and the other dwarf planets: one page with a small card each.
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useViewer } from '../../../components/Viewer'
import { Src, usePageSources } from '../../../sources/Sources'
import { mediaUrl } from '../../countries/data'
import { Credit, Facts, toViewer } from '../../countries/pages/parts'
import page from '../../countries/pages/CountryPage.module.css'
import { loadDwarfs } from '../data'
import type { Dwarfs } from '../schema'
import { Say, Texts } from './BodyPage'
import styles from '../Solar.module.css'

export function DwarfsPage() {
  const open = useSearchParams()[0].get('open')
  const [d, setD] = useState<Dwarfs | null | undefined>(undefined)
  const view = useViewer()
  usePageSources('solar-system', 'dwarfs')
  useEffect(() => {
    loadDwarfs().then(setD)
  }, [])
  // Opened from the list on the main screen: go straight to that card.
  useEffect(() => {
    if (d && open) requestAnimationFrame(() => document.getElementById(`c-${open}`)?.scrollIntoView({ block: 'start' }))
  }, [d, open])

  if (d === undefined) return <p className={page.muted}>Loading…</p>
  if (!d) return <p className={page.muted}>This page hasn’t been written yet.</p>
  return (
    <>
      <h1 className={styles.mainTitle}>Dwarf planets</h1>
      <Texts list={d.text} p="text" />
      {d.cards.map((c, i) => {
        const p = `cards.${i}`
        return (
          <section key={c.id} id={`c-${c.id}`} className={`${styles.moonCard} ${styles.dwarf}`}>
            {c.photo && (
              <button type="button" onClick={() => view(toViewer([c.photo!], c.name.en))} aria-label={`View the photo of ${c.name.en} full-screen`}>
                <img src={mediaUrl(c.photo)} alt="" />
              </button>
            )}
            <div>
              <h2>
                <Src p={`${p}.name.en`}>{c.name.en}</Src>{' '}
                <span className={page.fact}>
                  <Src p={`${p}.name.ru`}>{c.name.ru}</Src>
                </span>
              </h2>
              <Say say={c.say} p={`${p}.say`} />
              <p>
                <Src p={`${p}.fact`}>{c.fact}</Src>
              </p>
              <Facts
                rows={[
                  ['Discovered', <Src p={`${p}.discovered`}>{c.discovered}</Src>],
                  ['Diameter', <Src p={`${p}.diameter`}>{c.diameter}</Src>],
                  ['Distance from the Sun', <Src p={`${p}.distance`}>{c.distance}</Src>],
                  ['Year', <Src p={`${p}.year`}>{c.year}</Src>],
                  ['Moons', <Src p={`${p}.moons`}>{c.moons}</Src>],
                ]}
              />
              {c.photo?.title && (
                <p className={page.credit}>
                  <Src p={`${p}.photo.title`}>{c.photo.title}</Src>
                </p>
              )}
              <Credit m={c.photo} />
            </div>
          </section>
        )
      })}
    </>
  )
}
