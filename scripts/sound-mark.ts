import { createHash } from 'node:crypto'

/** The mark at the end of a sound file's name: it changes when the word, its language or its `say` changes, so an outdated sound can be spotted. */
export function soundMark(text: string, langs: string[], say?: string | null) {
  return createHash('sha1')
    .update(`${text}|${langs}|${say ?? ''}`)
    .digest('hex')
    .slice(0, 6)
}
