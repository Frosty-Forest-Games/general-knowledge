// A small speaker button that says a word aloud. It uses a real recording when one
// exists, otherwise the browser's built-in voice for that language. When the device has
// no voice for the language (Georgian, on most phones), the button is not shown: the
// written phonetics next to it are the fallback.
import { useEffect, useState } from 'react'
import styles from './Speak.module.css'

let voices: SpeechSynthesisVoice[] = []
const listeners = new Set<() => void>()
const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null

if (synth) {
  const update = () => {
    voices = synth.getVoices()
    listeners.forEach((f) => f())
  }
  update()
  synth.addEventListener?.('voiceschanged', update)
}

// Devices name some languages differently (Norwegian is "nb", "nn" or "no"), and a few
// close languages can stand in for each other (Bosnian and Croatian).
const SAME: Record<string, string[]> = {
  nb: ['nb', 'no', 'nn'],
  nn: ['nn', 'nb', 'no'],
  he: ['he', 'iw'],
  id: ['id', 'in'],
  fil: ['fil', 'tl'],
  bs: ['bs', 'hr', 'sr'],
  hr: ['hr', 'bs'],
}

const base = (lang: string) => lang.toLowerCase().replace('_', '-').split('-')[0]

function voiceFor(lang: string) {
  const wants = SAME[base(lang)] ?? [base(lang)]
  const matching = wants.flatMap((w) => voices.filter((v) => base(v.lang) === w))
  // Prefer the better-sounding voices when there is a choice.
  return matching.find((v) => /enhanced|premium|natural|google/i.test(v.name)) ?? matching.find((v) => v.localService) ?? matching[0]
}

function useVoice(lang: string) {
  const [voice, setVoice] = useState(() => voiceFor(lang))
  useEffect(() => {
    const f = () => setVoice(voiceFor(lang))
    f()
    listeners.add(f)
    return () => void listeners.delete(f)
  }, [lang])
  return voice
}

let playing: HTMLAudioElement | null = null

interface Props {
  text: string
  lang: string
  /** A recording of the word, if we have one. */
  audio?: string | null
  label?: string
  size?: 'small' | 'large'
}

export function Speak({ text, lang, audio, label, size = 'small' }: Props) {
  const voice = useVoice(lang)
  const [speaking, setSpeaking] = useState(false)
  if (!audio && !voice) return null

  const say = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    playing?.pause()
    synth?.cancel()
    if (audio) {
      // Played straight from the tap (iPhones refuse sound started later). A separate whole-file
      // fetch puts it in the offline cache, which then also answers the player's range requests.
      playing = new Audio(audio)
      setSpeaking(true)
      playing.onended = playing.onerror = () => setSpeaking(false)
      playing.play().catch(() => setSpeaking(false))
      fetch(audio).catch(() => {})
      return
    }
    const u = new SpeechSynthesisUtterance(text)
    u.lang = voice!.lang
    try {
      u.voice = voice!
    } catch {
      // some browsers are picky about the voice object; the language alone is enough
    }
    u.rate = 0.8 // a little slower than normal, for learning
    u.onend = u.onerror = () => setSpeaking(false)
    setSpeaking(true)
    synth!.speak(u)
  }

  return (
    <button
      type="button"
      className={`${styles.speak} ${size === 'large' ? styles.large : ''} ${speaking ? styles.on : ''}`}
      onClick={say}
      aria-label={label ?? `Say “${text}” aloud`}
      title="Listen"
    >
      <svg viewBox="0 0 24 24" aria-hidden>
        <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
        <path className={styles.wave} d="M15.5 9a4.2 4.2 0 0 1 0 6" />
        <path className={styles.wave2} d="M18.2 6.6a7.6 7.6 0 0 1 0 10.8" />
      </svg>
    </button>
  )
}
