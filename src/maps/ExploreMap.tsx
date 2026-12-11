// The World Map tab: a blank map to learn where countries are. Pinch or scroll to zoom,
// drag to move, double-tap to zoom in, tap a country to see its name. Tiny countries get
// dots (with a 30px tap area) until they are big enough to tap. Detailed outlines are
// used once zoomed in. The view is kept while the user visits a country page.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { geoCentroid, geoPath } from 'd3-geo'
import { countryIndex } from '../categories/countries/data'
import type { IndexEntry } from '../categories/countries/schema'
import { getWorldProjection, loadAtlas, loadSmallShapes, mainPart, polygonsOf, worldPaths, WORLD_H, WORLD_W, type Atlas, type Bounds, type Shape } from './geo'
import { TERRITORIES, territoryByFeature, type Territory } from './territories'
import styles from './maps.module.css'

interface View {
  k: number // map units → screen pixels
  x: number
  y: number
}

export interface Picked {
  iso3?: string // undefined for land that isn't a country in our list (Greenland, Antarctica)
  name: string
  capital?: number // which of the country's capitals was tapped (most have one; South Africa has three)
  territory?: Territory // a territory with its own name (French Guiana, Greenland), not a country
}

// A tapped territory keeps its country picked (the whole group stays coloured), except a
// disputed one, which is picked alone.
export const territoryPick = (t: Territory): Picked => ({ iso3: t.kind === 'disputed' ? undefined : t.owner, name: t.en, territory: t })

const inBox = ([lon, lat]: [number, number], [[w, s], [e, n]]: Bounds) => lon >= w && lon <= e && lat >= s && lat <= n

interface Props {
  showNames: boolean
  showCapitals: boolean
  /** Zoom to these countries (a region); null zooms out to the world. `tick` repeats it. */
  focus: { isos: string[] | null; tick: number }
  picked: Picked | null
  onPick: (p: Picked | null) => void
  /** Where the picked country's label goes, in pixels inside the map. */
  onAnchor: (xy: [number, number] | null) => void
  /** Open on this country (from a country page) instead of the last World Map view. */
  start?: string
}

const DETAIL_FROM = 3 // switch to detailed outlines at 3× zoom
const TINY_PX = 7 // smaller than this on screen: show a dot instead
const MAX_ZOOM = 160

let savedView: View | null = null

export function ExploreMap({ showNames, showCapitals, focus, picked, onPick, onAnchor, start }: Props) {
  const boxRef = useRef<HTMLDivElement>(null)
  const gRef = useRef<SVGGElement>(null)
  const [size, setSize] = useState<[number, number] | null>(null)
  const [a110, setA110] = useState<Atlas | null>(null)
  const [a50, setA50] = useState<Atlas | null>(null)
  const [small, setSmall] = useState<Map<string, Shape> | null>(null)
  const view = useRef<View>({ k: 1, x: 0, y: 0 })
  const [shown, setShown] = useState<View>(view.current) // the view React last drew (dot sizes, names)

  useEffect(() => {
    loadAtlas('110m').then(setA110)
    loadAtlas('50m').then(setA50)
    loadSmallShapes().then(setSmall)
  }, [])

  // Map size follows the screen.
  useLayoutEffect(() => {
    const el = boxRef.current!
    const ro = new ResizeObserver(() => setSize([el.clientWidth, el.clientHeight]))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // The whole world fitted inside the screen.
  const fitAll = useCallback((): View => {
    const [cw, ch] = size ?? [WORLD_W, WORLD_H]
    const k = Math.min(cw / WORLD_W, ch / WORLD_H)
    return { k, x: (cw - WORLD_W * k) / 2, y: (ch - WORLD_H * k) / 2 }
  }, [size])

  // The starting view. On a tall phone screen the whole world would be a thin strip, so
  // it fills more of the height, centred on Europe and Africa; pinching out shows it all.
  const worldView = useCallback((): View => {
    const [cw, ch] = size ?? [WORLD_W, WORLD_H]
    const k = Math.max(fitAll().k, (ch / WORLD_H) * 0.6)
    const cx = Math.min(WORLD_W - cw / 2 / k, Math.max(cw / 2 / k, WORLD_W * 0.54))
    return { k, x: cw / 2 - cx * k, y: (ch - WORLD_H * k) / 2 }
  }, [size, fitAll])

  // ---- Geometry, built once ----
  const geo = useMemo(() => {
    if (!a110 || !small) return null
    const projection = getWorldProjection(a110)
    const path = geoPath(projection)
    const info = new Map<
      string,
      { entry: IndexEntry; anchor: [number, number]; box: [[number, number], [number, number]]; size: number; caps: [number, number][] }
    >()
    for (const entry of countryIndex) {
      const shape = small.get(entry.iso3) ?? a50?.byIso.get(entry.iso3) ?? a110.byIso.get(entry.iso3)
      const caps = entry.capitals.map((c) => projection([c.lon, c.lat]) ?? ([0, 0] as [number, number]))
      if (shape) {
        const main = mainPart(shape)
        const box = path.bounds(main)
        const wide = box[1][0] - box[0][0] > WORLD_W / 2 // wraps round the date line (Fiji, Kiribati)
        const anchor = wide ? (projection([entry.lon, entry.lat]) ?? caps[0]) : (path.centroid(main) as [number, number])
        const b: [[number, number], [number, number]] = wide ? [anchor, anchor] : box
        info.set(entry.iso3, { entry, anchor, box: b, size: Math.max(b[1][0] - b[0][0], b[1][1] - b[0][1]), caps })
      } else {
        const p = projection([entry.lon, entry.lat]) ?? [0, 0]
        info.set(entry.iso3, { entry, anchor: p, box: [p, p], size: 0, caps })
      }
    }
    const smallPaths = new Map([...small].map(([iso, s]) => [iso, path(s) ?? '']))
    return { projection, path, info, smallPaths }
  }, [a110, a50, small])

  // Territories with their own name: their shape (cut out of the owner's outline where it is
  // part of it, as French Guiana is of France), where their label goes, and their size.
  const terr = useMemo(() => {
    if (!geo || !a50) return []
    const out: { t: Territory; shape: Shape; anchor: [number, number]; size: number }[] = []
    for (const t of TERRITORIES) {
      let shape = t.feature ? a50.all.find((s) => s.properties?.name === t.feature) : undefined
      const owner = t.box && t.owner ? a50.byIso.get(t.owner) : undefined
      if (owner) {
        const polys = polygonsOf(owner).filter((p) => inBox(geoCentroid(p), t.box!))
        if (polys.length)
          shape = { type: 'Feature', properties: { name: t.en }, geometry: { type: 'MultiPolygon', coordinates: polys.map((p) => p.coordinates) } }
      }
      // Too small for the outlines (Gibraltar): a speck at its position, so it gets a dot.
      if (!shape && t.at) {
        const [lon, lat] = t.at
        const d = 0.02
        shape = {
          type: 'Feature',
          properties: { name: t.en },
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [lon - d, lat - d],
                [lon - d, lat + d],
                [lon + d, lat + d],
                [lon + d, lat - d],
                [lon - d, lat - d],
              ],
            ],
          },
        }
      }
      if (!shape) continue
      const main = mainPart(shape)
      const [[x0, y0], [x1, y1]] = geo.path.bounds(main)
      if (x1 - x0 > WORLD_W / 2) continue // wraps round the date line
      out.push({ t, shape, anchor: geo.path.centroid(main) as [number, number], size: Math.max(x1 - x0, y1 - y0) })
    }
    return out.sort((a, b) => b.size - a.size)
  }, [geo, a50])

  // ---- Drawing the current transform without React ----
  const placeAnchor = useCallback(() => {
    if (picked?.territory) {
      const a = terr.find((x) => x.t === picked.territory)?.anchor
      const v = view.current
      return onAnchor(a ? [a[0] * v.k + v.x, a[1] * v.k + v.y] : null)
    }
    if (!picked?.iso3 || !geo) return onAnchor(null)
    const i = geo.info.get(picked.iso3)
    if (!i) return onAnchor(null)
    const [ax, ay] = picked.capital !== undefined ? (i.caps[picked.capital] ?? i.anchor) : i.anchor
    const v = view.current
    onAnchor([ax * v.k + v.x, ay * v.k + v.y])
  }, [picked, geo, terr, onAnchor])

  const apply = useCallback(() => {
    const v = view.current
    gRef.current?.setAttribute('transform', `translate(${v.x} ${v.y}) scale(${v.k})`)
    placeAnchor()
  }, [placeAnchor])

  const clamp = (v: View): View => {
    const [cw, ch] = size ?? [WORLD_W, WORLD_H]
    const min = fitAll().k * 0.9
    const k = Math.min(min * MAX_ZOOM, Math.max(min, v.k))
    // Keep some of the world in the middle of the screen.
    const x = Math.min(cw / 2, Math.max(cw / 2 - WORLD_W * k, v.x))
    const y = Math.min(ch / 2, Math.max(ch / 2 - WORLD_H * k, v.y))
    return { k, x, y }
  }

  const settle = () => setShown({ ...view.current })

  const anim = useRef(0)
  const animateTo = (target: View, ms = 480) => {
    cancelAnimationFrame(anim.current)
    const from = { ...view.current }
    const to = clamp(target)
    const t0 = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / ms)
      const e = 1 - Math.pow(1 - t, 3)
      // Zoom changes evenly on a log scale, and the point under the centre moves smoothly.
      const k = Math.exp(Math.log(from.k) + (Math.log(to.k) - Math.log(from.k)) * e)
      const [cw, ch] = size ?? [WORLD_W, WORLD_H]
      const fc = [(cw / 2 - from.x) / from.k, (ch / 2 - from.y) / from.k]
      const tc = [(cw / 2 - to.x) / to.k, (ch / 2 - to.y) / to.k]
      const c = [fc[0] + (tc[0] - fc[0]) * e, fc[1] + (tc[1] - fc[1]) * e]
      view.current = { k, x: cw / 2 - c[0] * k, y: ch / 2 - c[1] * k }
      apply()
      if (t < 1) anim.current = requestAnimationFrame(step)
      else settle()
    }
    anim.current = requestAnimationFrame(step)
  }

  // First size: restore the last view, or show the whole world.
  const started = useRef(false)
  useEffect(() => {
    if (!size || start) return
    view.current = clamp(started.current || !savedView ? worldView() : savedView)
    started.current = true
    apply()
    settle()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size])

  useEffect(() => {
    apply()
  }, [apply, shown])

  // Opened on a country: it fills about a fifth of the screen, and a small country is shown
  // with a few thousand kilometres around it, so it is clear where it is. Pinch for more.
  useEffect(() => {
    if (!start || !size || !geo || started.current) return
    // Opened on one of its territories (from the Territories section): centre on that.
    const want = picked?.territory
    if (want && !a50) return // territory outlines come with the detailed map
    const t = want && terr.find((x) => x.t === want)
    const box = t ? geo.path.bounds(t.shape) : geo.info.get(start)?.box
    const [cw, ch] = size
    let v = worldView()
    if (box) {
      const [[x0, y0], [x1, y1]] = box
      const k = Math.max(v.k, Math.min((cw * 0.22) / Math.max(x1 - x0, 0.01), (ch * 0.22) / Math.max(y1 - y0, 0.01), cw / 90))
      v = { k, x: cw / 2 - ((x0 + x1) / 2) * k, y: ch / 2 - ((y0 + y1) / 2) * k }
    }
    view.current = clamp(v)
    started.current = true
    apply()
    settle()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, size, geo, terr])

  // The World Map tab keeps its own view; a map opened from a country page doesn't change it.
  useEffect(() => () => void (started.current && !start && (savedView = { ...view.current })), [start])

  // Region focus.
  const firstFocus = useRef(true)
  useEffect(() => {
    if (firstFocus.current) return void (firstFocus.current = false)
    if (!geo || !size) return
    if (!focus.isos) return animateTo(worldView())
    const boxes = focus.isos.map((iso) => geo.info.get(iso)?.box).filter((b) => !!b)
    if (!boxes.length) return
    const x0 = Math.min(...boxes.map((b) => b![0][0]))
    const y0 = Math.min(...boxes.map((b) => b![0][1]))
    const x1 = Math.max(...boxes.map((b) => b![1][0]))
    const y1 = Math.max(...boxes.map((b) => b![1][1]))
    const [cw, ch] = size
    const k = Math.min((cw * 0.86) / Math.max(x1 - x0, 1), (ch * 0.8) / Math.max(y1 - y0, 1))
    animateTo({ k, x: cw / 2 - ((x0 + x1) / 2) * k, y: ch / 2 - ((y0 + y1) / 2) * k })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus.tick])

  // ---- Gestures ----
  const g = useRef({
    pointers: new Map<number, { x: number; y: number }>(),
    mode: 'none' as 'none' | 'pan' | 'pinch',
    p0: { x: 0, y: 0 },
    v0: view.current,
    d0: 1,
    moved: false,
    lastTap: 0,
  }).current

  const local = (e: { clientX: number; clientY: number }) => {
    const r = boxRef.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const down = (e: React.PointerEvent) => {
    cancelAnimationFrame(anim.current)
    boxRef.current!.setPointerCapture(e.pointerId)
    g.pointers.set(e.pointerId, local(e))
    const pts = [...g.pointers.values()]
    g.v0 = { ...view.current }
    if (pts.length === 2) {
      g.mode = 'pinch'
      g.d0 = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1
      g.p0 = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 }
      g.moved = true
    } else if (pts.length === 1) {
      g.mode = 'pan'
      g.p0 = pts[0]
      g.moved = false
    }
  }

  const move = (e: React.PointerEvent) => {
    if (!g.pointers.has(e.pointerId)) return
    g.pointers.set(e.pointerId, local(e))
    const pts = [...g.pointers.values()]
    if (g.mode === 'pinch' && pts.length === 2) {
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 }
      const k = (g.v0.k * d) / g.d0
      const mx = (g.p0.x - g.v0.x) / g.v0.k
      const my = (g.p0.y - g.v0.y) / g.v0.k
      view.current = clamp({ k, x: mid.x - mx * k, y: mid.y - my * k })
      apply()
    } else if (g.mode === 'pan' && pts.length === 1) {
      const dx = pts[0].x - g.p0.x
      const dy = pts[0].y - g.p0.y
      if (Math.hypot(dx, dy) > 6) g.moved = true
      if (g.moved) {
        view.current = clamp({ ...g.v0, x: g.v0.x + dx, y: g.v0.y + dy })
        apply()
      }
    }
  }

  const up = (e: React.PointerEvent) => {
    if (!g.pointers.has(e.pointerId)) return
    const p = g.pointers.get(e.pointerId)!
    g.pointers.delete(e.pointerId)
    if (g.mode === 'pinch' && g.pointers.size === 1) {
      g.mode = 'pan'
      g.p0 = [...g.pointers.values()][0]
      g.v0 = { ...view.current }
      return
    }
    if (g.pointers.size) return
    const wasTap = !g.moved
    g.mode = 'none'
    if (!wasTap) return settle()

    const now = performance.now()
    if (now - g.lastTap < 320) {
      // Double tap: zoom in around that point.
      g.lastTap = 0
      const v = view.current
      const k = v.k * 2.5
      animateTo({ k, x: p.x - ((p.x - v.x) / v.k) * k, y: p.y - ((p.y - v.y) / v.k) * k })
      return
    }
    g.lastTap = now
    onPick(hit(e.clientX, e.clientY))
  }

  const hit = (cx: number, cy: number): Picked | null => {
    const el = document.elementFromPoint(cx, cy) as SVGElement | null
    const named = el?.getAttribute('data-terr') // a territory's name or dot
    if (named && TERRITORIES[+named]) return territoryPick(TERRITORIES[+named])
    const cap = el?.getAttribute('data-cap')
    if (cap) return { iso3: cap, name: geo!.info.get(cap)!.entry.en, capital: Number(el!.getAttribute('data-cap-index')) }
    const iso = el?.getAttribute('data-iso')
    if (iso && geo?.info.has(iso)) {
      // A territory that is part of the country's outline (French Guiana in France)?
      const r = boxRef.current!.getBoundingClientRect()
      const v = view.current
      const ll = geo.projection.invert?.([(cx - r.left - v.x) / v.k, (cy - r.top - v.y) / v.k])
      const t = ll && TERRITORIES.find((t) => t.owner === iso && t.box && inBox(ll, t.box))
      if (t) return territoryPick(t)
      return { iso3: iso, name: geo.info.get(iso)!.entry.en }
    }
    const other = el?.getAttribute('data-name')
    const t = other ? territoryByFeature.get(other) : undefined
    if (t) return territoryPick(t)
    if (other) return { name: other }
    return null
  }

  const wheel = (e: React.WheelEvent) => {
    cancelAnimationFrame(anim.current)
    const p = local(e)
    const v = view.current
    const k = v.k * Math.exp(-e.deltaY * 0.002)
    view.current = clamp({ k, x: p.x - ((p.x - v.x) / v.k) * k, y: p.y - ((p.y - v.y) / v.k) * k })
    apply()
    window.clearTimeout(wheelTimer.current)
    wheelTimer.current = window.setTimeout(settle, 150)
  }
  const wheelTimer = useRef(0)

  // ---- What to draw at the current zoom ----
  const zoom = shown.k / fitAll().k
  const home = worldView()
  const away = Math.abs(shown.k / home.k - 1) > 0.08 || Math.hypot(shown.x - home.x, shown.y - home.y) > 30
  const atlas = zoom >= DETAIL_FROM && a50 ? a50 : a110
  const res = atlas === a50 ? '50m' : '110m'
  const paths = useMemo(() => (atlas && geo ? worldPaths(res, atlas, geo.projection) : null), [atlas, res, geo])

  const tiny = useMemo(() => (geo ? [...geo.info.values()].filter((i) => i.size * shown.k < TINY_PX) : []), [geo, shown.k])

  // Names: countries first (largest first), then territories, wherever there is room.
  // The picked country's territories come first (even with names off),
  // so French Guiana isn't taken for France; zoomed out, ones that would overlap wait for room.
  const names = useMemo(() => {
    if (!geo || !size) return []
    const [cw, ch] = size
    const placed: [number, number, number, number][] = []
    const out: { key: string; text: string; x: number; y: number; terr?: boolean }[] = []
    const place = (key: string, text: string, [ax, ay]: [number, number], terr: boolean) => {
      const sx = ax * shown.k + shown.x
      const sy = ay * shown.k + shown.y
      if (sx < -50 || sy < -20 || sx > cw + 50 || sy > ch + 20) return
      const w = text.length * 6.2 + 6
      const box: [number, number, number, number] = [sx - w / 2, sy - 8, sx + w / 2, sy + 8]
      if (placed.some((b) => b[0] < box[2] && box[0] < b[2] && b[1] < box[3] && box[1] < b[3])) return
      placed.push(box)
      out.push({ key, text, x: ax, y: ay, terr })
    }
    // A territory too small to see gets a dot, with its name just below it.
    const below = (x: (typeof terr)[number]): [number, number] => (x.size * shown.k < TINY_PX ? [x.anchor[0], x.anchor[1] + 11 / shown.k] : x.anchor)
    for (const x of terr) if (picked?.iso3 && x.t.owner === picked.iso3) place(x.t.en, x.t.en, below(x), true)
    if (showNames) {
      for (const i of [...geo.info.values()].sort((a, b) => b.size - a.size)) place(i.entry.iso3, i.entry.en, i.anchor, false)
      for (const x of terr) if (x.size * shown.k >= 3 && !out.some((o) => o.key === x.t.en)) place(x.t.en, x.t.en, below(x), true)
    }
    return out
  }, [showNames, geo, size, shown, terr, picked])

  const k = shown.k
  // What is coloured: the picked country with all its lands, as one group. Its own regions
  // (French Guiana) in full colour, lands that run their own affairs (New Caledonia,
  // Greenland) in a lighter shade. A disputed place is coloured alone.
  const highlight = useMemo(() => {
    const out: { d: string; soft: boolean; iso?: string; name?: string }[] = []
    if (!geo) return out
    const iso = picked?.iso3
    if (iso) {
      const own = small?.get(iso) ?? a50?.byIso.get(iso) ?? a110?.byIso.get(iso)
      if (own) out.push({ d: geo.path(own) ?? '', soft: false, iso })
      for (const x of terr)
        if (x.t.owner === iso && x.t.kind !== 'disputed' && (x.t.feature || x.t.kind !== 'part'))
          out.push({ d: geo.path(x.shape) ?? '', soft: x.t.kind !== 'part', iso: x.t.box ? iso : undefined, name: x.t.feature })
    } else if (picked?.territory) {
      const x = terr.find((x) => x.t === picked.territory)
      if (x) out.push({ d: geo.path(x.shape) ?? '', soft: false, name: x.t.feature })
    }
    return out
  }, [geo, picked, terr, small, a50, a110])

  return (
    <div
      ref={boxRef}
      className={styles.explore}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onWheel={wheel}
      role="application"
      aria-label="World map. Tap a country to see its name."
    >
      {size && (
        <svg width={size[0]} height={size[1]} viewBox={`0 0 ${size[0]} ${size[1]}`}>
          <g ref={gRef}>
            {atlas &&
              paths &&
              atlas.all.map((s, i) => {
                const iso = atlas.isoOf.get(s)
                const known = iso && geo?.info.has(iso)
                return (
                  <path
                    key={i}
                    d={paths.get(s)}
                    className={styles.exLand}
                    data-iso={known ? iso : undefined}
                    data-name={known ? undefined : s.properties?.name}
                  />
                )
              })}
            {/* Small countries missing from the coarse outlines. */}
            {geo && [...geo.smallPaths].map(([iso, d]) => (atlas?.byIso.has(iso) ? null : <path key={iso} d={d} className={styles.exLand} data-iso={iso} />))}
            {highlight.map((h, i) => (
              // data-iso / data-name: a tap on a coloured land picks it as it would uncoloured.
              <path key={`h${i}`} d={h.d} className={h.soft ? styles.exPickedSoft : styles.exPicked} data-iso={h.iso} data-name={h.name} />
            ))}

            {/* Capitals first, so a tiny country's dot (drawn on top) wins the tap. */}
            {showCapitals &&
              geo &&
              [...geo.info.values()]
                .filter((i) => i.size * k >= TINY_PX)
                .flatMap((i) =>
                  i.caps.map((c, n) => (
                    <g key={`c${i.entry.iso3}${n}`}>
                      <circle cx={c[0]} cy={c[1]} r={2.6 / k} className={styles.exCapital} />
                      <circle cx={c[0]} cy={c[1]} r={9 / k} className={styles.exHit} data-cap={i.entry.iso3} data-cap-index={n} />
                    </g>
                  )),
                )}

            {tiny.map((i) => (
              <g key={i.entry.iso3}>
                <circle cx={i.anchor[0]} cy={i.anchor[1]} r={3.2 / k} className={picked?.iso3 === i.entry.iso3 ? styles.exDotOn : styles.exDot} />
                <circle cx={i.anchor[0]} cy={i.anchor[1]} r={15 / k} className={styles.exHit} data-iso={i.entry.iso3} />
              </g>
            ))}

            {/* The picked country's territories too small to see: a dot in its colour. */}
            {picked?.iso3 &&
              terr
                .filter((x) => x.t.owner === picked.iso3 && x.t.kind !== 'disputed' && x.size * k < TINY_PX)
                .map((x) => (
                  <g key={`t${x.t.en}`}>
                    <circle cx={x.anchor[0]} cy={x.anchor[1]} r={3.2 / k} className={x.t.kind === 'part' ? styles.exDotOn : styles.exDotSoft} />
                    <circle cx={x.anchor[0]} cy={x.anchor[1]} r={15 / k} className={styles.exHit} data-terr={TERRITORIES.indexOf(x.t)} />
                  </g>
                ))}

            {names.map((n) => (
              <text
                key={n.key}
                // A territory's name can be tapped, as small islands are hard to hit.
                data-terr={n.terr ? TERRITORIES.findIndex((t) => t.en === n.key) : undefined}
                style={n.terr ? { pointerEvents: 'auto', cursor: 'pointer' } : undefined}
                x={n.x}
                y={n.y}
                fontSize={(n.terr ? 10 : 11) / k}
                strokeWidth={3 / k}
                className={`${styles.exName} ${n.terr ? styles.exTerr : ''}`}
              >
                {n.text}
              </text>
            ))}
          </g>
        </svg>
      )}
      {away && (
        <button
          type="button"
          className={styles.exReset}
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
          onClick={() => animateTo(worldView())}
        >
          🌍 Whole world
        </button>
      )}
    </div>
  )
}
