# General Knowledge App — Build Spec for Claude Code

## 0. Read this first (for Claude Code)

The owner is **not a programmer**. Do the work yourself, explain what you did in plain words, and tell them exactly what to click or run when something needs their action. Work **one phase at a time** (section 9), show the result, and wait for approval before moving to the next phase.

**What we're building:** a calm, beautiful, mobile-first app for learning general knowledge. It has several **categories** (the first is **Countries**, and more come later). Each category has its own layout.

The Countries category has three parts:

| Part | What it does |
|---|---|
| **Read** | Open any country (pick from the list or get a random one) and read about it. Short facts first, tap for more. |
| **World Map** | A blank world map with only country outlines. Zoom in, tap a country, and its name appears. |
| **Quiz Yourself** | Tap-to-reveal cards. A country and a question are shown (e.g. "Malta, capital?"); the user answers in their head and taps to see the answer. **No scoring, no "knew it / didn't know" buttons, no tracking.** It's just flip, then next. |

**Keep it simple:** no points, streaks, progress tracking or spaced repetition. The app is for reading and self-checking, not a game.

**Design goal:** it should be a *pleasure* to read. That means lots of whitespace, large readable type, soft colours, smooth transitions, no clutter, and no walls of text.

**Pictures everywhere:** wherever something can be shown with a picture, show it. That includes flags, coats of arms, currency (coins/banknotes), portraits of people, paintings, photos of cities, wonders, landscapes and dishes. Pictures must have free licences (see section 10).

---

## 1. Tech choices

- **Installable web app (PWA):** one app for both iPhone and computer.
  - On iPhone, the user opens the link in Safari and taps Share → "Add to Home Screen". It then opens full-screen with its own icon, like a normal app, and works offline.
  - On a computer, it's just a website.
  - This is chosen over a native iPhone app because a native app needs a Mac, Xcode and a paid Apple developer account, and it wouldn't run on the web.
  - It can be wrapped into a real App Store app later with Capacitor if ever wanted, without rewriting it.
- **iPhone specifics:** test in Safari on iOS. Ask the user to add the app to the Home Screen, because iOS may clear storage for sites that are only used in a browser tab. Only favourites and settings are saved, so nothing important can be lost.
- **Stack:** Vite + React + TypeScript. Use CSS modules or plain CSS with variables (no heavy UI kits).
- **Maps:** `world-atlas` (Natural Earth data, public domain) + `d3-geo` to draw simple SVG outlines. Use 110m resolution for the world map and 50m for zoomed country maps.
- **Flags:** the `flag-icons` npm package (SVG, MIT licence).
- **Coats of arms:** SVGs from Wikimedia Commons. Save each file locally and record its licence and source URL in the data.
- **Pronunciation audio (v1):** the browser's built-in speech (Web Speech API), using a voice in the country's language when one is available, with a fallback to the IPA text. Leave a `audioFile` field so real recordings can be added later.
- **Paintings and music:** **public domain only**, from Wikimedia Commons or Musopen. Store the file URL, licence and attribution for each item. If no free image or clip exists, show text only. Never use copyrighted images or recordings.
- **Map zoom:** `d3-zoom` for pinch-zoom and drag on the World Map. Switch from the 110m to the 50m outlines when zoomed in, so small countries and islands look right.
- **Storage:** only settings and favourites, kept on the device (localStorage). No accounts and no server.
- **Hosting:** GitHub Pages or Netlify (free).

---

## 2. App structure

```
Home
 └── Categories grid (Countries now, more later, shown as "Coming soon")

Countries — bottom tabs:
 ├── Read
 │    ├── [ Country list ]   → by region, A–Z inside → Country page
 │    └── [ Random country ] → opens a random Country page
 ├── World Map      → blank zoomable map, tap a country to see its name
 └── Quiz Yourself  → pick a question type + region → tap-to-reveal cards
```

**Read: start screen.** Two large buttons side by side: **📋 Country list** and **🎲 Random country**. Below them is a search box (finds countries by English, Russian or native name).

**Country list:**
- Grouped by region. Each region is a header with a small map silhouette and a country count, and it can be collapsed or expanded.
- Countries are listed **alphabetically** inside each region. Each row shows the small flag, the English name and the native name in grey.
- An **"A–Z / By region"** toggle at the top switches to one flat alphabetical list of all countries with an A–Z side index for jumping.
- Regions, in this order: Northern Europe, Western Europe, Southern Europe, Eastern Europe, Caucasus, Central Asia, Middle East, South Asia, East Asia, Southeast Asia, Oceania, North Africa, West Africa, Central Africa, East Africa, Southern Africa, North America, Central America & Caribbean, South America.

**Random country:**
- Opens a random country page, with a floating **🎲 Another** button.
- Optional filter: "Random from: World / [region]".
- Avoid repeating a country until most of the others have been shown.

**On a country page:** swipe left/right for the next/previous country in the current list (or the next random one, if the page was opened as a random country). A ☆ button adds it to favourites. Favourites appear as a group at the top of the list.

**Category system:** each category is a folder with its own `data/`, page components, and its own list of quiz question types. The shared Quiz Yourself engine receives a list of cards (`prompt`, `promptImage`, `answer`, `answerImage`, `extra`) and doesn't care which category the cards come from. Adding a new category must not require changes to the engine.

---

## 3. Country page — three layers

### Layer 1 — Glance card (fits on one phone screen, no scrolling)

- Big flag
- English name, plus the Russian name (e.g. Финляндия)
- Native name in its own script (e.g. **Suomi**), with a speaker button
- Mini world map with the country highlighted. Tiny countries get a circle marker.
- 4 quick facts: **Capital · Population · Area · Continent/Region**
- **Memory hook:** one short, memorable line (e.g. "Land of a thousand lakes and saunas")

### Layer 2 — Expandable sections (accordion; collapsed by default and opened by tapping)

1. **Name & Pronunciation**
   - Native name in its original script, plus a Latin transliteration if the script isn't Latin
   - IPA
   - Simple English syllables, with the stressed syllable in CAPS (e.g. `SWOH-mee`)
   - Simple Russian syllables, with the stress marked (e.g. `СУ́О-ми`)
   - Audio button
   - If there are several official languages, show one row per language
2. **On the Map**
   - World outline with the country highlighted
   - Toggle: "Show neighbours", which zooms to the region and colours the neighbours lighter
3. **Capital & Biggest Cities**
   - Blank country outline. The capital is a ★ and the 3 biggest cities are dots, each labelled.
   - List: name (+ native name), population (city proper, with the year), one-line location ("southern coast")
   - If the capital isn't among the 3 biggest cities, show the capital plus the 3 biggest
   - Tap a city to open its Layer 3 page
4. **Borders**
   - List of land neighbours (tap one to jump to that country), plus a "Sea neighbours" line where relevant
   - Map highlight, shared with section 2
5. **Birth of the Country**
   - A small vertical timeline of 2–5 key dates: predecessor states, founding, independence (**from whom**), and the current constitution or form of state if it matters
   - National day
6. **Flag & Coat of Arms**
   - Large flag + 2–3 lines on what the colours and symbols mean
   - Large coat of arms + 2–3 lines on what's depicted and why
   - Anthem: title (native + translation). Audio only if a public-domain recording exists.
7. **Currency**
   - Name (English + native), code and symbol (e.g. Georgian lari, ლარი, GEL, ₾)
   - **Pictures:** a banknote and/or coin image if a freely licensed one exists. If none does, show a nicely designed card with the currency symbol.
   - One line on what's pictured on the notes (e.g. "Notes show Georgian poets and writers"), if notable
   - Subunit (e.g. 1 lari = 100 tetri)
8. **Key Numbers**
   - Population (with the year and source)
   - Area in km², with a friendly comparison ("≈ 5× Georgia")
   - Density
   - Official language(s), time zone(s), calling code, internet domain, side of the road people drive on
9. **Economy**
   - Top 3–5 exports, each with an icon (e.g. 🌲 timber, 📱 electronics)
   - One-line description of the economy
10. **People & Religion**
    - Religion breakdown as a simple horizontal stacked bar with percentages
    - Main ethnic groups (top 3)
11. **Nature**
    - Highest mountain (+ height), longest river, largest lake, each with a small photo
    - Climate in one line
12. **Culture & People to Know**
    - 3 artists, 3 writers, 3 composers, 3 historical figures / national heroes
    - Each one is a row with a **round portrait**, name, years and a one-line "known for". Tapping it opens Layer 3.
    - Artist rows also show a small strip of their paintings.
13. **10 Wonders of the Country**
    - The 10 most important sites in the country, its own "wonders of the world". They mix man-made and natural sites: castles, temples, monuments, statues, old towns, mountains, lakes, canyons, and so on.
    - Shown as a country outline map with 10 numbered pins, plus a list underneath. Each row has the number, a small photo, the name and a type icon (🏰 castle, ⛪ religious, 🗿 monument/statue, 🏛 ancient site, 🏙 old town, ⛰ mountain, 🌊 water, 🌲 nature).
    - Tap a pin or row to open its Layer 3 page.
    - Mark the ones that are UNESCO World Heritage Sites with a small badge.
14. **Extras**
    - National dish (photo + name + native name + one line on what it is)
    - National / most popular sport
    - One famous invention or contribution to the world

### Layer 3 — "Read more" pages

These are short, never more than about 120 words of body text.

- **City:** 1–3 photos (skyline, main sight), one paragraph (founded when, known for), its location map, and population
- **Artist:** portrait + one paragraph + up to 5 paintings (title, year), shown as a swipeable gallery that can be tapped to view full-screen
- **Writer:** portrait + one paragraph + their 2–3 key works (with a book cover or title page only if public domain)
- **Composer:** portrait + one paragraph + their key works + a short public-domain audio clip if available
- **Historical figure:** portrait (painting, statue photo or historical photo) + one paragraph on why they matter

All photos and paintings can be tapped to view full-screen with pinch-zoom.
- **Wonder (site):**
  - 1–2 freely licensed photos
  - Name + native name
  - Small country map with its location pinned, plus a one-line location ("on a cliff above the Kura river, 20 km north of Tbilisi")
  - What it is, in 3–5 sentences
  - For man-made sites: when it was built (or the period), and by whom (builder, architect, ruler or civilisation)
  - For natural sites: the key measurement (height, length, area or age)
  - UNESCO badge + year of listing, if listed
- **Dish:** one or two sentences

---

## 4. Data format

One JSON file per country: `src/categories/countries/data/{ISO3}.json` (e.g. `FIN.json`). Every number that changes over time carries a `year` field.

```json
{
  "iso2": "FI", "iso3": "FIN", "numericCode": "246",
  "names": {
    "en": "Finland",
    "ru": "Финляндия",
    "native": [
      { "lang": "fi", "script": "Suomi", "latin": "Suomi",
        "ipa": "ˈsuo̯mi", "simpleEn": "SWOH-mee", "simpleRu": "СУ́О-ми",
        "audioFile": null },
      { "lang": "sv", "script": "Finland", "latin": "Finland",
        "ipa": "ˈfɪ̌nland", "simpleEn": "FIN-land", "simpleRu": "ФИ́Н-ланд",
        "audioFile": null }
    ]
  },
  "region": "Northern Europe", "continent": "Europe",
  "hook": "Land of a thousand lakes and saunas",
  "capital": { "name": "Helsinki", "nativeName": "Helsinki",
    "lat": 60.17, "lon": 24.94, "population": 674000, "year": 2024,
    "location": "south coast, on the Gulf of Finland",
    "about": "..." },
  "largestCities": [ { "name": "...", "nativeName": "...", "lat": 0, "lon": 0,
    "population": 0, "year": 2024, "location": "...", "about": "..." } ],
  "population": { "value": 5600000, "year": 2024, "source": "UN WPP" },
  "areaKm2": 338455,
  "borders": ["SWE", "NOR", "RUS"],
  "seaNeighbours": ["EST"],
  "timeline": [ { "date": "1917-12-06", "event": "Independence from Russia" } ],
  "nationalDay": "6 December",
  "flag": { "meaning": "..." },
  "coatOfArms": { "file": "coa/FIN.svg", "meaning": "...",
    "source": "https://commons.wikimedia.org/...", "license": "Public domain" },
  "anthem": { "native": "Maamme", "en": "Our Land", "audio": null },
  "currency": { "name": "Euro", "nativeName": "euro", "code": "EUR", "symbol": "€",
    "subunit": "1 euro = 100 cents", "notesFeature": null,
    "media": [ { "type": "image", "kind": "banknote", "url": "...", "license": "...", "source": "..." } ] },
  "languages": ["Finnish", "Swedish"],
  "timeZones": ["UTC+2"], "callingCode": "+358", "tld": ".fi", "drivingSide": "right",
  "exports": [ { "item": "Paper & pulp", "icon": "📄" } ],
  "economySummary": "...",
  "religion": [ { "name": "Lutheran Christian", "percent": 63 } ],
  "religionYear": 2023,
  "ethnicGroups": ["Finns", "Swedish-speaking Finns", "..."],
  "nature": { "highestPeak": { "name": "Halti", "heightM": 1324, "image": null },
    "longestRiver": { "name": "...", "image": null },
    "largestLake": { "name": "Saimaa", "image": null }, "climate": "..." },
  "people": {
    "artists":   [ { "name": "...", "years": "1865–1931", "knownFor": "...", "about": "...",
                     "portrait": { "url": "...", "license": "Public domain", "source": "..." },
                     "media": [ { "type": "image", "url": "...", "title": "...", "year": 1900,
                                  "license": "Public domain", "source": "..." } ] } ],
    "writers":   [],
    "composers": [],
    "historical":[]
  },
  "wonders": [
    { "rank": 1, "name": "Suomenlinna", "nativeName": "Suomenlinna",
      "type": "fortress", "natural": false,
      "lat": 60.145, "lon": 24.988,
      "location": "on islands at the entrance to Helsinki harbour",
      "about": "3–5 sentences: what it is and why it matters.",
      "built": "1748 onwards", "builtBy": "Swedish Crown, designed by Augustin Ehrensvärd",
      "keyFact": null,
      "unesco": { "listed": true, "year": 1991 },
      "media": [ { "type": "image", "url": "...", "license": "CC BY-SA 4.0",
                   "author": "...", "source": "..." } ] }
  ],
  "extras": { "nationalDish": { "name": "...", "nativeName": "...", "about": "..." },
    "sport": "...", "contribution": "..." }
}
```

Also create:

- `countries/index.json` with the list of all countries (iso3, English name, region) for fast loading.
- `scripts/validate-data.ts`, which checks every file against the schema. It should report missing fields, borders that don't point back to each other (if A borders B, B must border A), cities without coordinates, and media without a licence. Run it after every content batch.

**Country list:** the 193 UN members + Vatican City + Palestine. Add a setting, "Include partially recognised states", for Taiwan and Kosovo (off by default).

---

## 5. Maps

- **Small world map (on country pages):** a flat, simple projection (Natural Earth or Robinson). Countries are drawn in a light neutral colour with thin borders; the selected country gets the accent colour. There are no labels, rivers or terrain.
- **Small countries** (below an area threshold) get a highlighted circle around them so they're visible.
- **Neighbours view:** zoom to the country's bounding box plus some padding. The selected country uses the accent colour, neighbours a lighter tint, and everything else stays neutral.
- **Country outline map:** only the selected country's shape, centred, with the capital ★, city dots and wonder pins.
- Overseas territories should not wreck the zoom (e.g. France should zoom to Europe, not include French Guiana). Handle this with a per-country "main bounding box" override.
- Maps must be fast and light: SVG only, built once and cached.

---

## 6. World Map (separate tab)

A tool for learning where every country is.

- A **blank world map** showing only country outlines, all in the same neutral colour, with no names, labels or other details.
- **Pinch to zoom and drag to move**, smoothly. Double-tap zooms in. A "Reset" button returns to the whole world.
- **Tap a country:** it lights up in the accent colour, and a small label appears with its flag, its English name and its native name. Tap the label to open that country's page. Tap the sea or another country to change the selection.
- **Tiny countries and islands:** when zoomed out, show small tappable dots for countries too small to tap (Vatican, Monaco, Singapore, Pacific islands). Make each tap area at least 30px even if the shape is smaller.
- **Optional toggles** (small buttons in a corner):
  - **Region focus:** zoom straight to a region (Europe, Caucasus, West Africa, etc.).
  - **Show all names:** labels on every country, for when the user just wants to look. Off by default.
  - **Capitals:** show capital dots, with the capital's name appearing on tap.
- Use the 110m outlines when zoomed out and switch to 50m when zoomed in.

---

## 7. Quiz Yourself — tap to reveal

There is **no typing, no scoring and no tracking**. The user answers in their head, then taps to check.

1. The user picks a **question type** and a **scope**: World / a region / favourites.
2. A card shows the **prompt**, e.g. "🇲🇹 Malta — capital?"
3. The user thinks of the answer, then **taps the card** and it flips with a gentle animation.
4. The back shows the answer, large (e.g. **Valletta**), plus a picture and one useful extra line where it fits (a photo of the city, the native name, the flag's meaning).
5. **Swipe or tap "Next"** for the next card. Cards come in shuffled order without repeats until the whole set has been shown.
6. A **"Mixed"** option shuffles all question types together.

**Question types:**

| Prompt → Answer |
|---|
| Country → Capital |
| Capital → Country |
| Flag → Country |
| Coat of arms → Country |
| Highlighted on world map → Country |
| Native name → Country (with pronunciation on the back) |
| Country → Native name + pronunciation |
| Country → Neighbours |
| City dot on outline map → City name |
| Country → Currency (banknote picture on the back) |
| Country → Main exports |
| Portrait + name → Country |
| Painting → Artist + country |
| Wonder photo → Name of the site + country |
| Pin on country map → Which wonder it is |

**Flag Gallery:** a calm extra mode. It shows a full-screen flag or coat of arms with the name hidden until tapped, and the user swipes to the next one.

*Later (not now):* a typed-answer test mode can be added as a separate phase if the owner asks for it.

---

## 8. Design guidelines

- **Mobile first.** Everything must work with one thumb, and tap targets must be at least 44px.
- **Type:** one clean sans-serif (e.g. Inter) for the interface and an elegant serif for country names and headings. Body text is at least 17px on mobile.
- **Colours:** a soft off-white background, near-black text and one accent colour. Dark mode follows the system setting.
- **Motion:** gentle card flips, accordions that open smoothly, and no bouncing or flashing.
- **Brevity:** Layer 1 facts are one line each, Layer 2 items are at most 3 lines, and Layer 3 is at most about 120 words.
- **Pictures:** use them generously but neatly, with rounded corners, consistent sizes and lazy loading so pages stay fast. Every image can be tapped to open full-screen.
- **Numbers:** human-friendly ("5.6 million", "338,000 km²"), with the year shown small and grey.
- **Navigation:** a bottom tab bar with **Read · World Map · Quiz Yourself**.
- Respect safe areas (iPhone notch) and support landscape on tablets.

---

## 9. Build order

Finish each phase, show it to the owner, and get a "yes" before starting the next.

**Phase 1 — Skeleton**
Project setup, PWA manifest + offline support, bottom tabs, Home with the Countries tile, theme (light/dark), fonts. Deploy to GitHub Pages so the owner can open it on their iPhone right away.

**Phase 2 — Data foundation**
Write the schema and the validation script. Fill in **3 sample countries completely, with all pictures**: Finland, Georgia, Japan. These cover a Latin script, a non-Latin alphabet and multiple writing systems.

**Phase 3 — Maps**
Small world map with highlighting, neighbours view, country outline with city dots and wonder pins, and the small-country circle marker.

**Phase 4 — Country page**
Layer 1 glance card → Layer 2 accordion sections → Layer 3 detail pages. Include flags, coats of arms, currency, portraits, galleries, the full-screen image viewer and speech-synthesis pronunciation. Test with the 3 sample countries.

**Phase 5 — Read screens**
Start screen (Country list / Random country / search), the list by region with A–Z inside, the A–Z toggle, random with "Another", favourites, and swipe between countries.

**Phase 6 — World Map tab**
Blank zoomable map, tap to show the name, tiny-country dots, region focus, and the "show all names" and capitals toggles.

**Phase 7 — Quiz Yourself**
Tap-to-reveal engine, all question types, scope picker, Mixed mode, Flag Gallery.

**Phase 8 — Content, in batches by region**
Order: Europe → Caucasus & Central Asia → Middle East → East & South Asia → Southeast Asia & Oceania → Africa (north, west, east, south) → the Americas.
After each batch: run the validator, do the accuracy check (section 10), and let the owner review a few countries.

**Phase 9 — Polish**
Performance check (fast start on an iPhone, even with many pictures), offline test, final design pass, and a "Coming soon" tile for future categories.

---

## 10. Content accuracy rules

- Use reliable sources: UN (population), World Bank / CIA World Factbook (area, exports, religion), national statistics offices (cities), and Wikipedia for cross-checking.
- Every changing number gets a `year`. When sources disagree, pick the most recent official figure.
- **Pronunciation:** IPA must follow standard dictionary forms. The simple English and Russian syllables must match the IPA and always mark the stress.
- Write neutrally about disputed borders and territories (e.g. "claimed by…", "administered by…").
- People lists should be the names most commonly considered nationally important, not obscure picks. Keep a mix of eras, and include women where the list allows.
- **Media:** public domain or a clear free licence only, with the licence and source saved. If in doubt, leave it out.
  - Paintings and music: public domain only.
  - Photos (wonders, cities, nature, dishes, statues): free licences (CC0, CC BY, CC BY-SA) are fine. Show the author + licence in small text under the photo or in the full-screen view.
  - Portraits: prefer public-domain paintings or historical photos. For modern people, use only freely licensed photos; if there are none, show initials in a circle.
  - Currency: banknote and coin images only where the licence allows (many countries' banknote designs are copyrighted). Otherwise show the designed symbol card.
  - Download images into the project (resized to sensible sizes, WebP) rather than linking to outside sites, so the app works offline.
- **Wonders:** pick the 10 sites a well-travelled, educated person would most expect, mixing natural and man-made where the country has both. Small countries may have fewer than 10; never pad the list with minor sites.
- At the end of each batch, list anything uncertain in `CONTENT-NOTES.md` so the owner can check it.

---

## 11. Future categories (don't build yet; just keep the structure ready for them)

Planets & space · World records (mountains, rivers, deserts, lakes) · Historical empires · Art movements · Inventions · The human body · Chemical elements.
