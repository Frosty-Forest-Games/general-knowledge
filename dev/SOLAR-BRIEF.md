# Brief for a Solar System page (writers and auditors)

One page = `src/categories/solar-system/data/{id}.json` (format: `src/categories/solar-system/schema.ts`) + its source log `dev/sources/solar-system/{id}.json`. Read first: `docs/Solar-System-Spec.md` (sections 3 to 7), "The fact rules" and "Owner's standing rules" in `CLAUDE.md`, and "The source log" in `dev/COUNTRY-BRIEF.md`.

## Rules that matter most

- **No source, no claim.** Open and read the page first, then write. A shorter page is better. Every value and every sentence needs an entry with the page's exact words; `node scripts/source-check.ts {id}` must end with "OK" and `npm run data:verify -- {id}` must leave nothing open.
- **Readers:** a curious adult on a phone, not an astronomer. Short plain sentences, British spelling, no jargon without an explanation, no filler, no exclamation marks. Don't repeat a fact in several sections. Never put working remarks in the text.
- **Units:** km, °C, Earth days/hours; millions written "228 million km". Numbers in texts with thousands commas.
- **Our own calculations and comparisons** ("about twice as wide as…", "6.6 would fit inside") need `calc` in the log and the word "calculated" in the visible text: a row uses `note: "calculated"`; a sentence uses "(calculated)". Prefer a published comparison: then no label is needed.
- **Theories** are described as theories, with who says so. Disputed matters are attributed.
- **Sources:** NASA fact sheets (nssdc.gsfc.nasa.gov/planetary/factsheet), science.nasa.gov, ssd.jpl.nasa.gov, ESA, JAXA, ISRO, IAU, journals, museums, Britannica, Wikipedia, major press. Only sites that `scripts/source-sites.json` accepts; propose others in your report. For figures follow Wikipedia's footnote to the original where you can. A site that refuses programs is not read another way: use another source. Wikipedia pages with the box "may incorporate text from a large language model" are not sources.
- **Diameter** = the figure of NASA's Planetary Fact Sheet, as in `data/index.json` (Mars 6,792 km at the equator; the Moon 3,475 km).
- **Names:** Russian names from Russian Wikipedia. Foreign mission names and Latin words get simple phonetics (`say`): English with the stressed syllable in CAPS, Russian with an acute accent on the same syllable, from a dictionary, IPA or a published rule (log it, with `rule` if it is a rule). Mandarin: one stress, on the last full syllable. American and European names need none.
- **Map positions** (`lat`, `lon`; east positive, −180 to 180) come from Wikipedia or Wikidata, never estimated.
- **Dates of landings** in UTC, and say so once.
- **News:** `now` holds missions under way and planned, checked on the web today (use WebSearch, then open the page), with `asOf`. The missions list holds what has happened. Give the dates to re-check in your notes.
- **"Actually…"** only really good ones, 2 to 4: both the belief (that people really believe it) and the truth need a source.
- **Pictures:** real photos by spacecraft, telescopes or astronauts, from Wikimedia Commons with a free licence (NASA ones are public domain). No artists' impressions, renderings, maps or AI pictures. Write `{"commons": "File:…", "title": "caption"}`; the caption says what it shows, which craft took it and when, and **says so if the colours aren't natural** (false colour, enhanced, mosaic, black and white where it matters). The caption is a claim: log it from the Commons page or NASA's page. Each file once per page. About 8 to 14 pictures per page plus portraits. Open each one and look at it. ESA pictures on Commons are often CC BY-SA IGO: fine.
- `npm run data:media -- {id}` downloads them; `npm run data:sheet -- {id} <file.png>` draws them all in one grid.

## Sections

`hook`: one short, surprising sentence. `keys`: 6 to 8 rows (type, diameter, distance from the Sun, day, year, temperature, moons). `size` (rows: diameter, circumference, how many fit inside Earth or how many Earths fit inside, mass compared with Earth, gravity). `distance` (from the Sun and compared with Earth's; nearest and farthest from Earth; light from the Sun; how long a real, named spacecraft took). `dayYear`. `inside.layers` from the centre outwards; `outerKm` is the layer's top measured from the centre, the last one is the surface (the mean radius); one line each. `surface`, `moons`, `rings` only if it has them, `missions` (important ones get `more` with 1 to 3 short paragraphs and perhaps a photo; the rest one line), `seeing`, `records` (1 to 3), `name` (where it comes from, what the symbol means), `actually`, `open` (2 or 3 open questions), `photos` (gallery, 6 to 10).

Leave out what makes no sense or has no source. Order missions by date.

**Compare** puts two planets' rows side by side. So every planet's `keys` has exactly these labels: Type, Diameter, Distance from the Sun, Day, Year, Temperature, Moons; and its `size.rows` has Mass and Gravity. Write the values in the same way as `data/mars.json` ("Day": from noon to noon where that is the sensible day, and say so in `note`).

**Moons:** a card only for a moon that is large or really interesting (your prompt names them). All others come from the script, never by hand: in the build file `from solar_moons import others` and `'others': others('jupiter', ['Io', …names of the cards])` (see the top of `dev/solar_moons.py`). `numbers.moons` and the key row "Moons" are the total of the same NASA/JPL table. Each card's id and names must also be in `data/index.json`, which only the lead writes: the page's check complains about that until the lead has added them, so name them in your report (id, English, Russian).

**The Sun** has the same layout with only the sections that fit (`kind: "star"`; `dayYear` is headed "How it turns", `surface` "Surface and atmosphere"). **Earth:** no comparisons with Earth; its `moons` section is a short text, the link to the Moon's page is added by the app.

**Dwarf planets** share one page, `data/dwarfs.json` (format `Dwarfs` in the schema): a short text and one small card each. `build()` works for it too (`'id': 'dwarfs'`).

## Working

- `dev/solar_build.py` writes the page and the log together, each fact beside its source: use it (its first lines explain how).
- Reading pages: your prompt names a small tool that opens a page through the project's page cache and prints the passages you search for. Quotes must be copied from what it prints: the check looks for exactly those words. **It must prove the fact by itself** (owner's rule, 27 December 2026): someone who reads only the fact and the quote must see that it is true. Not a footnote, a book title or a sentence that only mentions the subject.
- Every request outside Wikimedia uses `curl/8` or your tool's default; the app's own User-Agent goes to Wikimedia only. Never send the owner's name, email or the project's name anywhere else.
- Notes for the lead go to `dev/batch-notes/{id}.md`: doubts, choices, re-check dates.

## The audit

The auditor never wrote the page and doesn't trust the log. For **every** value and sentence: open the page the log names (or a better one) and check that it really says that, and that the stored quote proves it by itself (if not, propose a better quote); for figures and dates look at the original source. Check every picture against its Commons page (what it shows, craft, date, colour) and by looking at it. Read the page as a reader would: unclear or misleading sentences, contradictions between sections, a big fact that is missing, news that is out of date.

The auditor changes nothing: it writes `dev/audit/{id}.json`, saved after every 25 facts or so:

```json
[{ "path": "surface.text.1", "verdict": "error", "why": "the page says 21.9 km, not 21.3",
   "set": { "surface.text.1": "the whole corrected text" },
   "log": [{ "paths": ["surface.text.1"], "covers": "…", "says": "…", "sources": [{ "url": "…", "quote": "exact words", "checked": "2026-12-27" }] }] }]
```

`verdict`: error (wrong), unsourced (the source doesn't say it), outdated, misleading, rule (breaks a rule of ours), missing, doubtful (for the lead to decide). `set` holds the new value of each changed path (`null` = remove the item from its list). `log` holds **all** log entries of the changed paths, in the form of the source log; the old ones are dropped. Leave `set` out if only the log needs correcting. `node scripts/…` checks run after the lead has applied the findings with `python3 dev/solar_apply.py {id}`.
