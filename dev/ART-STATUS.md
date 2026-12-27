# Art section: where the work stands

Branch `art-section`, worktree `~/apps/general-knowledge-art` (beside `general-knowledge`, where another session may be working: never change anything there). Spec: `docs/art-section.md`. Brief for writers and auditors: `dev/ART-BRIEF.md`. **Don't merge into `main` and don't publish** until the owner says so.

- **Phase 1, step 1, done (27 December 2026):** the section itself, and the test of large pictures: load, zoom, keep offline, open without internet, remove, back online. Passed in Chromium (computer) and in WebKit, the engine of Safari (iPhone-sized window). Not yet tried on a real iPhone: that needs an https address.
- **Then:** content school by school: writers → `npm run art:media`, `data:verify`, `validate-art` → a separate auditor → the lead applies `dev/audit/{id}.json` with `python3 dev/art_apply.py {id}` → commit and push after each school. Last: the movement's page (`dutch-17th-century`) and `compare.json`.
- **Notes** (doubts, left out, look at again): `dev/ART-NOTES.md`.
- **Seeing it:** `npm run build && npx vite preview --port 4180`, then http://localhost:4180/general-knowledge/#/art (not port 4190: browsers block it).

## Schools

| School | State |
|---|---|
| delft | written; audit running |
| haarlem | written; audit running |
| rembrandt-circle | done, audited (17 findings, applied) |
| little-dutch-masters | done, audited (27 findings, applied) |
| utrecht-caravaggisti | written; audit running |
| still-life | written; audit running |
| landscape-and-sea | done, audited (27 findings, applied) |
| movement page | written, not audited |
| comparisons (`compare.json`) | written, audit running |
