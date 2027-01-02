// The sources of the facts on a page, for every category.
//
// A page says which facts it shows with usePageSources('countries', 'KEN') and wraps each fact in
// <Src p="capitals.0.population">…</Src>. <SourcesButton/> switches the sources on and off (off at first,
// remembered on the device). Off: <Src> adds nothing at all to the page. On: the page's source file is loaded,
// every fact with a source gets a faint dotted underline, and a tap shows the source in a small panel.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useSetting } from '../app/settings'
import type { FactSource, SourceType } from './types'
import styles from './Sources.module.css'

interface Shown {
  title: string
  facts: FactSource[]
}
interface Value {
  on: boolean
  toggle: () => void
  /** The page on screen has facts with sources. */
  hasPage: boolean
  setPage: (key: string | null) => void
  byPath: Map<string, FactSource[]> | null
  show: (s: Shown) => void
  shown: Shown | null
}

const Context = createContext<Value | null>(null)
const useSources = () => useContext(Context)

const loaded = new Map<string, Promise<FactSource[]>>()
/** Two pages shown together ("solar-system/earth+mars"): the facts of both, their places written "earth:keys.1.value". */
function load(key: string): Promise<FactSource[]> {
  const [dir, ids] = [key.slice(0, key.lastIndexOf('/') + 1), key.slice(key.lastIndexOf('/') + 1).split('+')]
  if (ids.length === 1) return loadOne(key)
  return Promise.all(ids.map(async (id) => (await loadOne(dir + id)).map((f) => ({ ...f, paths: f.paths.map((p) => `${id}:${p}`) })))).then((x) => x.flat())
}

/** The source file of a page; an empty list when there is none (or no connection the first time). */
function loadOne(key: string) {
  let p = loaded.get(key)
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}sources/${key}.json`)
      .then((r) => (r.ok && r.headers.get('content-type')?.includes('json') ? (r.json() as Promise<FactSource[]>) : []))
      .catch(() => {
        loaded.delete(key)
        return []
      })
    loaded.set(key, p)
  }
  return p
}

export function SourcesProvider({ children }: { children: ReactNode }) {
  const [setting, setSetting] = useSetting<'on' | 'off'>('sources', 'off')
  const [page, setPage] = useState<string | null>(null)
  const [facts, setFacts] = useState<{ page: string; byPath: Map<string, FactSource[]> } | null>(null)
  const [shown, setShown] = useState<Shown | null>(null)
  const on = setting === 'on'

  useEffect(() => {
    setShown(null)
    if (!on || !page) return
    let live = true
    load(page).then((list) => {
      if (!live) return
      const byPath = new Map<string, FactSource[]>()
      for (const f of list) for (const p of f.paths) byPath.set(p, [...(byPath.get(p) ?? []), f])
      setFacts({ page, byPath })
    })
    return () => {
      live = false
    }
  }, [on, page])

  const toggle = useCallback(() => setSetting(on ? 'off' : 'on'), [on, setSetting])
  // The panel is a step in the history, so the phone's Back closes it and stays on the page.
  const show = useCallback((s: Shown) => {
    history.pushState(history.state, '')
    setShown(s)
  }, [])
  const done = useCallback(() => setShown(null), [])
  const byPath = on && facts && facts.page === page ? facts.byPath : null
  const value = useMemo(() => ({ on, toggle, hasPage: !!page, setPage, byPath, show, shown }), [on, toggle, page, byPath, show, shown])
  return (
    <Context.Provider value={value}>
      {children}
      {shown && <SourcePanel shown={shown} done={done} />}
    </Context.Provider>
  )
}

/** Tells the app whose facts the page shows, e.g. usePageSources('countries', 'KEN'), or of two pages: usePageSources('solar-system', 'earth+mars'). */
export function usePageSources(category: string, id: string | undefined) {
  const setPage = useSources()?.setPage
  useEffect(() => {
    if (!setPage || !id) return
    setPage(`${category}/${id}`)
    return () => setPage(null)
  }, [setPage, category, id])
}

/** The small link symbol that switches the sources on and off. Only on pages that have facts with sources. */
export function SourcesButton() {
  const s = useSources()
  if (!s?.hasPage) return null
  return (
    <>
      <button
        type="button"
        className={`${styles.button} ${s.on ? styles.buttonOn : ''}`}
        aria-pressed={s.on}
        aria-label={s.on ? 'Hide the sources of the facts' : 'Show the sources of the facts'}
        onClick={s.toggle}
      >
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M10 14a4.2 4.2 0 0 0 6 .3l3-3a4.2 4.2 0 0 0-6-6l-1.2 1.2" />
          <path d="M14 10a4.2 4.2 0 0 0-6-.3l-3 3a4.2 4.2 0 0 0 6 6l1.2-1.2" />
        </svg>
      </button>
      {s.on && s.byPath?.size === 0 && (
        <span role="status" className={styles.none}>
          No sources recorded here yet
        </span>
      )}
    </>
  )
}

/**
 * A fact, or a text with several facts. `p`: its place in the data file (or several, for a value made of
 * two numbers). `calc`: the app works this value out itself from the facts at `p`.
 */
export function Src({ p, calc, children }: { p: string | string[]; calc?: string; children: ReactNode }) {
  const s = useSources()
  if (!s?.byPath) return children
  const paths = Array.isArray(p) ? p : [p]
  const facts = paths.flatMap((x) => s.byPath!.get(x) ?? [])
  if (!facts.length) return children
  const text = typeof children === 'string' ? children : typeof children === 'number' ? String(children) : null

  // A text: each stretch is linked to the entries that support exactly those words.
  if (text && facts.some((f) => f.covers)) {
    const spots = facts.flatMap((f) => {
      const at = f.covers ? text.indexOf(f.covers) : 0
      return at < 0 ? [] : [{ f, from: at, to: f.covers ? at + f.covers.length : text.length }]
    })
    const cuts = [...new Set([0, text.length, ...spots.flatMap((x) => [x.from, x.to])])].sort((a, b) => a - b)
    return cuts.slice(1).map((to, i) => {
      const part = text.slice(cuts[i], to)
      const mine = spots.filter((x) => x.from <= cuts[i] && x.to >= to).map((x) => x.f)
      return mine.length && part.trim() ? (
        <Fact key={cuts[i]} facts={mine} title={mine[0].covers ?? part}>
          {part}
        </Fact>
      ) : (
        part
      )
    })
  }
  const all = calc ? [{ paths, calc, sources: facts.flatMap((f) => f.sources) }] : [...new Set(facts)]
  return (
    <Fact facts={all} title={text}>
      {children}
    </Fact>
  )
}

function Fact({ facts, title, children }: { facts: FactSource[]; title: string | null; children: ReactNode }) {
  const s = useSources()!
  const active = s.shown && s.shown.facts[0] === facts[0]
  const open = (e: React.SyntheticEvent) => {
    e.preventDefault()
    e.stopPropagation()
    s.show({ title: title ?? (e.currentTarget as HTMLElement).innerText, facts })
  }
  return (
    <span
      className={`${styles.fact} ${active ? styles.active : ''}`}
      role="button"
      tabIndex={0}
      onClick={open}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && open(e)}
    >
      {children}
    </span>
  )
}

const TYPES: Record<SourceType, string> = { official: 'Official', reference: 'Reference', press: 'Press' }
const day = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

function SourcePanel({ shown, done }: { shown: Shown; done: () => void }) {
  const close = useCallback(() => history.back(), [])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation() // the "read more" panel underneath stays open
      close()
    }
    window.addEventListener('keydown', key, true)
    window.addEventListener('popstate', done)
    return () => {
      window.removeEventListener('keydown', key, true)
      window.removeEventListener('popstate', done)
    }
  }, [close, done])
  // The same page can support a fact in two entries: shown once.
  const seen = new Set<string>()
  return createPortal(
    <div className={styles.layer}>
      <div className={styles.backdrop} onClick={close} />
      <div className={styles.panel} role="dialog" aria-label="Source" aria-modal="true">
        <button type="button" className={styles.close} onClick={close} aria-label="Close">
          ×
        </button>
        <p className={styles.claim}>{shown.title}</p>
        {shown.facts.map((f, i) => (
          <div key={i}>
            {f.calc && <p className={styles.note}>Calculated by this app, not a published figure: {f.calc}</p>}
            {f.rule && <p className={styles.note}>Said by the language’s rule: {f.rule}</p>}
            {f.disputed && <p className={styles.note}>Good sources disagree about this.</p>}
            {f.sources
              .filter((x) => !seen.has(x.url + x.quote) && seen.add(x.url + x.quote))
              .map((x) => (
                <div key={x.url + x.quote} className={styles.source}>
                  <p className={styles.name}>
                    {x.name} <span className={styles.type}>{TYPES[x.type]}</span>
                  </p>
                  {x.state && <p className={styles.note}>Controlled by the government of {x.state}: shows that government’s position.</p>}
                  <blockquote>{x.quote}</blockquote>
                  {f.says && <p className={styles.note}>In English: {f.says}</p>}
                  <p className={styles.foot}>
                    <span>Checked {day(x.checked)}</span>
                    <a href={x.url} target="_blank" rel="noreferrer">
                      Open the page ↗
                    </a>
                  </p>
                </div>
              ))}
          </div>
        ))}
      </div>
    </div>,
    document.body,
  )
}
