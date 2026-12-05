// Settings kept on the device (localStorage). Only small preferences live here.
import { useCallback, useState } from 'react'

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
