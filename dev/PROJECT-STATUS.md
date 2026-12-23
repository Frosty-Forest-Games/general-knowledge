# General Knowledge app: where development stands (12 December 2026)

Context for a Claude conversation. The owner is not a programmer: explain things in plain words. The code is built with Claude Code in the repository; use this conversation for planning, content questions and decisions.

## What the app is

A calm, mobile-first app for learning general knowledge, starting with one category: **Countries** (all 197: 193 UN members, 2 observers, Kosovo and Taiwan). It is a PWA: it installs on an iPhone home screen and works offline.

- Live app: https://frosty-forest-games.github.io/general-knowledge/
- Hosting: GitHub Pages (public repository). Each push to `main` publishes automatically.
- Personal, non-commercial use. Interface in English. Every foreign word also gets Russian sound-spelling, and Russian names are shown, because the owner reads Russian.
- Built with Vite, React and TypeScript. Country data is in JSON files checked against a schema.

## Owner's standing order (23 December 2026)

Work through this without asking for approval. Decide by the rules in `CLAUDE.md`, write every decision that would normally be a question into `CONTENT-NOTES.md` under "Decisions made without the owner", and publish each batch as soon as it passes the checks:

1. Finish all remaining audit batches.
2. Trace the 63 earlier-audited countries under "no source, no claim" (remove what can't be traced).
3. Write the new countries of the next two regions, East Africa and then Southern Africa, with the full process (source first, audit, validator at 0 errors).

Stop and ask only if something could cause real damage (deleting data, breaking the app, a change that can't be undone). At the end, send the owner one summary of everything.

## Build plan (from the spec) and progress

| Phase | What | Status |
|---|---|---|
| 1 | Skeleton: setup, offline, tabs, theme, fonts, deploy | Done |
| 2 | Data format, validator, sample countries | Done |
| 3 | Maps | Done |
| 4 | Country page | Done |
| 5 | Read screens: list by region / A–Z, random, search, favourites, swipe | Done |
| 6 | World Map tab: zoomable map, names and capitals toggles | Done |
| 7 | Quiz Yourself: flip cards, 15 question types, Mixed mode, Flag Gallery, scope picker | Done |
| 8 | Content, country by country, in batches by region | **In progress: 18 of 197 full pages** |
| 9 | Polish: performance, offline test, design pass, "Coming soon" tile | Not started |

**Full country pages written so far (18):**
- Northern Europe: Denmark, Estonia, Finland, Iceland, Ireland, Latvia, Lithuania, Norway, Sweden, United Kingdom
- Western Europe: Austria, Belgium, France, Germany, Netherlands, Switzerland
- Samples: Georgia, Japan

**Next:** Luxembourg, Liechtenstein and Monaco, which finish Western Europe. Then the rest of Europe, followed by Caucasus & Central Asia → Middle East → East & South Asia → Southeast Asia & Oceania → Africa → the Americas.

Countries without a full page yet still have a **short page**: flag, names, official name, map, capital(s), region, government and territories.

## What a country page contains

- **Top of the page:**
  - Flag and English name.
  - Own-language name(s) with a speaker button, then the Russian name.
  - **Official name**: English, own language(s) with sound and sound-spelling, Russian.
  - Mini map, a one-line hook, and quick facts (capital, population, area, region).
- **Topics,** shown as one long page with a jump bar, or as tabs (the owner can switch):
  - Name & pronunciation
  - Map (world / zoom / neighbours)
  - Capital & 3 biggest cities
  - Borders
  - Territories
  - Government
  - History (2–5 dates)
  - Flag & coat of arms
  - Currency (banknotes)
  - Key numbers
  - Economy
  - People & religion
  - Nature (highest peak, longest river, largest lake)
  - Culture: 3 each of artists, writers, composers, film directors and historical figures, with portraits and paintings
  - 10 wonders (with a map)
  - 3 national dishes
  - Extras
  - Sources
- **"Read more" panel:** tapping a city, person or wonder opens a panel that slides over the page.
- **Picture viewer:** full screen with pinch-zoom.

## Owner's content rules

- Under the country name: original-language name(s) first, then Russian. Never repeat the English name.
- Every foreign word (cities, people, wonders, dishes, nature, anthem, currency) gets simple English and Russian sound-spelling, with the stress marked, plus a speaker button.
- Cities: the capital plus the 3 biggest cities not counting the capital. Countries with several capitals show all of them.
- Three national dishes. Culture includes 3 film directors.
- Neutral wording for disputed places.
- Office holders (presidents, prime ministers, monarchs) are always checked on the web, never taken from memory.
- Wrong facts are traced to their cause and fixed for all countries, not just the one where they were noticed.

## Recently finished (December 2026)

- **Government section for all 197 countries:**
  - System and who really holds power.
  - Up to 3 leaders, each with their powers and a small portrait.
  - Checked December 2026, with some countries to re-check in January 2027.
- **Territories:** places with their own name (French Guiana, Greenland, Hong Kong…) appear on the maps with a card and are listed on their owner's page.
- **Sound files for every foreign word:**
  - A real person's recording from Wikimedia Commons / Lingua Libre where one exists (about 210 words).
  - Otherwise a Microsoft computer voice.
  - Credits shown under Sources.
  - Japanese words use a kana reading so they're said correctly (Naruhito, not "Tokujin").
- **Official names for all 197 countries,** with sounds. Examples: Kingdom of Sweden / Konungariket Sverige / Королевство Швеция.
- **Groundwork for territory pages:**
  - Territories will later become full pages in the same format as countries. This comes after all countries are done.
  - The data format already accepts `type`, `parent`, `status` and `relationshipType`.
  - The page already opens such a file and hides empty sections.

## Decisions already made

- **Pictures:**
  - Free-licence pictures from Wikimedia Commons, stored small: about 3.5 MB per country, to fit all 197 within GitHub Pages' 1 GB.
  - The owner can supply pictures (such as banknotes) when no free one exists.
- **Offline:** the app, data, maps and flags are stored on the phone at install. Other pictures and sounds are stored the first time they're viewed or played.
- **Fonts:** Inter for the interface, Literata for headings (Literata has Cyrillic).
- **Pages and settings:**
  - Hash URLs, e.g. `#/countries/country/NOR`.
  - Favourites and settings are remembered on the device.
- **Content writers:** Phase 8 country pages are drafted by helper agents, one country each (Claude Sonnet up to Central Africa; since then the model set by "Helper model" in CLAUDE.md). The lead (Claude Opus) reviews them, checks every picture, and runs a validator that must show 0 errors.
- **No source, no claim (owner's first rule, 23 Dec 2026):** every fact comes from a page that was opened and read, recorded in `dev/sources/`. The validator reports any fact without one; countries from before the rule are traced in their audits (`dev/sources/_backlog.json` lists those still open).
- **Order of the audits (owner, 23 Dec 2026):**
  1. Audit the remaining finished countries, lesser-known ones first and well-known ones last. Each audit checks for errors and traces every fact in one pass.
  2. Then **trace the 63 countries audited before the rule** (test audit and batches 1–8). Anything that can't be traced to a source is removed.
  3. Then the new countries (East Africa first), source first. `dev/sources/_backlog.json` lists what is still untraced; the work is done when it is empty.
- **Doubtful facts:** written down in `CONTENT-NOTES.md` in the repository.

## Open questions and things to check later

- **Afghanistan's official name:** currently "Islamic Emirate of Afghanistan", the name the current government uses. The UN still uses "Islamic Republic of Afghanistan". The owner may prefer the UN form.
- **January 2027: re-check governments** of Spain, Serbia, New Zealand, Dominica, Indonesia, Gambia, Cape Verde, Israel, Venezuela, Belgium and São Tomé.
- **Official names not yet checked against a source** (rare-language forms written from memory): Nigeria in Hausa, Senegal in Wolof, Comoros in Comorian, and some Pacific languages.
- **About 50 words have no sound,** because neither a recording nor a computer voice exists for their language (for example Dzongkha, Armenian, Shona). Their speaker button appears only if the phone has a voice for that language.
- **Storage:** media is about 79 MB for 18 full countries plus government portraits for all 197. Keep watching the total during Phase 8.

## Ideas for after the countries

- Territories as full pages (groundwork done).
- More categories on the Home screen (Phase 9 adds a "Coming soon" tile).
