# Art section: where the work stands

The section is in `main`; the branch `art-section` was deleted on 28 December 2026 on the owner's order (everything in it was in `main`). The folder `~/apps/general-knowledge-art` stays without a branch, because Nolde's page exists only there. Spec: `docs/art-section.md`. Brief for writers and auditors: `dev/ART-BRIEF.md`. **Merged into `main` and published on 28 December 2026 on the owner's order.**

- **Pictures and people under 18 (owner's rule for the whole app, 28 December 2026, reworded the same day; text in `CLAUDE.md`).** All pictures of the section were looked through. Replaced: Gauguin's "Nevermore" and "Two Tahitian Women" by "The Siesta" and "Still Life with Profile of Laval". Text only, without a picture (`textOnly`), confirmed by the owner: Gauguin's "Where Do We Come From?", "Ia Orana Maria" and "Arearea", Kirchner's "Bathers at Moritzburg". Brought back under the reworded rule: Cassatt's "The Child's Bath" and "The Oval Mirror", Seurat's "Bathers at Asnières". Now 536 paintings with a picture and 4 as text.
- **Phase 1, step 1, done (27 December 2026):** the section itself, and the test of large pictures: load, zoom, keep offline, open without internet, remove, back online. Passed in Chromium (computer) and in WebKit, the engine of Safari (iPhone-sized window). Not yet tried on a real iPhone: that needs an https address.
- **Step 2, done (27 December 2026):** all content of Phase 1: 30 painters, 185 paintings, 7 schools, the movement, 4 pairs of easily confused painters, 8 shared subjects. 
- **Order of the owner, 27 December 2026: finished 28 December 2026.** Parts: (1) up to 20 paintings for painters with many defining works, in both phases, starting with the Dutch: **done**, 45 added, now 230 in Phase 1; (2) better pictures for Hobbema's Singraven mills and Ruisdael's Waterfall: **done**, from the National Gallery itself; (3) Phase 2, one movement at a time, commit and push after each (table below). The Safari test program (Docker image `mcr.microsoft.com/playwright:v1.66.0-noble`) was removed after the tests of Phase 2. The owner tries the iPhone after merging: no second GitHub project.
- **How a school is made:** writers → `npm run art:media`, `data:verify`, `validate-art` → a separate auditor → the lead applies `dev/audit/{id}.json` with `python3 dev/art_apply.py {id}` → commit and push after each school. Last: the movement's page (`dutch-17th-century`) and `compare.json`.
- **Notes** (doubts, left out, look at again): `dev/ART-NOTES.md`.
- **Seeing it:** `npm run build && npx vite preview --port 4180`, then http://localhost:4180/general-knowledge/#/art (not port 4190: browsers block it).

## Schools

| School | State |
|---|---|
| delft | done, audited (26 findings with its three painters, applied) |
| haarlem | done, audited (15 findings, applied) |
| rembrandt-circle | done, audited (17 findings, applied) |
| little-dutch-masters | done, audited (27 findings, applied) |
| utrecht-caravaggisti | done, audited (24 findings, applied) |
| still-life | done, audited (26 findings, applied) |
| landscape-and-sea | done, audited (27 findings, applied) |
| movement page | done, audited (2 findings, applied) |
| comparisons (`compare.json`) | done, audited (28 findings, applied) |

## Phase 2 (movements)

**Finished 28 December 2026:** 31 painters, 310 paintings, with the Dutch 540. Tested in Chromium and in Safari's engine (large pictures, zoom, keep offline, without internet, remove; 68 pictures of Expressionism); all 657 pages opened without an error. **The owner's answers (28 December 2026):** Nolde only when the owner says so, not before 1 January 2027; "Puberty" and "Spirit of the Dead Watching" removed and replaced (still 540 paintings); the five painters stay as text pages without pictures. Next: the owner's test on the iPhone.

| Movement | State |
|---|---|
| impressionism | done, audited (9 painters, 104 paintings; 110 findings, applied) |
| japanese-prints | done, audited (3 artists, 35 works; 56 findings, applied) |
| neo-impressionism | done, audited (2 painters, 17 paintings; Pissarro belongs to both movements; 41 findings, applied) |
| post-impressionism | done, audited (4 painters, 61 paintings; 85 findings, applied) |
| fauvism | done, audited (Matisse 17, Derain 8, Vlaminck without pictures; 68 findings, applied) |
| expressionism (die-bruecke, der-blaue-reiter, vienna-expressionism) | done, audited (Munch 16, Kirchner 12, Kandinsky 11, Schiele 12, Marc 9, Macke 8; Heckel, Schmidt-Rottluff, Münter and Kokoschka without pictures). Works made after 1930 are not shown (see ART-NOTES). **Emil Nolde: his page (5 paintings, audited) must not be pushed before 1 January 2027** (protected in the EU until then); it waits in `dev/held-back/`, which git ignores, so it exists only on this computer. From that day: `python3 dev/nolde.py restore`, then `npm run art:index`, `node scripts/validate-art.ts`, commit |
| comparisons for Phase 2 (`compare.json`) | done, audited (3 pairs and 12 sets; 22 findings, applied). Derain and Vlaminck as a pair: impossible while Vlaminck is under copyright |
