// Building blocks shared by the Art section's pages.
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Src } from '../../sources/Sources'
import { artistOf, groupOf, makerOf, mb, paintingOf, smallUrl } from './data'
import { useFullScreen } from './FullScreen'
import { useDownload } from './offline'
import type { PaintingEntry, PlainSign, Sign } from './schema'
import styles from './Art.module.css'
import zoom from './Zoom.module.css'

export const Texts = ({ list, p }: { list: string[]; p: string }) =>
  list.map((t, i) => (
    <p key={i} className={styles.text}>
      <Src p={`${p}.${i}`}>{t}</Src>
    </p>
  ))

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2>{title}</h2>
      {children}
    </section>
  )
}

export function Choice<T extends string>({ label, options, value, set }: { label: string; options: Record<T, string>; value: T; set: (v: T) => void }) {
  return (
    <div className={styles.choice} role="radiogroup" aria-label={label}>
      {(Object.keys(options) as T[]).map((v) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} className={value === v ? styles.chosen : ''} onClick={() => set(v)}>
          {options[v]}
        </button>
      ))}
    </div>
  )
}

export function Small({ p, secret }: { p: PaintingEntry; secret?: boolean }) {
  return <img src={smallUrl(p)} width={p.width} height={p.height} alt={secret ? '' : p.title} loading="lazy" decoding="async" />
}

/** A wall of paintings in columns; each opens its page. Only the ones on screen are loaded. */
export function Wall({ list, by = true }: { list: PaintingEntry[]; by?: boolean }) {
  return (
    <Columns list={list}>
      {(p) => (
        <Link key={p.id} to={`/art/painting/${p.id}`} className={styles.tile}>
          <Small p={p} />
          <span className={styles.tileText}>
            {p.title}
            <small>{by ? `${makerOf(p)}, ${p.date}` : p.date}</small>
          </span>
        </Link>
      )}
    </Columns>
  )
}

/** Two columns on a phone, filled so that both end at about the same height, in reading order. */
export function Columns({ list, children }: { list: PaintingEntry[]; children: (p: PaintingEntry) => ReactNode }) {
  const cols: PaintingEntry[][] = [[], []]
  const tall = [0, 0]
  for (const p of list) {
    const i = tall[1] < tall[0] ? 1 : 0
    cols[i].push(p)
    tall[i] += p.height / p.width + 0.25
  }
  return (
    <div className={styles.wall}>
      {cols.map((c, i) => (
        <div key={i}>{c.map(children)}</div>
      ))}
    </div>
  )
}

/** Telltale signs, marked on real paintings: tap a number to read about it. */
export function Signs({ signs, p }: { signs: (Sign | PlainSign)[]; p: string }) {
  const groups = new Map<string, (Sign & { path: string })[]>()
  const plain: ReactNode[] = []
  signs.forEach((s, i) => {
    const path = `${p}.${i}`
    if ('painting' in s) groups.set(s.painting, [...(groups.get(s.painting) ?? []), { ...s, path }])
    else
      plain.push(
        <p key={i} className={styles.text}>
          <b>{s.label}.</b> <Src p={`${path}.text`}>{s.text}</Src>
        </p>,
      )
  })
  return [...[...groups].map(([id, list]) => <SignPicture key={id} id={id} signs={list} />), ...plain]
}

function SignPicture({ id, signs }: { id: string; signs: (Sign & { path: string })[] }) {
  const [on, setOn] = useState<number | null>(null)
  const p = paintingOf(id)
  if (!p) return null
  return (
    <figure className={styles.sign}>
      <Marked p={p} notes={signs} on={on} set={setOn} />
      <figcaption>
        <Link to={`/art/painting/${p.id}`}>
          {p.title}, {p.date}
        </Link>
        {' · '}
        {makerOf(p)}
      </figcaption>
      <Notes notes={signs} on={on} set={setOn} path={(i) => signs[i].path} />
    </figure>
  )
}

export interface MarkNote {
  x: number
  y: number
  label: string
  text: string
}

/** A still picture with numbered marks; the picture itself opens full-screen. */
export function Marked({
  p,
  notes,
  on,
  set,
  tall,
}: {
  p: PaintingEntry
  notes: MarkNote[]
  on: number | null
  set: (i: number | null) => void
  tall?: boolean
}) {
  const open = useFullScreen()
  return (
    <div className={styles.markedBox}>
      <div
        className={styles.marked}
        style={{ aspectRatio: `${p.width} / ${p.height}`, maxWidth: `calc(${tall ? 74 : 62}dvh * ${(p.width / p.height).toFixed(3)})` }}
      >
        <button type="button" className={styles.whole} onClick={() => open({ id: p.id, notes, at: on })} aria-label={`Open ${p.title} full-screen`}>
          <Small p={p} />
        </button>
        {notes.map((n, i) => (
          <button
            key={i}
            type="button"
            className={`${zoom.mark} ${on === i ? zoom.on : ''}`}
            style={{ left: `${n.x * 100}%`, top: `${n.y * 100}%` }}
            aria-label={n.label}
            aria-pressed={on === i}
            onClick={() => set(on === i ? null : i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  )
}

/** The texts of the marks: short names, each opens when tapped here or on the picture. */
export function Notes({ notes, on, set, path }: { notes: MarkNote[]; on: number | null; set: (i: number | null) => void; path: (i: number) => string }) {
  return (
    <ol className={styles.notes}>
      {notes.map((n, i) => (
        <li key={i} className={on === i ? styles.noteOn : ''}>
          <button type="button" aria-expanded={on === i} onClick={() => set(on === i ? null : i)}>
            <span className={styles.number}>{i + 1}</span>
            {n.label}
          </button>
          {on === i && (
            <p className="page-enter">
              <Src p={`${path(i)}.text`}>{n.text}</Src>
            </p>
          )}
        </li>
      ))}
    </ol>
  )
}

/** The same texts on a page without a picture: no numbers, all open. */
export function PlainNotes({ notes, path }: { notes: { label: string; text: string }[]; path: (i: number) => string }) {
  return notes.map((n, i) => (
    <p key={i} className={styles.text}>
      <b>{n.label}.</b> <Src p={`${path(i)}.text`}>{n.text}</Src>
    </p>
  ))
}

export function ArtistRow({ id, note }: { id: string; note?: ReactNode }) {
  const a = artistOf(id)
  if (!a) return null
  const face = paintingOf(a.face ?? '')
  return (
    <li>
      <Link to={`/art/artist/${id}`} className={styles.row}>
        <span className={styles.thumb}>{face && <Small p={face} />}</span>
        <span className={styles.rowText}>
          <b>{a.name}</b> <span className={styles.years}>{a.years}</span>
          <small>{note ?? a.ru}</small>
        </span>
        <span className={styles.chevron} aria-hidden>
          ›
        </span>
      </Link>
    </li>
  )
}

export function GroupLinks({ list }: { list: string[] }) {
  return (
    <div className={styles.chips}>
      {list.map((id) => {
        const g = groupOf(id)
        return (
          g && (
            <Link key={id} to={`/art/group/${id}`}>
              {g.name}
            </Link>
          )
        )
      })}
    </div>
  )
}

/** Saving a movement's large pictures on this device, or deleting them again. */
export function KeepOffline({ movement }: { movement: string }) {
  const [d, act] = useDownload(movement)
  if (!d || !d.total) return null
  const all = d.saved === d.total
  return (
    <div className={styles.keep}>
      <div>
        <b>
          {d.running
            ? 'Saving the large pictures…'
            : all && d.kept
              ? 'Saved on this device'
              : d.kept
                ? 'Partly saved on this device'
                : 'Large pictures without internet'}
        </b>
        <small role="status">
          {d.running
            ? `${d.saved} of ${d.total}, ${mb(d.missing)} to go${d.waiting ? ' · Wikimedia asks for a short pause' : ''}`
            : all && d.kept
              ? `${d.total} large pictures, ${mb(d.bytes)}`
              : d.kept
                ? `${d.saved} of ${d.total}; ${mb(d.missing)} missing`
                : `${d.total} pictures, ${mb(d.bytes)}, only on this device`}
          {!d.running &&
            d.problem &&
            ` · ${{ offline: 'No internet connection.', full: 'Not enough room on this device.', busy: 'Wikimedia is busy. Continue in about ten minutes.', failed: 'Some pictures could not be saved. Try again later.' }[d.problem]}`}
        </small>
        {d.running && <progress value={d.saved} max={d.total} />}
      </div>
      {d.running ? (
        <button type="button" onClick={act.stop}>
          Stop
        </button>
      ) : (
        <>
          {!(all && d.kept) && (
            <button type="button" onClick={act.keep}>
              {d.kept ? 'Continue' : 'Keep offline'}
            </button>
          )}
          {d.kept && (
            <button type="button" className={styles.quiet} onClick={act.remove}>
              Remove download
            </button>
          )}
        </>
      )}
    </div>
  )
}
