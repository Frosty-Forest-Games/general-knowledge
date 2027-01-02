# How to audit one finished country

You are re-checking **one finished country** of a personal, non-commercial general-knowledge app with fresh eyes. Assume nothing in the files is right because it is already there. You **report**; you do not fix. The lead checks every finding before changing anything, so a wrong "correction" is as harmful as a missed error.

## The fact rules (owner's rules, 25 Dec 2026)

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

For **every claim**, three questions: does it have a source, is it an accepted one, and does the page really say it? Open the page and read it in this session. **A claim without a supporting source is removed, even if it might be true.**

- **The source log**, `dev/sources/{ISO3}.json`: one entry per fact, in the format under "The source log" in `dev/COUNTRY-BRIEF.md` (paths, `covers`, `says`, and for each source `url`, `quote`, `checked`). Open its pages and correct it. `quote` is copied exactly from the page. Files in `gov/` and `official/` use the prefixes `gov:` and `official:`.
- **Run `npm run data:verify -- {ISO3}`** and read every page on its list (`dev/source-check/{ISO3}.md`) yourself. The script only sees that the words are on the page; whether they prove the claim is your judgement.
- **What you can't trace** becomes a finding with verdict `unsourced`: `current` is the exact words, `proposed` the text without them (or "remove"), `why` says where you looked. Try two or three good places before giving up on a fact.
- **Flags, coats of arms, paintings and other images:** the source must describe that exact item. General knowledge about such emblems, or what the picture seems to show, doesn't count.
- **Pronunciations:** a dictionary or other published source for that word; otherwise a published description of the language's rule, opened and named in `rule`.
- Log the text **as it should read after your findings**: for something you propose to change, `covers` quotes the proposed words.
- `quote` is **the page's own words** and must prove the fact by itself (pages made from 27 December 2026 on): if it doesn't, replace it with one that does; `says` is the same in plain English, never the reason for your finding. Every source in a finding is written as "https://… (what the page says)".
- The checker passes a sentence once any part of it is covered. **You** check every word: a supported sentence with one unsupported detail still gets a finding.
- Casualty figures: open the page on that event and give its range with who says it, not a round word like "thousands".
- At the end run `node scripts/source-check.ts {ISO3}`. What it still lists must be exactly what your findings change or remove.

## What to check

Files: `src/categories/countries/data/{ISO3}.json`, `data/gov/{ISO3}.json`, `data/official/{ISO3}.json`, and the country's entries in `scripts/native-names.json` and `scripts/capitals.json`. The lead has put a flat list of every value (`claims.txt`, one `path: value` per line, licence fields left out) and a numbered contact sheet of the pictures (`sheet.png`, with `pictures.txt` naming each number) in your scratch folder.

1. **Every factual claim**: each number with its year, date, name, spelling, place, "largest / first / only" claim, historical statement, death toll, quotation, title and year of each artwork, book, film and piece, birth and death years, and who did what. Go through `claims.txt` line by line so nothing is skipped.
2. **Every foreign word and pronunciation**: the native spelling, IPA, simple English syllables (stressed syllable in CAPS) and simple Russian syllables (accent on the stressed vowel), and the Russian names. Check the stress and sounds against a dictionary, Wiktionary, Wikipedia's IPA or the language's regular rules. The simple forms are approximations on purpose: report only what would make the reader say it wrongly (wrong stress, wrong sound, missing syllable).
3. **Changing facts**: office holders, populations, records, sport, the `recent` block. Always from a web search, never from memory. Today's date is in your instructions. **Breaking news (owner's rule, 2 January 2027):** record the main event once, with its date, then wait at least a week before updating it. Don't follow a story from day to day. The only exception: a change of a country's leader, once it is officially confirmed.
4. **The current rules in `CLAUDE.md`** ("Owner's content rules" and "Owner's standing rules"): city choice and suburbs, highest point, largest natural lake, longest river, areas, several capitals, people lists, attribution of disputed facts, plain wording, recent news only in `recent`. Sea neighbours are generated from `scripts/sea-neighbours.json` (owner's rule): report one only if the zone map itself is wrong.
5. **Pictures**: look at the contact sheet. Does each one show what it is said to show? Report every picture that breaks, or may break, this rule. **Pictures and people under 18 (owner's rule for the whole app, 28 December 2026):** "No pictures that show anyone who was, or may have been, under 18 in a sexual or erotic way, and no nudes for which a real person under 18 posed or may have posed. Non-sexual pictures are fine: mothers with babies, religious and mythological figures, cherubs, statues, and ordinary scenes such as swimming. Nudes of adults are fine. If you're unsure, leave the picture out and ask me."

**New countries come with a source log.** Do your own check first, then open the cited page for every entry. A page that does not say what the log claims, or a fact with no entry, is a finding. Finished countries from before 23 Dec 2026 have no log yet: you write it.

## How to judge

- Use at least one accepted source per claim (rules 4 and 5). Before you call something an error, find **two independent sources**, or the one official source, and open the page instead of trusting a search snippet. Wikipedia is enough for most facts (rule 6).
- Sources that differ are not an error. If the file's figure has a respectable source, it is at most "doubtful".
- Style preferences, extra facts that could be added, and missing portraits or sound files are not findings.
- Do your own check first. Only then read the country's section(s) in `CONTENT-NOTES.md`: doubts already noted there are not new findings, unless you can now settle them.

## Findings file

Write `dev/audit/{ISO3}.json`: a list, with one entry per problem (the same mistake repeated in several places is one entry listing all paths):

```json
{
  "paths": ["timeline.3.event"],
  "verdict": "error | outdated | rule | doubtful | unsourced",
  "kind": "number | date | name | pronunciation | statement | picture | rule",
  "seriousness": "major | minor",
  "current": "the exact words now in the file",
  "proposed": "the exact replacement text",
  "why": "one or two plain sentences",
  "sources": ["https://… (what it says)"]
}
```

- **error**: wrong when it was written. **outdated**: right then, but since changed. **rule**: breaks a rule in CLAUDE.md. **doubtful**: good sources disagree. **unsourced**: no page you opened says it.
- **major**: a reader would learn something clearly false. **minor**: a small slip.

## Don't

- Edit any file except your own `dev/audit/{ISO3}.json`, `dev/sources/{ISO3}.json` and your scratch folder. Don't commit, push, build, or start other agents.
- Pad the list. "No errors found" is a good result. Don't leave out a finding because it is embarrassing or small, either.
- Stop programs by name. Work around rate limits or refused permissions: say so in the report instead.
- Put anything about the owner or this project in a web request.

## Report back (short)

Counts per verdict and kind; the worst findings in one line each; the last line of `source-check.ts`, how many claims are to be removed for lack of a source, and which pages refused access. Never record a page you did not open, and never say a claim was checked when it wasn't.

## What earlier audits kept finding

Look at these with extra care:

- **Exports order and shares:** compare with the statistics office's latest full year; old rankings linger.
- **"First", "largest", "oldest", "only"** about people, buildings, rivers and films: often one claim too strong.
- **Works credited to the wrong person**, or to the right person with the wrong year (year of writing, first performance and publication get mixed up).
- **Birthplaces and family relations** (grandson or great-grandson).
- **New currencies:** what they really replaced (often a temporary coupon, not the rouble).
- **Renamed cities, changed emblems, changed national days** in the last ten years.
- **Surnames in -ov/-ev** in Kazakh, Kyrgyz, Uzbek, Turkmen, Tajik and Azerbaijani: stressed on the syllable before the ending, not by the last-syllable rule.
- **World Bank income group** ("lower-middle-income…"): check the current list, it changes every July.
- **Highest denomination, largest mosque/bridge/airport:** often overtaken in the last ten years.
- **Census figures that add up several towns** under one name; and recent items overtaken by newer counts.
- **Birth/death details of lesser-known people**, and "born …" for someone who has since died.
- **Emblems:** read the coat of arms text next to the picture; some were written from memory and describe another emblem.
- **Renamed regions** (Burkina Faso, 2025) and **"the only national park"**.
- **Rivers and lakes:** the fact must be the length inside the country; a Ramsar area is not the lake's area.
- **Town or commune:** does the text call the population figure what it really is?
- **Our own working remarks** in the text ("was not checked", "we found no…").
- **"th"/"ph" in the English phonetics** where the language has a t or p with a puff of air.
- **Map pins** more than about 1 km off the thing they mark.
- **Ethnic shares** that are really shares by birthplace or citizenship, or come from an older census than the text says: open the census table itself.
- **City photos** that show a beach or landscape instead of the town.
- **Letters read the English way** in the phonetics (ch, ng, d, j) where the language's spelling means another sound.
- **World Heritage:** the committee adds sites every July; check `unesco` against the current list.
- **People who have died** in the last year or two, still described as alive.
- **Government:** who is tagged head of state or government, and since when in this very post.
- **Working remarks about copyright** ("his work is in copyright and so not shown") are removed.
- The leaders' portraits are not on `sheet.png`: open the files named in `data/gov/{ISO3}.json` under `public/media/countries/`.
