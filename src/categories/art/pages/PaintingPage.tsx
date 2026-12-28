import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Src, usePageSources } from '../../../sources/Sources'
import { Facts } from '../../countries/pages/parts'
import page from '../../countries/pages/CountryPage.module.css'
import { artistOf, paintingOf, paintingsBy, textOnlyOf } from '../data'
import { useFullScreen } from '../FullScreen'
import { GroupLinks, Marked, Notes, PlainNotes, Section, Small, Texts } from '../parts'
import { GENRES } from '../schema'
import { useArtist } from './ArtistPage'
import styles from '../Art.module.css'

export function PaintingPage() {
  const { id = '' } = useParams()
  const shown = paintingOf(id)
  const e = shown ?? textOnlyOf(id)
  const a = useArtist(e?.artist)
  const [on, setOn] = useState<number | null>(null)
  const open = useFullScreen()
  usePageSources('art', e?.artist)
  if (!e) return <p className={page.muted}>There is no such painting.</p>
  const at = a?.paintings.findIndex((x) => x.id === id) ?? -1
  const p = a?.paintings[at]
  const path = `paintings.${at}`
  const others = paintingsBy(e.artist).filter((x) => x.id !== id)
  return (
    <article>
      {shown && (
        <>
          <Marked p={shown} notes={p?.details ?? []} on={on} set={setOn} tall />
          <div className={styles.under}>
            <button type="button" onClick={() => open({ id, notes: p?.details ?? [], at: null })}>
              Zoom in
            </button>
            <Link to={`/art/compare/two?a=${id}`}>Compare</Link>
          </div>
        </>
      )}

      <h1 className={styles.paintingTitle}>
        <Src p={`${path}.title`}>{e.title}</Src>
      </h1>
      {p?.original && (
        <p className={styles.original}>
          <Src p={`${path}.original`}>{p.original}</Src>
        </p>
      )}
      <p className={styles.by}>
        {e.attribution && (
          <>
            <Src p={`${path}.attribution`}>{e.attribution}</Src>
            {' · '}
          </>
        )}
        <Link to={`/art/artist/${e.artist}`} className={page.link}>
          {artistOf(e.artist)?.name}
        </Link>
        , <Src p={`${path}.date`}>{e.date}</Src>
      </p>
      {!p ? (
        <p className={page.muted}>{a === undefined ? 'Loading…' : ''}</p>
      ) : (
        <>
          <div className={styles.lead}>
            <Texts list={p.about} p={`${path}.about`} />
          </div>
          {p.details.length > 0 && (
            <Section title="Details to notice">
              {shown ? (
                <Notes notes={p.details} on={on} set={setOn} path={(i) => `${path}.details.${i}`} />
              ) : (
                <PlainNotes notes={p.details} path={(i) => `${path}.details.${i}`} />
              )}
            </Section>
          )}
          {!!p.story?.length && (
            <Section title="Its story">
              <Texts list={p.story} p={`${path}.story`} />
            </Section>
          )}
          <Section title="Facts">
            <Facts
              rows={[
                ['Date', <Src p={`${path}.date`}>{p.date}</Src>],
                ['Technique', <Src p={`${path}.technique`}>{p.technique}</Src>],
                ['Size', <Src p={`${path}.size`}>{p.size}</Src>],
                ['Where', <Src p={`${path}.where`}>{p.where}</Src>],
                [
                  'Genre',
                  p.genres.map((g, i) => (
                    <span key={g}>
                      {i > 0 && ', '}
                      <Link to={`/art/genre/${g}`} className={page.link}>
                        {GENRES[g]}
                      </Link>
                    </span>
                  )),
                ],
              ]}
            />
            <p className={page.credit}>
              {!p.img ? (
                'Without a picture: this app shows nobody naked or half-naked who was, or may have been, under 18.'
              ) : (
                <>
                  Picture: {p.img.author ? `${p.img.author} · ` : ''}
                  <a href={p.img.source} target="_blank" rel="noreferrer">
                    {p.img.museum ? `© ${p.img.museum}` : 'Wikimedia Commons'}, {p.img.license}
                  </a>
                  {p.img.cut && ' (cut to the picture)'}
                </>
              )}
            </p>
          </Section>
          <GroupLinks list={e.schools} />
        </>
      )}
      {others.length > 0 && (
        <Section title={`More by ${artistOf(e.artist)?.name}`}>
          <div className={styles.strip}>
            {others.map((x) => (
              <Link key={x.id} to={`/art/painting/${x.id}`} aria-label={x.title}>
                <Small p={x} />
              </Link>
            ))}
          </div>
        </Section>
      )}
    </article>
  )
}
