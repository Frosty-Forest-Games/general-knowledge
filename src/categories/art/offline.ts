// The Art section's pictures on this device.
//
// Small versions (about 50 KB each, hosted with the app): all saved quietly the first time the section is opened, so
// lists and walls work without internet. The service worker serves them (vite.config.ts, same cache name).
// Large versions (on Wikimedia's servers): only saved when the reader presses Keep offline on a movement, and deleted
// by Remove download. The page reads them from the store itself; the service worker leaves them alone.
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { readList, writeList } from '../../app/settings'
import { art, paintingsIn, smallUrl } from './data'

const SMALL = 'art-small'
const LARGE = 'art-large'
const KEPT = 'artKept' // the movements that were asked for, on this device

const canStore = () => 'caches' in window

/** Runs `work` for every item, a few at a time. */
async function each<T>(items: T[], atOnce: number, work: (item: T) => Promise<void>) {
  const queue = [...items]
  await Promise.all(
    Array.from({ length: atOnce }, async () => {
      for (let x = queue.shift(); x !== undefined; x = queue.shift()) await work(x)
    }),
  )
}

let smallDone = false
/** Saves the small versions this device doesn't have yet, and forgets those that are no longer used. */
export async function saveSmall() {
  if (smallDone || !canStore() || !navigator.onLine) return
  smallDone = true
  try {
    const cache = await caches.open(SMALL)
    const wanted = new Set(art.paintings.map((p) => new URL(smallUrl(p), location.href).href))
    const have = new Set<string>()
    for (const r of await cache.keys())
      if (wanted.has(r.url)) have.add(r.url)
      else await cache.delete(r)
    await each(
      [...wanted].filter((u) => !have.has(u)),
      3,
      async (u) => {
        const res = await fetch(u)
        if (res.ok && res.headers.get('content-type')?.startsWith('image/')) await cache.put(u, res)
      },
    )
  } catch {
    smallDone = false // no connection or no room: tried again the next time the section is opened
  }
}

/** The saved large version as an address for <img> (to be released with URL.revokeObjectURL), or null. */
export async function savedLarge(url: string): Promise<string | null> {
  if (!canStore()) return null
  try {
    const hit = await (await caches.open(LARGE)).match(url)
    return hit ? URL.createObjectURL(await hit.blob()) : null
  } catch {
    return null
  }
}

export interface Download {
  total: number
  /** Bytes of the whole movement, and of what is still missing. */
  bytes: number
  missing: number
  saved: number
  /** Whether Keep offline was pressed (a stopped download can be continued). */
  kept: boolean
  running: boolean
  /** The server asked for a pause; the download goes on by itself. */
  waiting: boolean
  problem: 'offline' | 'full' | 'busy' | 'failed' | null
}

/** The state of a movement's download, with the two buttons' actions. */
export function useDownload(movement: string): [Download | null, { keep: () => void; stop: () => void; remove: () => void }] {
  const [state, setState] = useState<Download | null>(null)
  const run = runs.get(movement)
  useSyncExternalStore(subscribe, () => version)

  const look = useCallback(async () => {
    if (!canStore()) return
    const list = paintingsIn(movement)
    const saved = new Set((await (await caches.open(LARGE)).keys()).map((r) => r.url))
    const missing = list.filter((p) => !saved.has(p.large.url))
    setState({
      total: list.length,
      bytes: list.reduce((s, p) => s + p.large.bytes, 0),
      missing: missing.reduce((s, p) => s + p.large.bytes, 0),
      saved: list.length - missing.length,
      kept: readList(KEPT).includes(movement),
      running: runs.get(movement)?.running ?? false,
      waiting: runs.get(movement)?.waiting ?? false,
      problem: runs.get(movement)?.problem ?? null,
    })
  }, [movement])
  useEffect(() => void look(), [look, run?.count, run?.running, run?.waiting, version])

  return [state, { keep: () => void keep(movement), stop: () => runs.get(movement)?.stop.abort(), remove: () => void remove(movement) }]
}

// Downloads go on while the reader looks at other pages.
interface Run {
  count: number
  running: boolean
  waiting: boolean
  problem: Download['problem']
  stop: AbortController
}
const runs = new Map<string, Run>()
let version = 0
const listeners = new Set<() => void>()
const changed = () => {
  version++
  listeners.forEach((f) => f())
}
const subscribe = (f: () => void) => {
  listeners.add(f)
  return () => void listeners.delete(f)
}

async function keep(movement: string) {
  if (runs.get(movement)?.running) return
  const run: Run = { count: 0, running: true, waiting: false, problem: null, stop: new AbortController() }
  runs.set(movement, run)
  if (!readList(KEPT).includes(movement)) writeList(KEPT, [...readList(KEPT), movement])
  changed()
  // Asks the browser not to clear the pictures when the device runs low on space.
  navigator.storage?.persist?.().catch(() => {})
  try {
    const cache = await caches.open(LARGE)
    const saved = new Set((await cache.keys()).map((r) => r.url))
    const stopped = () => run.stop.signal.aborted || (run.problem !== null && run.problem !== 'failed')
    await each(
      paintingsIn(movement).filter((p) => !saved.has(p.large.url)),
      2,
      async (p) => {
        if (stopped()) return
        try {
          const res = await download(p.large.url, run)
          await cache.put(p.large.url, res)
          run.count++
          changed()
        } catch (e) {
          if (stopped()) return
          // One picture that fails doesn't stop the others; "Continue" fetches it later.
          run.problem = (e as Error).name === 'QuotaExceededError' ? 'full' : (e as Error).message === 'busy' ? 'busy' : navigator.onLine ? 'failed' : 'offline'
        }
      },
    )
  } catch {
    run.problem = 'failed'
  }
  run.running = false
  changed()
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
/** Wikimedia limits how fast its pictures may be fetched: a moment between two requests, and when it says "too many", everybody waits. */
const GAP = 350
const PAUSES = [15, 30, 60, 60, 60].map((s) => s * 1000)
let next = 0
let pause: Promise<unknown> | null = null

async function download(url: string, run: Run) {
  const { signal } = run.stop
  for (let busy = 0, lost = 0; ;) {
    while (pause) await pause
    const now = Date.now()
    next = Math.max(next + GAP, now)
    await wait(next - now)
    signal.throwIfAborted()
    const res = await fetch(url, { mode: 'cors', credentials: 'omit', signal }).catch((e: Error) => {
      if (signal.aborted || !navigator.onLine || lost++ >= 2) throw e
      return null
    })
    if (res?.ok) return res
    if (res && res.status !== 429 && res.status < 500) throw new Error(`HTTP ${res.status}`)
    if (res && busy >= PAUSES.length) throw new Error('busy')
    if (!pause) {
      run.waiting = !!res
      changed()
      pause = Promise.race([wait(res ? PAUSES[busy] : 3000), new Promise((r) => signal.addEventListener('abort', r, { once: true }))]).then(() => {
        pause = null
        run.waiting = false
        changed()
      })
    }
    if (res) busy++
    await pause
  }
}

async function remove(movement: string) {
  runs.get(movement)?.stop.abort()
  const others = readList(KEPT).filter((m) => m !== movement)
  writeList(KEPT, others)
  // A painting can belong to another movement that stays on the device.
  const stay = new Set(others.flatMap((m) => paintingsIn(m).map((p) => p.large.url)))
  const cache = await caches.open(LARGE)
  // Everything no kept movement needs goes, so that nothing is left behind when a picture's address changes.
  for (const r of await cache.keys()) if (!stay.has(r.url)) await cache.delete(r)
  runs.delete(movement)
  changed()
}
