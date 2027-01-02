# How to write one country (Phase 8)

You are writing the full data file for **one country** of a personal, non-commercial general-knowledge app (a PWA). The owner reads English and Russian and is not a programmer; factual accuracy and plain writing matter more than anything. Other helpers are writing other countries at the same time, so touch only your own country's files (its data file, `dev/sources/{ISO3}.json`, `dev/batch-notes/{ISO3}.md` and its media folder).

## Read first

1. `CLAUDE.md`: especially "Country data workflow" and "Owner's content rules" (they override the spec).
2. `dev/General-Knowledge-App-Spec.md` sections 3 (the three layers of a country page), 4 (data format) and 10 (accuracy rules).
3. `src/categories/countries/schema.ts`: the exact format. It is the single source of truth. Start the file with `"type": "country"`.
4. `src/categories/countries/data/FIN.json` in full: the model to follow for depth, length and tone. `GEO.json` shows a non-Latin script; `JPN.json` shows several writing systems.
5. The Finland, Georgia and Japan sections of `CONTENT-NOTES.md`: the kind of uncertainty worth noting.
6. Your country's entries in `scripts/native-names.json` (own-language names, checked by hand) and `scripts/capitals.json` (capital(s) with Russian names). Stay consistent with them; if you believe one is wrong, say so in your report rather than editing those files.

## The fact rules (owner's rules, 25 Dec 2026)

They stand above everything else in this brief.

1. **No source, no claim.** Nothing is invented, guessed or filled in from memory. If no good source supports a fact, it doesn't go in the app. A shorter page is always better.
2. **Every fact is stored with:** the source's name, the link, the date it was checked, and the short sentence or table entry from that page that supports it.
3. **The page must have been opened and read, and must really say what we claim.** Never cite a page from memory or from a search preview.
4. **Accepted sources:**
   - **Official:** statistics offices, governments, UN, World Bank, UNESCO, central banks, space agencies and similar bodies.
   - **Reference:** Wikipedia and other Wikimedia projects, Britannica, the archived CIA World Factbook (only for facts that don't change), universities, museums, national encyclopedias, scientific journals.
   - **Press:** major news agencies and established international, national and local newspapers.
5. **For any other source, ask:** is it clear who publishes it, and are they accountable for getting it right? If not, don't use it. Never use personal blogs, forums, content farms, anonymous sites or AI-written pages.
6. **Wikipedia is enough for most facts.** For figures, current office holders and disputed claims, follow its footnote to the original source where possible.
7. **On disputed matters, attribute each claim.** State-controlled media only counts as evidence of that government's position.
8. **Our own calculations and comparisons** must use sourced figures and be labelled as calculated, never shown as published figures.

**Look each fact up before you write it.** Open the source, read what it says, then write the sentence from it. What you remember tells you what to search for, not what to write.

- **This covers everything:** numbers, years, names and spellings, "first / largest / only", who did what, birth and death years, titles and dates of works, what a dish contains, climate, time zone, calling code, driving side.
- **Weak or disagreeing sources:** write only what they support, attribute it in the text ("X says…"), mark the entry `doubtful` in the source log (sources disagree; it never means "no source") and add it to your batch notes.
- **If the page won't open,** use another source; if there is none, leave the fact out.
- **Flags, coats of arms, paintings, photos:** what you say about an image (its parts, colours, meaning, subject, date) comes from a source describing that exact item.
- **Pronunciations:** take the IPA or stress from a dictionary or another published source (Wiktionary, Wikipedia's IPA, a national dictionary, a pronunciation guide) and cite it. Only when none exists for that word, use the language's regular rule: write the rule in `rule` and cite the page, opened by you, that describes it. Never go by how it looks.
- **Map pins:** copy `lat` and `lon` from the place's own Wikipedia, Wikidata or OpenStreetMap entry. Never estimate, round, or read them off a map. For a park, desert or island group, use the entry's own point.

### The source log: `dev/sources/{ISO3}.json`

Write each entry when you write the fact, not at the end. One entry per fact; a text with five facts gets five entries with the same path, and `covers` quotes the words of the text that each one supports. Every sentence of a text needs at least one. Facts read from the same table can share an entry. Paths in the government and official-name files start with `gov:` and `official:` (`gov:leaders.0.since`).

```json
[
  { "paths": ["capitals.0.population", "capitals.0.year"], "says": "Nairobi City: 4,397,073 in the 2019 census",
    "sources": [{ "url": "https://www.knbs.or.ke/…", "quote": "Nairobi City | 4,397,073", "checked": "2026-12-25" }] },
  { "paths": ["wonders.0.about"], "covers": "became a reserve in 1961", "says": "a wildlife sanctuary since 1961",
    "sources": [{ "url": "https://en.wikipedia.org/wiki/Maasai_Mara", "quote": "originally established in 1961 as a wildlife sanctuary", "checked": "2026-12-25" }] },
  { "paths": ["dishes.1.native.simpleEn", "dishes.1.native.simpleRu"], "says": "no dictionary entry found", "rule": "Swahili stresses the last syllable but one",
    "sources": [{ "url": "https://en.wikipedia.org/wiki/Swahili_language", "quote": "…", "checked": "2026-12-25" }] },
  { "paths": ["people.writers.2.years"], "says": "born 1938; another source gives 1936", "doubtful": "two birth years",
    "sources": [{ "url": "https://…", "quote": "…", "checked": "2026-12-25" }, { "url": "https://…", "quote": "…", "checked": "2026-12-25" }] },
  { "paths": ["extras.contribution"], "covers": "about a third of the harvest (calculated)", "says": "2.1 of 6.4 million tonnes", "calc": "2.1 / 6.4 = 33%",
    "sources": [{ "url": "https://…", "quote": "…", "checked": "2026-12-25" }] }
]
```

- **`quote`: the page's own words, copied exactly**, in the page's own language: the shortest sentence, part of a sentence or table entry that proves the fact (about 5 to 40 words). **It must prove the fact by itself** (owner's rule, 27 December 2026): someone who reads only the fact and the quote must see that it is true. Not a footnote, a book title or a sentence that only mentions the subject. In a table row, include the cell or heading that says what the number is. Cells of a table row are joined with ` | `. Two separate places on the page are joined with ` … `. Never reworded, never translated, never put together from memory. The reader sees it in the app, and a script looks for it on the page.
- **`says`:** the same thing in a few plain English words. The app shows it under a quote in another language.
- **`checked`:** the day you opened and read the page.
- **`calc`:** only for our own calculations and comparisons: how we got the result, from which quoted figures. The text itself must say "calculated".
- **The source's name and type** (Official, Reference, Press) are filled in by the script from the list of sites in `scripts/source-sites.json`. A site that isn't in the list is an error: propose its name, publisher and type in your report; the lead decides by the rules above. Sites listed as not accepted can't be used.
- `node scripts/source-check.ts {ISO3}` lists every value and every sentence without a complete source; it must end with "OK", and the validator treats each missing one as an error.
- **AI-written pages** (fact rule 5): a page that says its articles are made by AI, or a Wikipedia page with the box "may incorporate text from a large language model", is not a source. Use another page, or Wikipedia's last version of November 2022 through its permanent link (`https://en.wikipedia.org/w/index.php?title=…&oldid=…`, from the page history). `data:verify` reports such pages.
- `npm run data:verify -- {ISO3}` opens every link and looks for the quote on the page. What it can't confirm goes on a list (`dev/source-check/{ISO3}.md`): open and read each of those pages yourself, then correct the quote, or, if the page really says it and only the script can't read it (a scanned PDF, a page built by a script, a site that refuses programs), add `"read": "2026-12-25"` to that source.

## What to write: `src/categories/countries/data/{ISO3}.json`

Everything the schema asks for, as in FIN.json. The owner's rules, in short:

- **Names:** `names.native` lists the own-language name(s), main one first, each with IPA from a dictionary or other published source, simple English syllables with the stressed syllable in CAPS ("SWOH-mee") and simple Russian syllables with an acute accent on the stressed vowel ("СУ́О-ми"). `names.ru` is the usual Russian name.
- **Hard g:** write "ghee", never "gee" (English readers say "jee"): Guinea is "ghee-NEH-ah".
- **Stress not published anywhere:** don't guess. Write the sounds without CAPS and without an accent and add `"stressUnknown": true` to the `native` object; the page then says "(stress not known)".
- **Stress marks:** the validator needs the combining acute accent (U+0301) in every Russian syllable string, even where ё already shows the stress ("МЁ́НС"), and CAPS for the stressed syllable in every English one.
- **Every foreign word** (cities, wonders, dishes, people, nature, anthem, currency) gets a `Native` object with the same simple English + Russian phonetics. Write `text` in its own script; add `latin` only for non-Latin scripts. Add `lang` when a word is not in the country's main language (a French name in Belgium: `"fr"`; "Bruxelles / Brussel": `"fr/nl"`, one per part). Japanese: add `say` in kana for every kanji word (徳仁 → なるひと), since kanji have several readings. Don't write `audio`: the lead runs `npm run data:audio`.
- **Cities:** `capitals` (usually one; several only where `capitals.json` lists several, each with its `role`) plus `largestCities`: the **3 biggest cities not counting the capital(s)**, by the population of the city or town itself from the national statistics office, with the year (see "Owner's standing rules" in CLAUDE.md: town/settlement figures where a municipality is a wider district; municipality only if nothing else exists, and say so; rank all by the same method). **Skip suburbs:** a town that is part of the capital's or another listed city's continuous urban area (Nonthaburi next to Bangkok, Amadora next to Lisbon) does not count as a separate city; take the next real city instead, and name the skipped suburbs in your notes. **Exception:** a town is kept if it is the capital of its own province or a similar large region (state, prefecture, emirate, governorate; Suriname's ten districts count, Azerbaijan's many small districts don't) or is itself such a unit (a province-level city: Sharjah, Incheon, Yokohama). Small districts, local councils, municipalities and parishes do not count, even where they are the country's top level. **Villages are not towns:** where the statistics office counts only the capital as urban (Samoa, Tuvalu, Kiribati), list no cities rather than villages or whole islands, and name the biggest places in the capital's text. The same section has the rules for highest peaks (border peaks count: "shared with X"), areas (most official figure) and people lists (never pad).
- **Numbers:** every changing number has a `year`. Population: UN or the national statistics office, recent (2023 or later). Area: national statistics first; otherwise the UN Statistics Division (Demographic Yearbook). The CIA World Factbook stopped publishing in February 2026: its archive is only for facts that don't change. Prefer the most recent official figure; note disagreements.
- **People:** 3 each of `artists` (painters or sculptors), `writers`, `composers`, `historical` figures and film `directors`: the names most commonly considered nationally important, with a mix of eras and women where the list honestly allows. Each artist gets up to 5 of their best-known **public-domain** paintings as `media` (with `title` and `year`).
- **Wonders:** up to 10 sites a well-travelled, educated person would most expect, mixing natural and man-made where the country has both, ranked. Never pad with minor sites; a small country may have fewer.
- **Dishes:** exactly 3 national dishes, each with a photo.
- **Anthem:** a public-domain recording if Commons has one (US Navy Band and similar US-government recordings are public domain), otherwise `audio: null`.
- **Currency:** pictures only where the licence is clearly free (euro banknote and coin designs are not: no pictures for euro countries, as for Finland). Most banknote designs are copyrighted; if unsure, leave `media` empty.
- **Wording: accuracy, not softness.** State verifiable facts plainly: dates, events, who controls what, figures with their source (casualty figures too, attributed). No euphemisms; don't leave out hard facts. Where facts or names are genuinely disputed (borders, territories, death tolls, names), attribute each claim to its source ("X says…", "the UN reports…", "administered by…, claimed by…") instead of choosing a side or leaving it out.
- **Recent news apart:** sport results, single events and anything from the last year or so go only in `recent` (`{ "asOf": "December 2026", "items": [...] }`, up to 6 short dated items, each with its source where figures are given). The timeline, hook, `extras.sport` and economy text hold lasting facts only; lasting achievements (World Cup wins, record titles) stay there. The validator warns about recent years in lasting text. **Breaking news (owner's rule, 2 January 2027):** record the main event once, with its date, then wait at least a week before updating it. Don't follow a story from day to day. The only exception: a change of a country's leader, once it is officially confirmed.
- **Lengths:** "about" texts at most ~120 words (the validator warns); short items at most 3 lines. Same plain, factual tone as FIN.json.
- **mapBounds:** leave it out unless you know the country has far-away territories that would wreck its map; mention them in your report instead (the lead checks maps).
- **sources:** the URLs you actually used.

## Pictures

In the file, write a picture only as `{ "commons": "File:…" }` (plus `title`/`year` for artworks). Don't write `file`, `license` or the other fields: the media script fills them in. To replace a picture, replace the whole object with a new `{ "commons": … }`.

- Find pictures with `npm run -s data:lookup -- "Tivoli Gardens" Q1748 "File:X.jpg" "Category:Paintings by Y"`. Wikidata's main image (P18) is usually a good choice. **Check every file's licence before using it.**
- Paintings, music and portraits of people who died long ago: public domain only. Exception: for an artist who died more than 70 years ago (their work is free), a CC photo of a sculpture or building by them is fine, and the validator allows it. Photos (places, cities, nature, dishes, modern people): CC0, CC BY or CC BY-SA. No portrait with a free licence → `portrait: null` (the app shows initials).
- Coats of arms and some photos come with long licence text as the "author": write the real author (or "Government of X") by hand in `author`.
- **Pictures and people under 18 (owner's rule for the whole app, 28 December 2026):** "No pictures that show anyone who was, or may have been, under 18 in a sexual or erotic way, and no nudes for which a real person under 18 posed or may have posed. Non-sexual pictures are fine: mothers with babies, religious and mythological figures, cherubs, statues, and ordinary scenes such as swimming. Nudes of adults are fine. If you're unsure, leave the picture out and ask me." ("Me" is the owner: helpers leave the picture out and say so in their report.)
- Avoid pictures with watermarks or text over them, and maps or diagrams where a photo is wanted. Choose clear, attractive, typical views.
- Wikimedia limits automated requests; the tools wait between calls. Don't run several lookups or downloads in parallel.

## Steps

Keep every temp file (drafts, sheets, lookups) in your own folder, `<scratchpad>/{iso3 in lower case}/`. Other helpers share the scratchpad, and same-named files have overwritten each other.


1. Research and write the file and its source log together, fact by fact (see "Source first").
2. `npm run data:media -- {ISO3}`: downloads every picture into `public/media/countries/{ISO3}/` and fills in licence and author. Re-run it after any change (unused files are deleted automatically).
3. `npm run data:check`: fix **every error for your country** (ignore other countries' lines; "not in index.json / hasData" warnings are expected, because the lead rebuilds the index). Warnings about lengths, messy authors (write the real name by hand in `author`) and missing photos should be fixed too, where possible.
4. `npm run -s data:sheet -- {ISO3} <your scratchpad>/sheet.png`, then **look at the sheet** (Read the PNG). Check every picture shows what the legend says: the right person, the right painting, the right place, a real dish. Replace any that are wrong, poor or misleading, and repeat steps 2–4.
5. `du -sh public/media/countries/{ISO3}`: aim for about 3.5 MB, and at most about 5 MB.
6. `node scripts/source-check.ts {ISO3}`: must end with "OK". If you change a fact later, change its entry too.
7. Write `dev/batch-notes/{ISO3}.md`: bullet points in the style of `CONTENT-NOTES.md` (a bold topic, then the doubt), for anything uncertain: disagreeing sources, close calls in the lists, pronunciations you are less sure of, pictures that are not ideal.

## Lessons from earlier batches

- Changing facts (office holders, 2026 sport results, recent events) need a source from the last few weeks; an older page may be out of date.
- If `data:media` gets HTTP 429 for more than about 20 minutes, stop it, leave the missing pictures as `{ "commons": … }` in the file, and list them in your report; the lead re-runs it later. Don't wait in a loop.
- Edit the JSON directly. A build script that regenerates the file overwrites the media fields and later fixes.
- Common wrong pictures caught in review: a street instead of the named monument, a different dish, a dark museum gallery, a tiny strip panorama. Look closely.
- Photos of ancient sculpture for an `artists` entry must still be public domain (the validator enforces it); Marie-Lan Nguyen's (Jastrow) museum photos usually are.
- Largest lake = the largest natural lake, shared ones included (say "shared with X"); name a bigger reservoir in the note. Longest river = the river with the longest stretch inside the country; give that stretch and mention the total length in the note.
- `seaNeighbours`: copy the country's list from `scripts/sea-neighbours.json` and leave out its land neighbours. Don't work it out yourself.
- Pronunciation: the English and Russian forms must stress the same syllable; the validator reports an error when they don't.
- Never stop programs by name (`pkill`, `killall`, `kill $(pgrep …)`): other helpers run the same commands. Only stop processes you started yourself, by their ID.
- If a command is refused by the permission system, don't find another way to do the same thing: note it and tell the lead in your report.

## Don't

- Edit any other file: no scripts, no `index.json` (don't run `data:index`), no other country, no `CONTENT-NOTES.md`, no `native-names.json`/`capitals.json`.
- Commit, push, or start a dev server.
- Guess, or write anything from memory. If you can't find a source for a fact, leave it out (see "Source first").

## Report back (short)

Validator result and the `source-check.ts` line for your country, how many facts are doubtful, what you left out for lack of a source, media size, number of pictures, anything you couldn't find (e.g. no free portrait), suggested changes to `native-names.json`/`capitals.json`, map remarks, and the notes file path.

**Working remarks stay out of the text.** Never write "was not checked", "I found no source" or why a picture or recording is missing in the country file: readers see it. Put it in your batch notes. The validator reports it as an error.
