// What the Timeline remembers: the year, the four switches and the pins (on the device), and who is on the lifelines.
import { useCallback, useSyncExternalStore } from 'react'
import { useSetting, useStoredList } from '../../app/settings'
import { ageIn, clampYear, FIRST, isAlive, people, personOf, regions } from './data'
import type { IndexPerson, Kind } from './schema'

// ---------- The year: the same one in the slider view and the year view ----------
const KEY = 'gk.timelineYear'
const stored = () => {
  try {
    return Number(localStorage.getItem(KEY)) || FIRST
  } catch {
    return FIRST
  }
}
let current = clampYear(stored())
const listeners = new Set<() => void>()
export function setYear(y: number) {
  const next = clampYear(y)
  if (next === current) return
  current = next
  try {
    localStorage.setItem(KEY, String(next))
  } catch {
    // storage unavailable: the year is remembered until the app is closed
  }
  listeners.forEach((f) => f())
}
export const currentYear = () => current
export const useYear = () =>
  useSyncExternalStore((f) => {
    listeners.add(f)
    return () => void listeners.delete(f)
  }, currentYear)

// ---------- The four switches ----------
export type Switch = Kind | 'people'
const ALL: Switch[] = ['event', 'discovery', 'creation', 'people']
export function useSwitches() {
  const [value, set] = useSetting('timelineShow', ALL.join(','))
  const on = new Set(value.split(',') as Switch[])
  const toggle = (s: Switch) => set(ALL.filter((x) => (x === s ? !on.has(x) : on.has(x))).join(','))
  return { on, toggle }
}

// ---------- Pins ----------
export const MAX_PINS = 5
/** `toggle` gives false when there is no room for one more. */
export function usePins() {
  const [list, change] = useStoredList('timelinePins')
  const pins = list.filter(personOf)
  const toggle = useCallback(
    (id: string) => {
      if (!pins.includes(id) && pins.length >= MAX_PINS) return false
      change(id)
      return true
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [list, change],
  )
  return { pins, toggle }
}

// ---------- Lifelines ----------
const SHOWN = 10
let slots: string[] = []
let slotsFor: number | null = null

/** Well known at that time: famous far away, grown up, not yet very old. Lower is better. */
const rank = (p: IndexPerson, year: number) => p.fame * 10 + (ageIn(p, year) < 30 ? 6 : 0) + (ageIn(p, year) > 78 ? 4 : 0)

/**
 * About ten people alive in the year, from as many regions as possible. The list doesn't reshuffle: a person stays, in
 * the same place, until they die or the user has gone back to their childhood; only then somebody else takes the place.
 */
export function lifelines(year: number): IndexPerson[] {
  if (slotsFor !== year) {
    const next: (string | null)[] = slots.map((id) => {
      const p = personOf(id)
      return p && isAlive(p, year) && ageIn(p, year) >= 12 ? id : null
    })
    while (next.length < SHOWN) next.push(null)
    for (let n = 0; n < next.length; n++) {
      if (next[n]) continue
      const count = (r: string) => next.filter((id) => id && personOf(id)!.region === r).length
      const free = people.filter((p) => isAlive(p, year) && ageIn(p, year) >= 20 && !next.includes(p.id))
      const best = free.sort((a, b) => count(a.region) - count(b.region) || rank(a, year) - rank(b, year) || regions.indexOf(a.region) - regions.indexOf(b.region) || a.id.localeCompare(b.id))[0]
      if (best) next[n] = best.id
    }
    slots = next.filter((id) => id !== null)
    slotsFor = year
  }
  return slots.map((id) => personOf(id)!)
}
