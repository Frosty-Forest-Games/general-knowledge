# Brief: official country names

Goal: for each country in your group, its **official (formal) name**, the way an atlas or the UN would give it:
"Sweden" → "Kingdom of Sweden" / "Konungariket Sverige" / "Королевство Швеция".

Input: `/tmp/claude-1000/s/706690182133/scratchpad/names/input.json` (for every ISO3: region, short English and Russian
name, the app's own-language names `natives` with language codes, and Wikidata's official names `wikidataOfficial`, which
are a starting point only and are sometimes wrong, old or in the wrong language).

Output: one JSON file `/tmp/claude-1000/s/706690182133/scratchpad/names/out-{N}.json` (N = your group number), an object keyed by ISO3:

```json
{
  "SWE": {
    "en": "Kingdom of Sweden",
    "ru": "Королевство Швеция",
    "native": [
      { "text": "Konungariket Sverige", "lang": "sv", "simpleEn": "koh-NUNG-ah-ree-ket SVER-yeh", "simpleRu": "кону́нгарикет свэ́рье" }
    ]
  },
  "JPN": {
    "en": null, "ru": null,
    "native": [ { "text": "日本国", "lang": "ja", "latin": "Nippon-koku", "say": "にっぽんこく", "simpleEn": "nee-PON-koh-koo", "simpleRu": "ниппо́нкоку" } ]
  },
  "CAN": { "en": null, "ru": null, "native": [] }
}
```

Rules:
- Every ISO3 of your group must appear exactly once.
- `en`: the official English long form (UN/CIA World Factbook style: "Republic of Finland", "Swiss Confederation",
  "United Kingdom of Great Britain and Northern Ireland"). No leading "The". If the official English name is just the
  short name (Canada, Jamaica, Hungary, Ireland, Japan), write `null`; never invent a long form.
- `ru`: the official Russian long form, as the Russian Foreign Ministry writes it ("Королевство Швеция",
  "Соединённое Королевство Великобритании и Северной Ирландии"). `null` when it is just the short Russian name.
- `native` is independent of `en`: Japan has `en: null` but native 日本国.
- `native`: one entry per language in the country's `natives` list that has its own official long form, in the same order,
  using the same `lang` code as `natives`. Skip a language whose long form is identical to the short native name, or
  is English (the English line already shows it). Use the form in the country's constitution / government website.
  Disputed or partly recognised states (Kosovo, Palestine, Taiwan, Western Sahara…): use the name the state itself uses,
  no political comment.
- Non-Latin scripts: `latin` (standard transliteration). Japanese kanji: `say` in kana.
- `simpleEn`: simple English sound-spelling, stressed syllable in CAPS, hyphens between syllables, spaces between words.
  `simpleRu`: Russian letters, stress marked with an acute accent on the stressed vowel (one per word).
- Be factual. If unsure about anything, add an entry to `"_notes": ["…"]` at the top of the object rather than guessing.
- Use WebSearch to check names you are not sure of (constitutions changed names: Türkiye, Czechia, North Macedonia, Eswatini…).
- Don't touch any other file.


**No source, no claim: the first rule in `CLAUDE.md` (owner's rule, 23 Dec 2026).** Open and read the source for each fact before writing it, and record it in `dev/sources/{ISO3}.json` (format: "The source log" in `dev/COUNTRY-BRIEF.md`; paths start with `official:`). What has no source is left out, never filled in from memory or guessed. Pronunciations come from a dictionary or other published source; where none exists, from a published description of the language's rule.
