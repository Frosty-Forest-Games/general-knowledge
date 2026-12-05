// Simple label placement: try spots around each point, nearest first, and take the
// first one that doesn't overlap anything already placed. Far spots get a leader line.

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

export interface Placed {
  x: number // text anchor position
  y: number
  anchor: 'start' | 'middle' | 'end'
  leader: [number, number, number, number] | null
  box: Box
}

const overlaps = (a: Box, b: Box, gap = 3) =>
  a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap

/** Rough text width for the interface font. */
export const textWidth = (text: string, size: number) => text.length * size * 0.56

const DIRECTIONS: [number, number][] = [
  [1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 1], [-1, -1], [-1, 1],
]

export function placeLabels(
  points: { x: number; y: number; r: number; text: string }[],
  frame: { w: number; h: number },
  size: number,
  obstacles: Box[] = [],
): Placed[] {
  const taken: Box[] = [...obstacles]
  const markers: Box[] = points.map((p) => ({ x: p.x - p.r, y: p.y - p.r, w: p.r * 2, h: p.r * 2 }))
  return points.map((p, i) => {
    const w = textWidth(p.text, size)
    const h = size * 1.1
    let best: Placed | null = null
    outer: for (const dist of [p.r + 6, p.r + 24, p.r + 46, p.r + 72]) {
      for (const [dx, dy] of DIRECTIONS) {
        const ax = p.x + dx * dist
        const ay = p.y + dy * dist
        const anchor = dx > 0 ? 'start' : dx < 0 ? 'end' : 'middle'
        const bx = anchor === 'start' ? ax : anchor === 'end' ? ax - w : ax - w / 2
        const by = dy < 0 ? ay - h : dy > 0 ? ay : ay - h / 2
        const box = { x: bx, y: by, w, h }
        if (box.x < 2 || box.y < 2 || box.x + w > frame.w - 2 || box.y + h > frame.h - 2) continue
        if (taken.some((t) => overlaps(t, box))) continue
        // Keep well clear of other places' markers, so a name can't be read as theirs.
        if (markers.some((m, j) => overlaps(m, box, j === i ? 3 : 14))) continue
        const far = dist > p.r + 10
        best = {
          x: ax,
          y: by + h * 0.78,
          anchor,
          box,
          leader: far ? [p.x + dx * (p.r + 2), p.y + dy * (p.r + 2), ax - dx * 3, ay - dy * 3] : null,
        }
        break outer
      }
    }
    if (!best) {
      const box = { x: p.x + p.r + 6, y: p.y - h / 2, w, h }
      best = { x: box.x, y: p.y + h * 0.28, anchor: 'start', box, leader: null }
    }
    taken.push(best.box)
    return best
  })
}

/** Move numbered pins apart so they don't sit on top of each other. */
export function spreadPins(points: { x: number; y: number }[], r: number, frame: { w: number; h: number }) {
  const placed: { x: number; y: number }[] = []
  return points.map((p) => {
    const free = (x: number, y: number) =>
      x > r && y > r && x < frame.w - r && y < frame.h - r && placed.every((q) => Math.hypot(q.x - x, q.y - y) > r * 2 + 3)
    let spot = { x: p.x, y: p.y }
    if (!free(p.x, p.y)) {
      search: for (let ring = 1; ring < 8; ring++) {
        const dist = r * (1.2 + ring * 1.15)
        const steps = 8 + ring * 4
        for (let i = 0; i < steps; i++) {
          const a = -Math.PI / 2 + (i / steps) * Math.PI * 2
          const x = p.x + Math.cos(a) * dist
          const y = p.y + Math.sin(a) * dist
          if (free(x, y)) {
            spot = { x, y }
            break search
          }
        }
      }
    }
    placed.push(spot)
    return { ...spot, moved: spot.x !== p.x || spot.y !== p.y }
  })
}
