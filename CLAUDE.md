# General Knowledge app

**New chat? Read [dev/PROJECT-STATUS.md](dev/PROJECT-STATUS.md) first.** It says where the work stopped, what is half-done and where its notes are, what comes next, and the working rules that are not in this file. Update it after every batch and before every pause.

The full build spec is [dev/General-Knowledge-App-Spec.md](dev/General-Knowledge-App-Spec.md). Read it before changing how the app works.

- The owner is not a programmer: explain in plain words, work one phase at a time (spec section 9), and wait for a "yes" before the next phase.
- Live app: https://frosty-forest-games.github.io/general-knowledge/ (each push to `main` deploys via `.github/workflows/deploy.yml`).
- Commands: `npm run dev` (local), `npm run build`, `npm run icons` (regenerate icons from `public/icon.svg`).

## The fact rules (owner's rules, 25 Dec 2026)

**The most important rules in this file. They apply to everything in the app: countries, territories and every future category (planets and so on), and to helpers, auditors and the lead alike, small corrections included. They replace any older, weaker wording.**

1. **No source, no claim.** Nothing is invented, guessed or filled in from memory. If no good source supports a fact, it doesn't go in the app. A shorter page is always better.
2. **Every fact is stored with:** the source's name, the link, the date it was checked, and the short sentence or table entry from that page that supports it.
3. **The page must have been opened and read, and must really say what we claim.** Never cite a page from memory or from a search preview. **On every page made from 27 December 2026 on, the stored quote must prove the fact by itself** (owner's rule): someone who reads only the fact and the quote must see that it is true. A footnote, a book title, a table row without its meaning or a sentence that only mentions the subject is not enough. Older pages are not rechecked for this unless the owner asks.
4. **Accepted sources:**
   - **Official:** statistics offices, governments, UN, World Bank, UNESCO, central banks, space agencies and similar bodies.
   - **Reference:** Wikipedia and other Wikimedia projects, Britannica, the archived CIA World Factbook (only for facts that don't change), universities, museums, national encyclopedias, scientific journals.
   - **Press:** major news agencies and established international, national and local newspapers.
5. **For any other source, ask:** is it clear who publishes it, and are they accountable for getting it right? If not, don't use it. Never use personal blogs, forums, content farms, anonymous sites or AI-written pages.
6. **Wikipedia is enough for most facts.** For figures, current office holders and disputed claims, follow its footnote to the original source where possible.
7. **On disputed matters, attribute each claim.** State-controlled media only counts as evidence of that government's position.
8. **Our own calculations and comparisons** must use sourced figures and be labelled as calculated, never shown as published figures.

How this works in practice:

- **The source log** `dev/sources/{ISO3}.json` holds, for every fact, the link, the page's own words (`quote`), the date checked and, filled in by the script, the source's name. Format: "The source log" in `dev/COUNTRY-BRIEF.md`.
- **The list of sites** `scripts/source-sites.json` says for each website who publishes it and whether it is Official, Reference, Press or not accepted. A new site is judged by rules 4 and 5 before it is used.
- **`npm run data:verify -- ISO3`** opens every link and looks for the quote on the page. What it can't confirm goes on the list `dev/source-check/{ISO3}.md`, to be checked by opening and reading the page.
- **The validator** (`scripts/source-check.ts`, part of `npm run data:check`) reports an error for every fact without a complete source: no link, no quote, no date, a site that isn't accepted, or a quote nobody has found on the page.
- **Helpers** look up first, then write. **Auditors** check that the source really says it; a claim without a supporting source is removed, even if it might be true. **The lead:** a helper's or auditor's word is not a source; the page they opened is.
- **Pictures and symbols:** what the text says about a flag, coat of arms, painting or any other image must come from a source describing that exact item.
- **In the app:** the link button at the top of a page shows the sources of its facts (`src/sources/`, shared by all categories).

## Helper model (owner's setting)

**Helper model: same as the main session (spending mode)**

Always follow the line above when starting helper agents. The owner switches it by changing that line.

- **Spending mode:** helpers use the same model as the main session (whatever the owner has selected in VS Code), at high effort (Agent tool: leave `model` out so it is inherited, `effort: "high"`).
- **Saving mode:** helpers use Sonnet (`model: "sonnet"`, no `effort`).
- Everything else in the process stays the same either way (briefs, rules, grouping of small countries, the lead's review).

## Country data workflow

0. **Source first: every new country.** See "The fact rules" above. Helpers open and read the source for each fact before writing it and record it with the page's own words in `dev/sources/{ISO3}.json`. Pronunciations come from a dictionary or other published source where one exists (otherwise from a published description of the language's stress and sound rules, opened and cited in the log). Map pins are copied from Wikipedia, Wikidata or OpenStreetMap, never estimated. Format: "The source log" in `dev/COUNTRY-BRIEF.md`. `node scripts/source-check.ts ISO3` must end with "OK", and `npm run data:verify -- ISO3` must leave nothing open, before the audit.
1. Write `src/categories/countries/data/{ISO3}.json` following `src/categories/countries/schema.ts` (the single source of truth for the format). For each picture write only `{ "commons": "File:…" }` (+ `title`/`year` for artworks).
2. `npm run data:media -- ISO3`: downloads pictures from Wikimedia Commons into `public/media/countries/{ISO3}/` (sizes and qualities for every kind of picture and sound live in one place, `scripts/media-rules.ts`: 960px WebP q58 + 320px thumb, portraits 400px, leaders 240×300; sound 48k mono .m4a; SVGs over 150 KB become WebP). At the end it runs `npm run data:shrink`, which makes any oversized existing picture smaller (never enlarges or re-compresses); the validator warns about files over their limit and fills in licence, author and source. Hand-written `author` is kept.
   Then `npm run data:credits`: compares licence and names of all pictures and sounds with their Commons pages (new files only are asked for; `--fix` corrects, `--fresh` asks for everything again). An old painting is free, but the photo of it can have its own licence and photographer: both must be named. Where the script can't tell, read the page and write the answer in `scripts/credits-checked.json`.
3. `npm run data:audio -- ISO3`: a sound file for every foreign word (country and gov files) in `public/media/countries/{ISO3}/audio/`. A real recording from Wikimedia Commons (Lingua Libre) when one exists for exactly that word and language, otherwise a computer voice (`edge-tts`, Microsoft neural voices; install with `pipx install edge-tts`). Credits show under Sources. Words use the country's main language unless they have `lang`.
4. `npm run data:index`: rebuilds `data/index.json` (all 197 countries; regions are assigned in `scripts/build-index.ts`).
5. `npm run data:check`: the validator. Must report 0 errors.
6. Look at every downloaded picture before publishing (`npm run data:sheet -- ISO3 out.png` draws them all in one numbered grid), and add uncertain facts to `CONTENT-NOTES.md`.
7. **Audit before publishing (owner's rule, 23 Dec 2026): every new batch, no exceptions.** Once a batch's files are written and the validator is at 0 errors, a separate auditor per country, never the helper who wrote it, re-checks every fact, number, name, date and pronunciation against sources, following `dev/AUDIT-BRIEF.md` (helper model setting above). Every claim must end up with a complete entry in `dev/sources/{ISO3}.json` whose page was opened and says it; the rest is removed.
   - Prepare each auditor's folder: `python3 dev/audit-prep.py <scratchpad> ISO3 …` (claims and picture list) and `data:sheet` into `<scratchpad>/{iso3 in lower case}/sheet.png`.
   - Auditors only report, in `dev/audit/{ISO3}.json` (not committed). The lead checks the findings against sources, fixes the real errors, puts doubtful points in `CONTENT-NOTES.md`, and looks for the same mistake in all other countries.
   - `python3 dev/living-check.py` compares everyone shown as living with Wikidata (all countries, half a minute): run it with every batch and confirm each hit in another source.
   - `node dev/picture-place-check.mjs ISO3 …` compares where place pictures were taken (Commons) with our pins and outlines: run it for every batch and open the page of each hit.
   - Run `data:check` again (0 errors), then commit and push. Report to the owner how many errors the audit found per country.

Research helper: `npm run data:lookup -- "Tivoli Gardens" Q1748 "File:X.jpg" "Category:Paintings by Y"` (Wikidata picture/place/population, a Commons file's licence, a category's files). `data:media` deletes downloads a file no longer uses. Phase 8 helpers follow `dev/COUNTRY-BRIEF.md` (one country each) and leave notes in `dev/batch-notes/{ISO3}.md`, merged into `CONTENT-NOTES.md` per batch. `#/dev/maps?c=NOR,DNK` shows any countries' maps.

Finding pictures: Wikidata's main image (P18) for an item is usually a good, free choice; check its licence. Wikimedia rate-limits requests, so keep a pause between calls. Every request to Wikimedia gives the app's name and its GitHub Pages address as contact, as their User-Agent policy asks (`scripts/user-agent.ts`; owner's decision, 23 Dec 2026); never an email address. A country's media is ~3.5 MB (the owner chose small pictures to fit all 197 countries in GitHub Pages' 1 GB); watch the total during Phase 8.

## Decisions made with the owner

- Hosting: GitHub Pages; the repo was made public for this.
- Offline: app, data, maps and flags are precached; other pictures are cached the first time they are viewed (`vite.config.ts` workbox settings).
- Pictures: the owner can supply images (e.g. banknotes) when no free-licence one exists. The app is personal and non-commercial.
- Fonts: Inter (interface) + Literata (headings); Literata was chosen over Newsreader because it has Cyrillic for Russian names.
- Routing uses hash URLs (`#/countries/read`) so reloads work on GitHub Pages.
- Country page: `#/countries/country/{ISO3}`. Two layouts the owner can switch between (remembered on the device): one long page with a sticky jump bar, or tabs showing one topic at a time. This replaces the spec's accordion for layer 2.
- Layer 3 ("read more") is a panel that slides over the country page (`DetailSheet.tsx`, a child route `…/{ISO3}/{city|artists|writers|composers|directors|historical|wonder}/{id}`), so Back returns to the same scroll spot and tab. Cities, people and wonders are short rows on the page; dishes and nature stay inline.
- Full-screen picture viewer (`src/components/Viewer.tsx`): pinch/double-tap zoom, swipe, Back closes it (it adds a history step via router state).
- Japanese kanji have several readings, so every Japanese `Native` gets `say` in kana (徳仁 → なるひと); speakers read `say` when present, and play the `audio` file first.
- Speaker buttons use the browser's speech in the country's main language (`speechLang` if set, else `names.native[0].lang`; New Zealand sets `speechLang: "en"` because its first own-language name, Aotearoa, is Māori); hidden when the device has no such voice (Georgian). A `Pronunciation.audioFile` recording takes priority.
- Read: start screen `#/countries/read` (list, random, search), list `#/countries/read/list` (by region / A–Z). A country page's `?from=region|az|random` decides what swipe and Previous/Next do (`lists.ts`). Countries without a data file get a short page (flag, names, map). Favourites and other lists live in localStorage (`useStoredList`).
- Anything `position: fixed` inside a page must be portalled to `document.body` (the page fade-in would otherwise trap it).
- Flags: `flag-icons` 4x3 SVGs, kept as separate files (`?no-inline`) and precached. Where the package is out of date, our own drawing in `src/assets/flags/{iso2}.svg` is used instead (South Sudan, Honduras).
- Code style: `.prettierrc.json` (no semicolons, single quotes, 160 wide). Only format files you change.

- Territories as full pages (later, after all countries): same file format with `"type": "territory"`, `parent` (owner ISO3), `status`, `relationshipType` (the map's kinds). Every country file has `"type": "country"`. The page already opens such a file (no index entry, no Previous/Next) and hides empty sections; no territory UI yet.
- Afghanistan (owner's decision): the recognised tricolour is the main flag; the Taliban flag is shown beside it via the optional `flag.also` (label + picture). Use the same field for any similar case.
- Official names: `data/official/{ISO3}.json` (schema `OfficialName`: English and Russian long form, own-language forms with phonetics and sound files), shown under the country name on full and short pages. `en`/`ru` null when the official name is just the short one. Brief: `dev/OFFICIAL-NAMES-BRIEF.md`.
- Government: `data/gov/{ISO3}.json` (schema `Government`), separate from country files so every country can have it and office holders can be re-checked together; `checked` says when. Leader portraits are one 240×300 WebP (`data:media` handles gov files too). `npm run data:gov-prefill -- out.json` gives a Wikidata starting list (always re-check office holders on the web). Territories section on the country page comes from `src/maps/territories.ts` (`about` per territory).

## Maps (src/maps/)

- Natural Earth via `world-atlas`: 110m for the world view, 50m for zoomed views; `src/maps/small-10m.json` holds detailed outlines for the 50 smallest countries (made by `node scripts/build-maps.ts`; broken shapes are replaced from `scripts/map-overrides/*.json`, e.g. the Vatican from OpenStreetMap).
- Natural Earth draws some occupied land with the country that holds it. `src/maps/geo.ts` gives it to the internationally recognised country on every map: `RECOGNISED` moves separate pieces (Crimea → Ukraine); `CUTS` splits a joined outline along a line (the Golan Heights → Syria, along the pre-1967 line).
- `mainPart()` drops far-away territories automatically (French Guiana). Where that guesses wrong, set `mapBounds` in the country file. A box with west > east crosses the 180° line (Fiji, Kiribati); the locator map then frames the side with the largest island. Known: the USA needs `mapBounds` to include Alaska and drop Hawaii.
- World Map tab: `src/maps/ExploreMap.tsx` (own pan/zoom; 110m → 50m at 3× zoom; tiny countries get dots with a 30px tap area). Capitals for every country are in `scripts/capitals.json` (Wikidata), merged into `index.json` by `npm run data:index`.
- Country page maps (`WorldMap`) open zoomed on the country's part of the world (World / Zoom in / Neighbours). ⤢ or a tap opens the World Map's `ExploreMap` full screen, centred on the country (`CountryMap` in `WorldMapPage.tsx`, a history step like the picture viewer).
- Territories with their own name (French Guiana, Greenland, Hong Kong…; not among the 197) are listed in `src/maps/territories.ts` with Russian name, status and owner; the zoomable map names them (italic) and shows a card linking to the owner. Ones drawn inside the owner's outline are cut out by a lon/lat `box`. Kinds: part (coloured with the country), dependency / associated (lighter shade), disputed (never coloured with a country). Picking a country colours all its lands; tapping a territory keeps the group.
- `#/dev/maps` (dev server only) shows awkward countries side by side for checking.

## Quiz Yourself (Phase 7)

- Engine: `src/quiz/QuizDeck.tsx` (flip or Flag-Gallery "reveal" cards, swipe, Next/Previous, end screen). It knows nothing about countries: a category passes `DeckItem`s (`id` + `load()` → `QuizCard`).
- Countries' 15 question types: `src/categories/countries/quiz.tsx` (`QUIZ_TYPES`: `count(entry)` and `card(entry, country, i)`). Types marked `full` use written country files; the rest work for all 197 from `index.json`.
- Cards load their country file only when about to be shown. `index.json` holds per-country picture counts (`quiz`, from `quizItems.ts`, filled by `npm run data:index`), so decks are counted and shuffled without loading files.
- Routes: `#/countries/quiz` (picker; scope World / region / favourites, setting `quizScope`), `#/countries/quiz/{type|mixed|gallery}?in={scope}` (`&of=coat` for the gallery). Mixed takes turns between types.
- No repeats until a deck has been fully shown: seen card ids per deck in localStorage (`gk.quizSeen.{type}.{scope}`).
- `mainPart()` keeps any piece of a country that holds a shown city or pin (Malaysia: Kuala Lumpur is off Borneo).

## Solar System (second category, spec `docs/Solar-System-Spec.md`)

- Folder `src/categories/solar-system/`: `schema.ts` (format of a page), `data/index.json` (the main screen: names and sizes of everything), `data/{id}.json` (mars, moon, …), `pages/` (`SolarPicture` = the zoomable picture with the views Order and True size, `BodyPage` = every page, `diagrams` = the drawings). Routes: `#/solar-system`, `#/solar-system/{id}`, `?open=moons` opens a section.
- **Compare** (`ComparePage`, `#/solar-system/compare?a=mars&b=earth`): any two planets side by side, read from their pages; so every planet needs the key lines Type, Diameter, Distance from the Sun, Day, Year, Temperature, Moons and the size rows Mass and Gravity (the validator checks). **Dwarf planets** (`DwarfsPage`, `#/solar-system/dwarfs?open=pluto`) are cards on one page with its own format (`Dwarfs` in the schema, `data/dwarfs.json`). A moon's card: `#/solar-system/jupiter?open=moons&card=io`.
- Moons: the list "All other known moons" comes from JPL's official table (`dev/solar_moons.py`, never by hand); `python3 dev/solar_index.py jupiter` puts the moons that have a card into `index.json`.
- A picture's caption says so when its colours are not natural; if no page explains the colours, take another picture.
- A body in `index.json` without a data file shows "Coming soon"; writing its file switches it on everywhere. Moons with cards open on their planet's page. Sections without content are hidden.
- The fact rules, source button, picture viewer and media rules are the countries' own. Logs: `dev/sources/solar-system/{id}.json`; pictures: `public/media/solar-system/{id}/`. The commands take the page's id: `npm run data:media -- mars`, `data:verify`, `data:sheet`; `data:check` covers both categories (`node scripts/validate-solar.ts` for this one alone). `scripts/pages.ts` knows where each page's files are.
- Writers and auditors follow `dev/SOLAR-BRIEF.md`. Writers build a page and its log together with `dev/solar_build.py`; the lead applies an audit with `python3 dev/solar_apply.py {id}`.
- Diameters are those of NASA's Planetary Fact Sheet (at the equator), the same on the main screen and the page. No known gaps are allowed in this category.

## Art (third category, spec `docs/art-section.md`)

- Folder `src/categories/art/`: `schema.ts` (format), `data/artists/{id}.json` (an artist with the paintings), `data/groups/{id}.json` (movements and schools), `data/compare.json`, `data/index.json` (made by `npm run art:index`). Logs: `dev/sources/art/{id}.json`. Routes: `#/art/…`.
- Small pictures (about 50 KB) are in `public/media/art/`; the large ones come from Wikimedia's servers (a few from `public/media/art-large/`) and are stored on the device only by "Keep offline".
- Work on a page: `npm run art:media`, `npm run data:verify -- {id}`, `npm run art:index`, `node scripts/validate-art.ts` (also part of `data:check`), `node scripts/art-sheet.ts` to look at pictures and marks. Writers and auditors follow `dev/ART-BRIEF.md`; the lead applies an audit with `python3 dev/art_apply.py {id}`. State: `dev/ART-STATUS.md`.
- Painters: 5-10 works, up to 20 for those with many defining ones. Painters under copyright (dead less than 70 years) get a page of text without pictures; works made after 1930 are not shown.

## Timeline (spec `docs/TIMELINE_SPEC.md`, progress `docs/TIMELINE_PROGRESS.md`)

- Folder `src/categories/timeline/`, loaded only when opened (`TimelineSection.tsx` has its own list of pages): `#/timeline` (slider), `?year=1884`, `/year/1884`, `/item/{id}`, `/person/{id}`, `/people` (search). `schema.ts` = format, `data.ts` = calculations (ages and overlaps are never written by hand), `state.ts` = year, switches, pins, who is on the lifelines.
- Data: `data/years/{year}.json`, `data/ongoing.json` (lasted several years), `data/people/{id}.json` (one person, once), all keyed by id; `data/index.json` is made by `npm run timeline:index` (after every change). `decades.ts` lists the finished decades: the slider covers only these.
- In the scripts the pages are called `timeline/1884`, `timeline/ongoing`, `timeline/leo-tolstoy`: `npm run data:verify -- timeline/1884`, `data:sheet`. Checks: `node scripts/validate-timeline.ts [1884 …]` (part of `data:check`). Pictures: `npm run timeline:media -- 1884` (its own, smaller sizes). Logs: `dev/sources/timeline/`.
- **Owner's rules (28 Dec 2026, spec sections 3, 5.2, 6 and 7):** about 10 highlights a year is normal, with no upper limit; don't shy away from catastrophes, crimes and tragedies (never crime scene or mortuary photographs); look in every decade for the milestones of cinema and of pens and writing instruments and make them highlights; every decade gets its own separate fact check.
- Foreign names have English and Russian simplified pronunciation as in Countries (`Word` = `Native` + `lang`: `Person.native`, `Article.original`, `Article.names`; same stress in both, checked by `scripts/stress-check.ts`). Sound files: `npm run data:audio -- timeline/1884 timeline/leo-tolstoy` (it rewrites the page's file, so not while a helper is working on it).
- Writers and auditors follow `dev/TIMELINE-BRIEF.md`; writers build with `dev/timeline_build.py`, the lead applies an audit with `python3 dev/timeline_apply.py 1884`. No known gaps are allowed here.

## Owner's content rules (override the spec)

- Under the country name: original-language name(s) first, then Russian. Never repeat the English name (skip a native name spelled like the English one).
- Every foreign word (cities, wonders, dishes, people, nature, anthem, currency) gets simple English + Russian phonetics (`Native` in the schema). Show the native text only when it differs from the English.
- Cities: the capital plus the 3 biggest cities NOT counting the capital. Label numbers as "Population".
- Pronunciation: the English and Russian forms must stress the same syllable (the validator reports an error when they don't). Take the stress from a dictionary, IPA or the language's regular rule, never from a guess.
- Several capitals (South Africa, Bolivia, Netherlands…): show all of them, never pick one. Country files have `capitals: City[]` with a `role` on each when there are several; the index and `scripts/capitals.json` hold lists too.
- Three national dishes, not one. Culture includes film directors (3).

## Owner's standing rules (December 2026)

- **Sources win.** Verified, current sources take precedence over the spec, this file and earlier drafts. When a source contradicts the docs, follow the source and note it in `CONTENT-NOTES.md`.
- **Decide routine cases** with these rules; ask the owner only about genuinely new kinds of questions:
  - Highest peak = the country's highest point, including peaks on a border (note "shared with X") and on far islands that are part of the country itself (Teide, Pico, Mount Scenery). Mention the highest point wholly inside / on the mainland in the note when it differs.
  - City populations = the city or town itself, per the national statistics office. Where a municipality is a wider district holding a town plus villages or other towns (Portuguese concelhos, Greek dimoi, Balkan općine/opštine, Nordic kommuner…) and the office also publishes the town (settlement / urban locality) figure, use the town figure; use municipality figures only if nothing else exists, and say so. Where the city is itself the municipality (a German Stadt, an Italian comune, a French commune, a British city council area), that figure is the city. Rank all cities of a country by the same method. Skip suburbs: a town that is part of the capital's or another listed city's continuous urban area (Nonthaburi for Bangkok, Amadora for Lisbon, Strovolos for Nicosia) is not counted; take the next real city instead (owner's decision, 20 Dec 2026). Exception: a town is kept (not a suburb) if it is the capital of its own province, state, prefecture or emirate or is itself such a unit (a province-level city): Sharjah, Incheon, Yokohama (owner's decision, 20 Dec 2026). The exception is only for capitals of provinces or similar large regions (states, prefectures, emirates, governorates), not of small districts, local councils, municipalities or parishes, even where these are the country's top level. What counts is the kind of region, not its name: Suriname's ten districts count, because they are its equivalent of provinces (Lelydorp is listed); Azerbaijan's many small districts don't (Khirdalan is skipped) (owner's decision, 27 Dec 2026); the plain suburb rule applies in microstates (Malta, Andorra, Liechtenstein, San Marino), and fewer than three cities is fine there.
  - Areas that vary by source: the most official figure; if there is none, the most commonly cited one, with the range in the notes.
  - Largest lake = the largest natural lake, including shared ones (note "shared with X"); if a reservoir is bigger, mention it in the note.
  - Sea neighbours ("countries across the water", owner's rule, 23 Dec 2026) = the countries whose 200-nautical-mile sea zones meet or overlap this country's. The list for all 197 is `scripts/sea-neighbours.json` (from Marine Regions' map of sea zones); copy it into `seaNeighbours` without the land neighbours, which are already in `borders`. The validator reports any difference as an error. Full parts of a country count (French Guiana, Réunion, the Canary Islands); separately listed territories (Greenland, Aruba, New Caledonia) don't. The Caspian has no such zones: its five states count as neighbours across it.
  - Longest river = the river with the longest stretch inside the country; give the in-country length and mention the total length in the note.
  - People lists: never pad with people who don't fit the category (a guitarist is not a composer). Shorter lists are fine.
- **Wording: accuracy, not softness.** State verifiable facts plainly: dates, events, who controls what, figures with their source (casualty figures too, attributed). No euphemisms, and don't leave out hard facts. Where facts or names are genuinely disputed, attribute each claim to its source ("X says…", "the UN reports…") instead of choosing a side or leaving it out.
- **Pictures and people under 18 (owner's rule for the whole app, 28 December 2026):** "No pictures that show anyone who was, or may have been, under 18 in a sexual or erotic way, and no nudes for which a real person under 18 posed or may have posed. Non-sexual pictures are fine: mothers with babies, religious and mythological figures, cherubs, statues, and ordinary scenes such as swimming. Nudes of adults are fine. If you're unsure, leave the picture out and ask me." ("Me" is the owner.) A painting that can't be shown but can't be left out either keeps its page as text only (`"textOnly": true` in the Art section), a Timeline item its text without a picture.
- **Recent news apart.** Sport results, single events and anything from the last year or so go in the country file's dated `recent` block (`asOf` + up to 6 short items, shown at the top of Extras), never in the timeline, hook, sport or economy text. Lasting achievements (World Cup wins, record titles) stay in the main text. The validator warns when lasting text mentions last year or later.
- **Breaking news (owner's rule, 2 January 2027):** record the main event once, with its date, then wait at least a week before updating it. Don't follow a story from day to day. The only exception: a change of a country's leader, once it is officially confirmed.
- **Re-check list.** Upcoming events that may change facts (elections, new census or population releases, works entering the public domain) go on the dated list at the top of `CONTENT-NOTES.md`.
