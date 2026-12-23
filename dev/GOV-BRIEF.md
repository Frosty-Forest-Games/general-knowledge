# How to write government files (one batch of countries)

You write `src/categories/countries/data/gov/{ISO3}.json` for each country in your batch, for a personal, non-commercial learning app. The owner reads English and Russian and is not a programmer. **Accuracy matters most**: a wrong office holder is the worst possible mistake.

## Read first (only these)

1. `src/categories/countries/schema.ts`: the `Government` and `Native` parts at the end and middle (search for `const Leader`).
2. The three finished examples: `src/categories/countries/data/gov/GBR.json`, `FRA.json`, `JPN.json`. Match their length, tone and wording style.
3. Your countries' entries in the starting list `<scratchpad>/gov/drafts.json` (Wikidata's form of government, heads of state and government with Russian names, picture files and licences). **Wikidata is often out of date**: use it only as a starting point.

## For each country

1. **Check who holds office today** with one web search, for example `"{country} president prime minister December 2026"`. Elections, coups, resignations and deaths happen; trust recent news and official sites over Wikidata. If sources disagree or the situation is unclear, say so neutrally in the text and note it.
2. **Choose 1–3 leaders**: the head of state, the head of government, and the person who really holds power if that is someone else (Iran's Supreme Leader; the Communist Party's General Secretary in China, Vietnam, Laos; North Korea's leader). Order them as the country ranks them (head of state first). Set `headOf` ("state", "government", "both") and `main: true` on the one who holds most power; leave `main` out for all of them where power is truly shared (Switzerland's Federal Council, Bosnia's presidency).
   - `headOf` shows as a "Head of state" / "Head of government" label, so only the real holder gets it. A governor-general, a vice president, a deputy, a party or council chair, or a prime minister under a president who heads the government gets none. The validator allows two holders only for Andorra, Bosnia, San Marino and Nicaragua.
   - Commonwealth realms (Canada, Australia, New Zealand, Jamaica and others): King Charles III is head of state ("King", note that he is shared with the UK and represented by a Governor-General); add the Governor-General only if there is room after the Prime Minister, who is `main`.
   - Collective or rotating heads (Switzerland, San Marino, Bosnia and Herzegovina, Andorra's co-princes): explain the arrangement in `summary`; list the current holders.
   - Military rule, transitional or rival governments (Myanmar, Afghanistan, Sudan, Libya, Haiti and others): describe neutrally who is in control ("de facto", "transitional", "recognised by…") without taking sides.
3. **Write**: `system` (a few words, e.g. "Federal parliamentary republic", "Absolute monarchy"), `summary` (2–3 sentences, at most ~60 words: who holds real power and how), and per leader `role`, `name` (usual English spelling), `ru` (the usual Russian spelling: check it, Wikidata's Russian label is a start), `since` ("Month Year"), `power` (one or two short sentences, at most ~30 words). `checked`: "December 2026". `sources`: the 1–3 URLs you actually used.
4. **`native`** only when the name is not English: `text` in its own script (add `latin` for non-Latin scripts), `simpleEn` with the stressed syllable in CAPS ("ma-KROHN"), `simpleRu` with the combining acute accent U+0301 on the stressed vowel of each word ("ма-кро́н"). The validator rejects Russian phonetics without it.
5. **Portrait**: `{ "commons": "File:…" }` only. Use the starting list's picture if its licence is free (Public domain, PD, CC0, CC BY, CC BY-SA, Attribution, OGL); it must show that person, alone, fairly recently. If it is missing or not free, try once: `npm run -s data:lookup -- "Category:{Name}"` or `"File:…"` to find and check another. Otherwise `"portrait": null` (the app shows initials).

## Rules

- Neutral, calm, factual wording, as in the examples. No opinions, no praise or criticism.
- Don't guess. If you can't confirm who holds an office today, write what you can confirm and note the doubt.
- Touch only `data/gov/` files of your own countries and your notes file. Don't run `data:media` (the lead downloads all portraits at the end), `data:index`, git, or a dev server.
- Wikimedia limits automated requests: run lookups one at a time.
- Check your files: `npm run -s data:check 2>&1 | grep "gov:" | grep -v "not downloaded"` should print nothing for your countries.

## Report back (short)

Write `dev/batch-notes/gov-{your batch name}.md`: one bullet per doubt (recent or disputed changes, unclear powers, a portrait you couldn't find, a Russian spelling you're unsure of). Then reply with: countries done, any not done, and the notes file path.


**No source, no claim: the first rule in `CLAUDE.md` (owner's rule, 23 Dec 2026).** Open and read the source for each fact before writing it, and record it in `dev/sources/{ISO3}.json` (format: "The source log" in `dev/COUNTRY-BRIEF.md`; paths start with `gov:`). What has no source is left out, never filled in from memory or guessed. Pronunciations come from a dictionary or other published source; where none exists, from a published description of the language's rule.
