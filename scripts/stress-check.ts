// Checks simple phonetics. Used by the checks of Countries and of the Timeline.
type Report = (id: string, message: string) => void

/** English and Russian phonetics must stress the same syllable, and Russian must have no Latin look-alike letters or stress marks on consonants. */
export function checkStress(iso: string, n: any, where: string, err: Report, warn: Report) {
  const ru = (n.simpleRu ?? '')
    .normalize('NFD')
    .replace(/и\u0306/g, 'й')
    .replace(/И\u0306/g, 'Й')
    .replace(/([её])\u0308?/gi, 'е')
  if (ru.split(/[\s-]+/).some((w: string) => /[a-z]/i.test(w) && /[а-я]/i.test(w))) err(iso, `${where}: "${n.simpleRu}" mixes Latin and Russian letters`)
  // A stressed р between consonants is a syllable of its own (др́жавна, ср́бия).
  if (/[бвгджзйклмнпстфхцчшщь]\u0301/i.test(ru) || /[аеиоуыэюя]р\u0301/i.test(ru)) err(iso, `${where}: "${n.simpleRu}" has the stress mark on a consonant`)
  // English readers say "gee" as "jee": a hard g is written "ghee".
  if (/(^|[\s-])gee/i.test(n.simpleEn ?? '')) warn(iso, `${where}: "${n.simpleEn}": write a hard g as "ghee", a soft one as "jee"`)
  const en = (n.simpleEn ?? '').split(/\s+/)
  const words = ru.split(/\s+/)
  if (en.length !== words.length) return
  en.forEach((w: string, i: number) => {
    const syllables = w.split('-').filter((x) => /[aeiouyü]/i.test(x))
    const caps = syllables.flatMap((x, k) => (x === x.toUpperCase() ? [k] : []))
    let k = -1
    const marks: number[] = []
    // A long vowel written double (Балду́угийн, -ла́а) is one syllable when the English form has fewer.
    const count = (words[i].match(/[аеиоуыэюяүө]/gi) ?? []).length
    const word =
      count > syllables.length
        ? words[i].replace(/([аеиоуыэюяүө])(\u0301?)\1(\u0301?)/gi, (_m: string, v: string, s1: string, s2: string) => v + (s1 || s2))
        : words[i]
    for (const ch of word) {
      if (/[аеиоуыэюяүө]/i.test(ch)) k++
      else if (ch === '\u0301') marks.push(k)
    }
    if (/р\u0301/i.test(words[i])) return
    if (syllables.length === k + 1 && caps.length === 1 && marks.length === 1 && caps[0] !== marks[0])
      err(iso, `${where}: "${w}" and "${n.simpleRu.split(/\s+/)[i]}" stress different syllables`)
  })
}
