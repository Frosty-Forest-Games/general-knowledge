// Settings kept on the device (localStorage). Only small preferences live here.
import { useCallback, useEffect, useState } from 'react'

const PREFIX = 'gk.'

export function useSetting<T extends string>(key: string, fallback: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      return (localStorage.getItem(PREFIX + key) as T | null) ?? fallback
    } catch {
      return fallback
    }
  })
  const update = useCallback(
    (v: T) => {
      setValue(v)
      try {
        localStorage.setItem(PREFIX + key, v)
      } catch {
        // storage may be unavailable (private mode); the setting just won't persist
      }
    },
    [key],
  )
  return [value, update]
}

// A list of strings kept on the device (favourites, collapsed regions). Every component
// using the same key sees changes at once.
const listeners = new Map<string, Set<() => void>>()

export function readList(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(PREFIX + key) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

export function writeList(key: string, list: string[]) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(list))
  } catch {
    // storage unavailable: the change lasts only until the app is closed
  }
  listeners.get(key)?.forEach((f) => f())
}

export function useStoredList(key: string): [string[], (item: string) => void] {
  const [list, setList] = useState(() => readList(key))
  useEffect(() => {
    const f = () => setList(readList(key))
    if (!listeners.has(key)) listeners.set(key, new Set())
    listeners.get(key)!.add(f)
    return () => void listeners.get(key)!.delete(f)
  }, [key])
  const toggle = useCallback(
    (item: string) => {
      const now = readList(key)
      writeList(key, now.includes(item) ? now.filter((x) => x !== item) : [...now, item])
    },
    [key],
  )
  return [list, toggle]
}
