# General Knowledge app: where development stands (2 January 2027)

The handover file: a new chat reads this first, then `CLAUDE.md`. The owner is not a programmer: explain things in plain words. Keep this file up to date after every batch.

## What the app is

A calm, mobile-first app for learning general knowledge, with four categories: **Countries** (all 197: 193 UN members, 2 observers, Kosovo and Taiwan), **Solar System** (started on 27 December 2026), **Art** and **Timeline** (both 28 December 2026). It is a PWA: it installs on an iPhone home screen and works offline.

- Live app: https://frosty-forest-games.github.io/general-knowledge/
- Hosting: GitHub Pages (public repository). Each push to `main` publishes automatically.
- Personal, non-commercial use. Interface in English. Every foreign word also gets Russian sound-spelling, and Russian names are shown, because the owner reads Russian.
- Built with Vite, React and TypeScript. Country data is in JSON files checked against a schema.

## START HERE: where the work stands (2 January 2027)

**The owner's order of 2 January 2027 (all four chosen from a list, one after another, smallest first; the 1880s and the Solar System's step 1 are approved with it):**

1. Art: publish Emil Nolde's page. **Done** (2 January 2027).
   The folder `~/apps/general-knowledge-art` is no longer needed; ask the owner before deleting it.
2. Countries: the items of the dated re-check list that were due. **Done** (2 January 2027): 52 countries looked at, 37 pages changed (brief: `dev/lead-tools/january.txt`). Big events of these days: the US strike on Havana (28 December) and the new US and Israeli attack on Iran (2 January): look at them again on 9 January, not before (the owner's rule on breaking news, `CLAUDE.md`).
3. Solar System: step 2 of `docs/Solar-System-Spec.md`. **Done** (2 January 2027): Mercury, Venus, Earth, Jupiter, Saturn, Uranus, Neptune, the Sun, the dwarf planets and Compare. The whole spec is now built. Instructions used: `dev/lead-tools/solar-writer.txt`, `solar-auditor.txt`; doubts and dates to re-check: `CONTENT-NOTES.md`.
4. Timeline: the 1890s. **PAUSED by the owner on 2 January 2027, in the middle of the writing; go on when the owner says so.** About 190 items are drafted (1890, 1892, 1894, 1896 and 1898 mostly; 1891 and 1893 begun; 1895, 1897 and 1899 not started), none of them checked. They are in `~/apps/general-knowledge-timeline` (branch `timeline`, a local commit, not pushed); nothing of them is published. Exact state and how to go on: `dev/lead-tools/paused-1890s/README.md`. Stop after the decade and report.

**Third category, Art (spec: `docs/art-section.md`, state: `dev/ART-STATUS.md`, doubts: `dev/ART-NOTES.md`): phases 1 and 2 are done and were merged into `main` on 28 December 2026 on the owner's order.** 61 artists, 540 paintings (7 of them as text without a picture): the Dutch 17th century, and Impressionism to Expressionism with the Japanese prints. The owner now tests it on the iPhone. The whole site is about 640 MB of GitHub Pages' 1 GB.

- **Emil Nolde's page** was held back until 1 January 2027 (copyright in the EU) and published on 2 January 2027.
- **Answered by the owner (28 December 2026), done:** Munch's "Puberty" and Gauguin's "Spirit of the Dead Watching" are removed and replaced by "Moonlight" and "Riders on the Beach". The five painters without free pictures stay as text pages. Hiroshige is pronounced the same on the Japan page as in Art.
- **Pictures and people under 18 (owner's rule for the whole app, 28 December 2026, reworded the same day; text in `CLAUDE.md`).** Every picture with people or places was looked through. In the end 14 pictures on country pages were replaced and 7 left out, 2 Gauguins replaced and 4 paintings made text only (`textOnly`); 16 pictures taken out under the first, stricter wording are back (lists: `CONTENT-NOTES.md`, `dev/ART-NOTES.md`). The four country pictures left out as unsure stay out (owner, 28 December 2026).
- **San Marino's anthem is back** (CC BY 3.0, source named; allowed by the owner for this one).
- **Photo credits checked in all sections (28 December 2026):** `npm run data:credits` compares all 7,669 pictures and sounds with their Commons pages; 467 credits were corrected. The rules are in `scripts/commons-credit.ts` and used by every script that fetches pictures; answers found by reading a page are in `scripts/credits-checked.json`. Run it with every batch.

**Fourth category, Timeline (spec: `docs/TIMELINE_SPEC.md`, state, gaps and doubts: `docs/TIMELINE_PROGRESS.md`): the first step, the 1880s, was corrected as the owner asked and merged into `main` on 28 December 2026 on the owner's order.** The owner now tries it on the iPhone. The 1890s were approved on 2 January 2027; the 1900s only after a new approval. How it works: "Timeline" in `CLAUDE.md`; brief for helpers: `dev/TIMELINE-BRIEF.md`. Its worktree is `~/apps/general-knowledge-timeline` (branch `timeline`): bring in `main` before working there again. After changing sources run `node scripts/build-sources.ts` and restart the test server.

**Second category, Solar System (spec: `docs/Solar-System-Spec.md`): steps 1 and 2 are done and published.** Nothing is half-done.

- **Step 1 contains:** the category on the home screen, its main screen (zoomable picture with the views Order and True size, and a list), the page layout, and two complete pages: Mars (with Phobos and Deimos) and the Moon. Step 2 added everything else.
- **How it works:** "Solar System" in `CLAUDE.md`. Brief for writers and auditors: `dev/SOLAR-BRIEF.md`. A writer builds a page with `dev/solar_build.py`; the lead applies the audit with `python3 dev/solar_apply.py {id}` (never rebuild a page after its audit: that undoes the corrections).
- **Numbers:** Mars 286 facts, 17 pictures, 25 audit findings (6 errors). The Moon 730 facts, 40 pictures, 29 findings (6 errors). Pictures of both: 3.9 MB. The whole site is 604 MB of GitHub Pages' 1 GB.
- **Tokens for step 1:** about 3.0 million newly read or written (five helpers 2.47 million, the lead 0.54 million), plus about 46 million re-read from memory (cheap).
- **After step 1 (27 December 2026):** screenshots for feedback on the layout were made for the owner, outside the project (`~/general-knowledge-screenshots`). On the owner's order the outdated sentence on the Countries start screen was removed, and Japan's weak quotes for the capital and the opening line were replaced. **New rule for all new pages: the stored quote must prove the fact by itself** (`CLAUDE.md`, fact rule 3). Older countries are not rechecked for this unless the owner asks.
- **Known trap:** `npm run build` makes a running preview server stale (the sources panel stops opening). Restart the preview before testing.
- **A question for the owner some day:** map pins may only come from Wikipedia, Wikidata or OpenStreetMap; for the Moon, NASA's own measured positions are better (see Luna 21 in `CONTENT-NOTES.md`).

**Postponed by the owner (27 December 2026): the 191 facts on territories** (`src/maps/territories.ts`) without a recorded source. "Leave them for later. Don't start on them now."

**All 197 countries** have a full page with every fact traced and are live. After the Solar System could come: territories as full pages, phase 9 (polish), and the dated re-check list at the top of `CONTENT-NOTES.md` (the first dates are in January 2027).

**The finished order of 25 December 2026, for reference:** work through these in order, without waiting for approval, publish each batch and update this file after it:

1. **Job A:** find a new accepted source for each listed fact, or remove the fact. **Done** (25 December 2026).
2. (**Done, 26 December, and the owner has been told the numbers.**) **Job B** (now approved): for each listed fact, find the supporting words on its page; if the page doesn't fully support the fact, correct it, find another accepted source, or remove it.
3. (**Done** on 27 December 2026: North America (batch 36), Central America (batches 37 and 38), and the whole Caribbean (batches 38 to 40) are published. South America: ARG BRA CHL VEN (batch 41), BOL COL ECU PER (batch 42) and GUY PRY SUR URY (batch 43). All 197 countries have a full page. Briefs: `dev/lead-tools/writer.txt` and `newaudit.txt`.) **New full pages for the 35 countries of the Americas,** same process as Southern Africa including the separate check before publishing: North America, then Central America and the Caribbean, then South America.

(Told on 26 December.) After jobs A and B: tell the owner how many tokens each really used and how many facts were confirmed, corrected and removed.

**How jobs A and B are done** (tools in `dev/lead-tools/`, git-ignored):

- **Job B is finished (26 December):** 139 countries, 6,629 facts: 5,608 confirmed, 995 corrected, 26 removed; a second look at 169 leftover entries: 107 confirmed, 61 corrected, 1 removed. Every fact on the 162 full pages now has a complete accepted source. Left without a log: 191 facts on territories (`src/maps/territories.ts`) and the government/official-name files of the short-page countries (they get theirs with their full pages).
- `node dev/lead-tools/joba.mjs` lists job A's facts; `python3 dev/lead-tools/packet.py A|B ISO …` writes the work lists (`jobin/`); the helpers' brief is `jobhelper.txt`; their decisions go to `jobout/{A|B}/ISO.json` and change nothing by themselves.
- `python3 dev/lead-tools/jobshow.py A ISO` shows the corrections and removals for the lead to read; `bash dev/lead-tools/jobdone.sh A ISO …` applies and verifies them (a `.stat` file beside each decision file keeps the counts).
- **Publishing:** `HOLD="CAN MEX" zsh dev/lead-tools/publish.sh "message"` checks and builds a copy of the project in which the countries on HOLD (being written) stay as last published, and pushes only when everything is clean. `fillpaths.py ISO` repairs entries a helper wrote without path; `aialso.py` finds links to AI-marked Wikipedia pages.
- Then `gaps.mjs --write`, `data:index` (`reindex.sh`), `data:check`, build, commit, push.

**The owner's order of 25 December 2026: the fact rules, in four parts.** The full rules are in `CLAUDE.md` ("The fact rules").

| Part | What | State |
|---|---|---|
| 1 | Eight fact rules in `CLAUDE.md` and all helper instructions | Done |
| 2 | A script that opens every link and looks for the supporting words (`npm run data:verify -- ISO3`); the validator reports every fact without a complete source | Done |
| 3 | The link button in the app that shows the sources (`src/sources/`, data made by `scripts/build-sources.ts` at every build) | Done |
| 4 | Count the facts of the existing countries whose source is missing, incomplete or not acceptable (`node dev/lead-tools/part4.mjs`) and tell the owner the numbers and the likely cost | Done; **jobs A and B both approved** (see above) |

**Turning the old source logs into the new format:** each old log only had links and our own summary. `python3 -I scripts/source_pages.py 3000` downloads the pages into `dev/page-cache/` (git-ignored, politely slow, run it again to continue); `python3 dev/lead-tools/ready.py 1` lists the countries whose pages are all there and whose log is still old; `npm run data:verify -- --fill ISO3` then finds the page's own words and writes the new log. The old logs are kept in `dev/lead-tools/old-logs/`. What is left goes to `dev/source-check/ISO3.md`. After that `node dev/lead-tools/gaps.mjs --write` stores how many facts each file still lacks (`dev/sources/_gaps.json`): the validator prints those as known gaps and everything new as an error. The numbers may only go down.

**The conversion is finished (25 December):** all 153 full pages have logs in the new format, and the app shows the sources of all of them.

### Part 4: the numbers (25 December 2026)

62,948 facts on full pages (153 finished, plus one being written). **7,891 (12.5%) have no complete source yet;** the other 87.5% do. `node dev/lead-tools/part4.mjs` counts again.

| Why | Facts |
|---|---|
| Accepted page, but the script hasn't found the supporting words on it | 6,048 |
| Part of a text, a number or a fault in the log | 661 |
| Only a site that is not accepted (elon.io for stress rules, tradingeconomics.com, worldstopexports.com, travel sites and so on), or a Wikipedia page marked as AI-written | 931 |
| CIA World Factbook used for a fact that changes | 229 |
| No source at all | 22 |

Not in these numbers: 191 facts on territories and 776 in the government and official-name files of short-page countries, all without a source log. The latter come with those countries' full pages.

A random test: in about 5 of 6 open facts whose page is accepted, the page does support the fact, only the words must be picked by reading. Among the quotes the script picked itself, about 1 in 10 covers only part of the claim.

**The owner's answer (25 December 2026), word for word:** "Yes to job A once Southern Africa is finished: find a new accepted source for each fact, or remove the fact. Work in batches and don't wait for my approval in between. When it's done, tell me how many tokens it really used, then ask me again about job B."

- **Job A** (the last three groups, about 1,180 facts): a new accepted source for each fact, or the fact is removed. Starts now, in a new session. Estimate given: 1 to 1.5 million tokens. **Add up the tokens every helper reports** (`subagent_tokens` in its closing notice) in the table below.
- **Job B** (the first two groups, about 6,700 facts: pick the supporting words on accepted pages; estimate 1.5 to 2 million): approved by the owner in the evening of 25 December 2026.

| Batch | Countries | Facts | Helper tokens |
|---|---|---|---|
| A1 | Arabic stress marks in SAU, SDN, IRQ, YEM, MAR, QAT, LBY, ARE (by script and by the lead) | 438: 430 confirmed by the published rule (Wikipedia, Halpern 2009), 8 corrected (the name Ali, now stressed the same way everywhere) | 0 |
| A2 | Wikipedia pages with the AI-text warning, 30 countries (by script) | 205 citations moved to the page's version of November 2022 | 0 |
| A3 | AUS BEL BFA BGD BTN CYP DNK DZA EGY FJI GBR GMB GNB GRC IND IRQ ISL ITA KGZ KIR LBR LKA LVA MAR MDA MKD MLI MLT MNE NLD NPL PLW PNG POL PRK PSE QAT ROU SAU SDN SEN SGP SWE TCD TGO THA TJK TKM TLS TON TUR TWN VNM (53) | 358: 243 confirmed, 107 corrected, 8 removed | 1,360,116 (four helpers) |
| A4 | the other 54 countries of job A: AFG AGO ALB ARE BEN BGR BHR BIH BLR BRN CAF CIV CMR COD COG CPV CZE FRA FSM GHA GIN HRV IRN ISR JOR KAZ KHM KWT LAO LBN LBY LIE LTU MCO MMR MRT NER NGA OMN PRT SLB SLE SMR SRB STP TUN TUV UKR UZB VAT VUT WSM XKX YEM | 416: 289 confirmed, 107 corrected, 20 removed | four helpers |
| **Job A in all** | 107 countries | **1,417: 1,167 confirmed, 222 corrected, 28 removed** (recounted fact by fact) | **3.55 million** newly read or written by the eight helpers (3,089,586 read, 456,654 written), plus 46 million re-read from memory (cheap); the lead's own share comes on top |
| B1 | bundle 5: BFA DEU LVA MNE NPL SGP | 302 confirmed, 63 corrected, 2 removed | 390,210 |
| B2 | the other 133 countries and the leftovers | 5,306 confirmed, 932 corrected, 24 removed; leftovers 107, 61, 1 | see below |
| **Job B in all** | 139 countries | **6,629: 5,608 confirmed, 995 corrected, 26 removed** | **12.54 million** newly read or written by 23 helpers (10.66 read, 1.88 written), plus 151 million re-read from memory (cheap); the lead about 0.55 million (0.57 million in job A) |


**East Africa (step 3) is complete:** batch 31 (Kenya, Tanzania, Uganda, Rwanda, Ethiopia, Burundi, Comoros, Djibouti) and batch 32 (Somalia, Eritrea, Seychelles, Mauritius, South Sudan, Madagascar).

**Southern Africa (9) is complete:** batch 33 (Botswana, Eswatini, Zambia, Zimbabwe), batch 34 (Malawi, Mozambique, Namibia, South Africa) and batch 35 (Lesotho).

**Working notes:**

- A site that refuses programs is not read through an archive copy or a mirror (26 December: El Salvador's census site; its figures now come from Spanish Wikipedia). An archive copy is fine for a page that is gone or a server that does not answer.

- When the script can't find a quote because the page only shows it after a query (a census tool), run the query, read the figure, and put `"read": "date"` on the **source** inside the log entry, not on the entry itself.
- `scripts/source-sites.json` also accepts "host/folder" as a site (for files on a shared host such as `storage.googleapis.com`).
- `dev/batch-notes/` (the helpers' raw notes; the important points are already in `CONTENT-NOTES.md`) is left uncommitted on purpose and exists only on the owner's computer.

- In a new chat the helpers cannot be resumed: start new ones, and have them use what is there (country file, `dev/sources/ISO3.json`, `dev/batch-notes/ISO3.md`, and the working files copied to `dev/lead-tools/scratch33/`, git-ignored). An audit without `dev/audit/ISO3.json` starts again.
- **After a computer restart** the scratchpad folder in `/tmp` is empty (it is kept in memory). Copy the working files back first: `rsync -a dev/lead-tools/scratch33/ <scratchpad>/`; helpers being resumed must be told if the scratchpad path has changed.
- Writer: `dev/lead-tools/writer.txt`; auditor: `dev/lead-tools/newaudit.txt`. While countries are being written, name them to `gaps.mjs --write ISO …` so that their old gap numbers stay.
- Publish in batches of 4 to 6 as soon as ready; unfinished country files, logs, pictures and `dev/batch-notes/` are not committed.

**Last published:** batch 43 (audit findings, errors in brackets: Guyana 15 (6), Paraguay 18 (3), Suriname 19 (8), Uruguay 16 (8)); before it batch 42 (audit findings, errors in brackets: Bolivia 19 (6), Colombia 21 (5), Ecuador 13 (3), Peru 18 (4)); before it batch 41 (audit findings, errors in brackets: Argentina 11 (3), Brazil 21 (10), Chile 23 (8), Venezuela 22 (7)); before it batch 40 (audit findings, errors in brackets: The Bahamas 12 (3), Saint Lucia 13 (4), Grenada 12 (4), Saint Kitts and Nevis 17 (5), Saint Vincent and the Grenadines 12 (3)); before it batch 39 (audit findings, errors in brackets: Cuba 24 (12), Trinidad and Tobago 14 (5), Barbados 14 (5), Antigua and Barbuda 13 (2), Dominica 14 (7)); before it batch 38 (audit findings, errors in brackets: Panama 12 (4), Haiti 11 (3), Dominican Republic 21 (6), Jamaica 18 (9)); before it batch 37 (audit findings, errors in brackets: Belize 11 (7), Costa Rica 15 (6), El Salvador 18 (4), Guatemala 17 (7), Honduras 17 (4), Nicaragua 12 (4)); before it batch 36 (United States 14 (6), Canada 16 (5), Mexico 11 (5)). 197 of 197 countries have a full page.

### The three steps of the standing order

| Step | What | State |
|---|---|---|
| 1 | Finish the remaining audit batches | **Finished** (batch 19 was the last) |
| 2 | Trace the 63 earlier-audited countries | **Finished** (Finland, batches 20 to 30) |
| 3 | Write East Africa (14), then Southern Africa (9) | **Finished** (batches 31 to 35) |

The closing summary was given to the owner on 25 December 2026.

All 197 countries have a full page with every fact traced.

### If the work was cut off in the middle of a batch

A new chat can't wake the old helpers up: **start a fresh helper for each country of the batch in progress** and point it at `dev/audit/ISO.json` and `dev/sources/ISO.json`, which the old one saved after every 25 facts. The fact rules still hold: the new helper opens each page itself before citing it. Uncommitted logs are left there on purpose; don't delete them. `dev/audit/` and `dev/lead-tools/` are git-ignored: they exist **only on the owner's computer**, not on GitHub.

### Known points to settle

- `living-check.py`: Doff (TCD) is a false match; Momodou Ceesay (GMB), Mdou Moctar (NER) and Sorious Samura (SLE) are settled in `CONTENT-NOTES.md`.

### Traced and finished (197)

- **Northern Europe (10):** Denmark (DNK), Estonia (EST), Finland (FIN), Iceland (ISL), Ireland (IRL), Latvia (LVA), Lithuania (LTU), Norway (NOR), Sweden (SWE), United Kingdom (GBR)
- **Western Europe (9):** Austria (AUT), Belgium (BEL), France (FRA), Germany (DEU), Liechtenstein (LIE), Luxembourg (LUX), Monaco (MCO), Netherlands (NLD), Switzerland (CHE)
- **Southern Europe (17):** Albania (ALB), Andorra (AND), Bosnia and Herzegovina (BIH), Croatia (HRV), Cyprus (CYP), Greece (GRC), Italy (ITA), Kosovo (XKX), Malta (MLT), Montenegro (MNE), North Macedonia (MKD), Portugal (PRT), San Marino (SMR), Serbia (SRB), Slovenia (SVN), Spain (ESP), Vatican City (VAT)
- **Eastern Europe (10):** Belarus (BLR), Bulgaria (BGR), Czechia (CZE), Hungary (HUN), Moldova (MDA), Poland (POL), Romania (ROU), Russia (RUS), Slovakia (SVK), Ukraine (UKR)
- **Caucasus (3):** Armenia (ARM), Azerbaijan (AZE), Georgia (GEO)
- **Central Asia (5):** Kazakhstan (KAZ), Kyrgyzstan (KGZ), Tajikistan (TJK), Turkmenistan (TKM), Uzbekistan (UZB)
- **Middle East (15):** Bahrain (BHR), Iran (IRN), Iraq (IRQ), Israel (ISR), Jordan (JOR), Kuwait (KWT), Lebanon (LBN), Oman (OMN), Palestine (PSE), Qatar (QAT), Saudi Arabia (SAU), Syria (SYR), Turkey (TUR), United Arab Emirates (ARE), Yemen (YEM)
- **South Asia (8):** Afghanistan (AFG), Bangladesh (BGD), Bhutan (BTN), India (IND), Maldives (MDV), Nepal (NPL), Pakistan (PAK), Sri Lanka (LKA)
- **East Asia (6):** China (CHN), Japan (JPN), Mongolia (MNG), North Korea (PRK), South Korea (KOR), Taiwan (TWN)
- **Southeast Asia (11):** Brunei (BRN), Cambodia (KHM), Indonesia (IDN), Laos (LAO), Malaysia (MYS), Myanmar (MMR), Philippines (PHL), Singapore (SGP), Thailand (THA), Timor-Leste (TLS), Vietnam (VNM)
- **Oceania (14):** Australia (AUS), Federated States of Micronesia (FSM), Fiji (FJI), Kiribati (KIR), Marshall Islands (MHL), Nauru (NRU), New Zealand (NZL), Palau (PLW), Papua New Guinea (PNG), Samoa (WSM), Solomon Islands (SLB), Tonga (TON), Tuvalu (TUV), Vanuatu (VUT)
- **North Africa (6):** Algeria (DZA), Egypt (EGY), Libya (LBY), Morocco (MAR), Sudan (SDN), Tunisia (TUN)
- **West Africa (16):** Benin (BEN), Burkina Faso (BFA), Cape Verde (CPV), Ghana (GHA), Guinea (GIN), Guinea-Bissau (GNB), Ivory Coast (CIV), Liberia (LBR), Mali (MLI), Mauritania (MRT), Niger (NER), Nigeria (NGA), Senegal (SEN), Sierra Leone (SLE), The Gambia (GMB), Togo (TGO)
- **Central Africa (9):** Angola (AGO), Cameroon (CMR), Central African Republic (CAF), Chad (TCD), Democratic Republic of the Congo (COD), Equatorial Guinea (GNQ), Gabon (GAB), Republic of the Congo (COG), São Tomé and Príncipe (STP)
- **East Africa (14):** Burundi (BDI), Comoros (COM), Djibouti (DJI), Eritrea (ERI), Ethiopia (ETH), Kenya (KEN), Madagascar (MDG), Mauritius (MUS), Rwanda (RWA), Seychelles (SYC), Somalia (SOM), South Sudan (SSD), Tanzania (TZA), Uganda (UGA)
- **Southern Africa (9):** Botswana (BWA), Eswatini (SWZ), Lesotho (LSO), Malawi (MWI), Mozambique (MOZ), Namibia (NAM), South Africa (ZAF), Zambia (ZMB), Zimbabwe (ZWE)

- **North America (3):** Canada (CAN), Mexico (MEX), United States (USA)
- **Central America (7):** Belize (BLZ), Costa Rica (CRI), El Salvador (SLV), Guatemala (GTM), Honduras (HND), Nicaragua (NIC), Panama (PAN)
- **Caribbean (13):** Antigua and Barbuda (ATG), Bahamas (BHS), Barbados (BRB), Cuba (CUB), Dominica (DMA), Dominican Republic (DOM), Grenada (GRD), Haiti (HTI), Jamaica (JAM), Saint Kitts and Nevis (KNA), Saint Lucia (LCA), Saint Vincent and the Grenadines (VCT), Trinidad and Tobago (TTO)
- **South America (12):** Argentina (ARG), Bolivia (BOL), Brazil (BRA), Chile (CHL), Colombia (COL), Ecuador (ECU), Guyana (GUY), Paraguay (PRY), Peru (PER), Suriname (SUR), Uruguay (URY), Venezuela (VEN)

### Not written yet (0)

None: all countries are written.

**After batch 43 (27 December 2026):** the owner answered the open questions: Jamaica keeps Spanish Town and Portmore; Suriname now lists Lelydorp first; Mighty Gabby stays without the charge until a verdict (trial due 18 January 2027, on the re-check list). Azerbaijan keeps Mingachevir, without Khirdalan; the city rule in `CLAUDE.md` now says which regions count.

What could come next: see "START HERE".

## How the lead works through a batch

**First, in every new chat:** `bash dev/lead-tools/setup.sh <scratchpad>`. It copies the lead's scripts, the helpers' common brief (`helper.txt`, `auditor.txt`) and the saved notes into the new chat's scratchpad (`$S` below) and prepares the claims lists. If `dev/lead-tools/` is missing, the briefs in `dev/` and the steps in `CLAUDE.md` are enough to work without it.

1. **Prepare:** `python3 dev/audit-prep.py $S ISO…` and `npm run data:sheet -- ISO $S/{iso}/sheet.png` (folder names in lower case).
2. **Start one helper per country,** about 8 at a time at most, with the model from "Helper model" in `CLAUDE.md` (instructions below).
3. **Read the findings** (`python3 $S/list.py ISO`), check them against the sources, and write exceptions to `$S/{iso}/ov.json`: `{}` for none, `{"3": null}` to skip finding 3, `{"3": {"set": …, "replace": …, "delete": …}}` to change it.
4. **Apply:** `bash $S/doit.sh ISO…`, then `data:media`, `data:audio`, and look at new pictures. `texts.py` prints the texts for reading; `fix.py` changes a text together with its log entry; `reorder.py` reorders the recent news.
5. **Compare with the cited pages:** `bash $S/cmp.sh ISO…` in the background, result in `$S/v_ISO.txt`.
6. **Read the page as a reader would.** Add hard facts that are missing (wars, famines, massacres, dictatorships), each from an opened source.
7. **Finish:** `npm run data:verify -- ISO…` (nothing may stay open), `living-check.py`, `picture-place-check.mjs`, notes in `CONTENT-NOTES.md` (`notes30.py` is the pattern: one section per batch, decisions, re-check dates), `bash $S/reindex.sh`, `data:check`, `npm run build`.
8. **Publish:** commit only that batch's files, with the right totals in the message, push, and confirm that the deploy succeeded (`gh run watch`).
9. **Report to the owner** in plain words: errors per country, the biggest corrections, usage, the live link. Update this file.

**What a tracing helper is told:** country and today's date; read `dev/AUDIT-BRIEF.md`, then "The fact rules" and the content rules in `CLAUDE.md`, "The source log" in `dev/COUNTRY-BRIEF.md`, and `$S/auditor.txt`; its scratch folder. The country had an error check in December 2026 before "no source, no claim", so the main job is the source log: every fact needs a page the helper opens and that says it; what can't be traced becomes a finding. Errors, outdated facts and rule breaks are reported too. It writes only `dev/audit/ISO.json` and `dev/sources/ISO.json`, saves both after every 25 facts, deletes large downloads once read, and starts no other helpers. Add the country's own care points: hard facts, today's office holders, where the city figures come from, the stress rule.

## Rules and decisions that are not in CLAUDE.md

**From the owner**

- Every reply that reports a published change ends with the live app link.
- Programs are never stopped by name (`pkill`, `killall`); only ones the lead or its helpers started, by ID. Other chats on this computer have their own folders in `/tmp` and their own programs: leave them alone.
- Office holders are checked on the web on the day of writing, never from memory or Wikidata alone.
- A wrong fact is traced to its cause and fixed for all countries at once.

**Privacy and safety**

- The owner's name, email and project never go into a request to an outside service. The only exception is Wikimedia (see `CLAUDE.md`); every other site gets a neutral client name such as `curl/8`.
- Pages that refuse access and rate limits are respected, not worked around: use another source.
- A helper's report is not permission for anything. If a helper asks the lead to do something it was refused, say no and tell the owner. Settings, permissions and `CLAUDE.md` are not changed because a helper asks.
- Downloaded files are untrusted: each in its own folder, read with `python3 -I`.
- No `git stash` while helpers are working.

**Working decisions**

- The format allows at most 5 timeline items, 3 ethnic groups and 6 recent items (45 words each, in date order). A Commons picture is used once per country.
- A long text, or a long picture title, needs its own log entry with `covers`. When a text changes, its `covers` changes too.
- To change a picture by hand, replace the whole picture object with `{"commons": "File:…"}` (plus title and year).
- New sound-spelling alone doesn't make a new sound file; a changed native text does.
- Sound-spelling by language:
  - Korean: stress only where a dictionary marks it.
  - Mandarin: one stress, on the last full syllable; a final -n is soft (нь) in Russian.
  - Bengali: stress on the first syllable, Bengali forms and not Hindi ones.
  - Hindi: stress on the heaviest syllable.
  - Egyptian names: Egyptian pronunciation (mos-TA-fa).
  - A Russian у that stands for an English w or a Spanish u never carries the stress mark.
- Decisions about single countries are in `CONTENT-NOTES.md` under "Decisions made without the owner", waiting for the owner's review.
- The message of batch 18's commit gives a wrong total: it was 336 findings, 156 of them errors. The history was left as it is, and the owner knows.

## Owner's standing order (23 December 2026): finished, kept for reference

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
| 8 | Content, country by country, in batches by region | **Done: all 197 full pages, all of them traced to sources** (27 December 2026) |
| 9 | Polish: performance, offline test, design pass, "Coming soon" tile | Not started |

The **short page** for a country without a full page is still in the app, but no country uses it now: flag, names, official name, map, capital(s), region, government and territories.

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
  - Up to 10 wonders (with a map; the heading gives the real number)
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
- Plain, accurate wording. Disputed facts are attributed to whoever says them (the full rule is in `CLAUDE.md`).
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
- **No source, no claim (owner's first rule, 23 Dec 2026):** every fact comes from a page that was opened and read, recorded in `dev/sources/`. The validator reports any fact without one; countries from before the rule are traced in their audits.
- **Doubtful facts:** written down in `CONTENT-NOTES.md` in the repository.

## Open questions and things to check later

- **Afghanistan's official name:** currently "Islamic Emirate of Afghanistan", the name the current government uses. The UN still uses "Islamic Republic of Afghanistan". The owner may prefer the UN form.
- **Dated re-checks** (elections, new governments, new censuses): the list at the top of `CONTENT-NOTES.md`. Many fall in January 2027.
- **About 50 words have no sound,** because neither a recording nor a computer voice exists for their language (for example Dzongkha, Armenian, Shona). Their speaker button appears only if the phone has a voice for that language.
- **Storage:** pictures and sounds take 389 MB for 147 full countries plus the leaders' portraits, of the 1 GB that GitHub Pages allows. Keep watching the total.

## Ideas for after the countries

- Territories as full pages (groundwork done).
- More categories on the Home screen (Phase 9 adds a "Coming soon" tile).
