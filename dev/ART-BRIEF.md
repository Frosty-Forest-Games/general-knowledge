# Brief for the Art section (writers and auditors)

Read first: `docs/art-section.md` (sections 2 to 5), "The fact rules" in `CLAUDE.md`, and "The source log" in `dev/COUNTRY-BRIEF.md`. Format: `src/categories/art/schema.ts`. Everything happens in the `general-knowledge-art` worktree on the branch `art-section`; never touch the folder `general-knowledge` beside it.

**Reader:** a curious adult who wants to recognise schools and painters by eye. No art-history jargon without a few words of explanation. Short plain sentences, British spelling, no filler, no praise ("masterful", "breathtaking"), no exclamation marks, no working remarks in the texts.

## Files

- One artist = `data/artists/{id}.json` (the artist's page and all their paintings) + log `dev/sources/art/{id}.json`. One movement or school = `data/groups/{id}.json` + log. (All `data/` paths are in `src/categories/art/`.)
- Write them with `dev/art_build.py` (page and log together): keep your build file in your scratch folder, one per artist, and run it from the worktree. Each fact is written beside the source that says it.
- Movement: `dutch-17th-century`. Schools and their artists (use exactly these ids):

| School id | Name | Artists |
|---|---|---|
| `rembrandt-circle` | Rembrandt and his circle | rembrandt, jan-lievens, gerrit-dou, ferdinand-bol, govert-flinck, carel-fabritius, nicolaes-maes, aert-de-gelder |
| `little-dutch-masters` | Little Dutch Masters | jan-steen, gerard-ter-borch, gabriel-metsu, adriaen-van-ostade, gerrit-dou, frans-van-mieris, pieter-de-hooch |
| `delft` | Delft | johannes-vermeer, pieter-de-hooch, carel-fabritius |
| `haarlem` | Haarlem: portraits and merry scenes | frans-hals, judith-leyster |
| `utrecht-caravaggisti` | Utrecht followers of Caravaggio | hendrick-ter-brugghen, gerard-van-honthorst, dirck-van-baburen |
| `landscape-and-sea` | Landscape and sea | hendrick-avercamp, jan-van-goyen, jacob-van-ruisdael, meindert-hobbema, aelbert-cuyp, willem-van-de-velde |
| `still-life` | Still life | pieter-claesz, willem-claesz-heda, willem-kalf, rachel-ruysch |

**Phase 2** (movements; those without schools have their artists directly: `schools: ["impressionism"]`):

| Movement id | Name | Artists (number of works to aim at; never pad) |
|---|---|---|
| `impressionism` | Impressionism | edouard-manet (forerunner, 12–15), claude-monet (16–20), pierre-auguste-renoir (11–14), edgar-degas (11–14), camille-pissarro (7–9), alfred-sisley (6–8), berthe-morisot (6–8), mary-cassatt (7–9; `USA`, also `FRA`), gustave-caillebotte (6–8) |
| `japanese-prints` | Japanese prints | kitagawa-utamaro (6–8), katsushika-hokusai (9–12), utagawa-hiroshige (9–12); all `JPN` |
| `neo-impressionism` | Neo-Impressionism | georges-seurat (7–9), paul-signac (6–8) |
| `post-impressionism` | Post-Impressionism | paul-cezanne (14–18), vincent-van-gogh (18–20; `NLD`, also `FRA`), paul-gauguin (11–14), henri-de-toulouse-lautrec (7–9: paintings only, posters just mentioned) |
| `fauvism` | Fauvism | henri-matisse (11–15), andre-derain (6–8), maurice-de-vlaminck (no pictures, see below) |
| `expressionism` | Expressionism | edvard-munch (forerunner, 11–14; `NOR`), and three schools: |
| `die-bruecke` (school) | Die Brücke | ernst-ludwig-kirchner (9–12), erich-heckel (no pictures), karl-schmidt-rottluff (no pictures), emil-nolde (4–7); all `DEU` |
| `der-blaue-reiter` (school) | Der Blaue Reiter | wassily-kandinsky (9–12; `RUS`, also `DEU`), franz-marc (7–9), august-macke (6–8), gabriele-muenter (no pictures); `DEU` |
| `vienna-expressionism` (school) | Vienna | egon-schiele (9–11), oskar-kokoschka (no pictures); `AUT` |

- **`countries` of a painting** only when it differs from the artist's `country` + `also`: Van Gogh's Dutch years are `["NLD"]`.
- **Prints:** `technique` "Colour woodblock print", `size` of the sheet, `where` with "impression": the museum whose impression our picture shows, e.g. "Metropolitan Museum of Art, New York (this impression)". `original`: the Japanese title in Latin letters where it is well known.
- **Painters whose works are still under copyright** (died after 1955 in Europe: Vlaminck, Heckel, Schmidt-Rottluff, Münter, Kokoschka; Nolde, who died in 1956, is free from 1 January 2027, a few days from now): no pictures, not even when a file on Commons claims to be free. Their page has `paintings: []`, no `face`, `signs` without `painting`, `x`, `y`, and `elsewhere`: `{why, works: [{title, date, where, url}]}`, `why` in one or two plain sentences (died when; protected for 70 years after the death, with a source), `works` 4 to 8 key works with the museum's own page (opened and read).
- Modern painters' `say`: a published pronunciation (IPA on Wikipedia or in a dictionary) exists for most: give it.
- `date` of works finished later than begun: "1884–86". Titles: the English title of the museum or the usual English one; `original` for well-known French, German, Norwegian titles.

- An artist in two schools has both in `schools`; a painting that belongs to only one of them has its own `schools`.

## Rules that matter most

1. **No source, no claim.** Open and read the page, then write. Every value and every sentence needs a log entry with the page's exact words. A shorter page is better than a weak one.
2. **How to recognise it / the hand** (`signs`): the sign must come from a source that describes this artist's or school's manner, never from your own impression. Mark it on a real painting in the app where it can plainly be seen, best the one the source names. `label` is our own heading (2 to 5 words); `text` says what to look for (15 to 45 words). 3 to 5 signs, on 2 or 3 different paintings.
3. **Details to notice** (`details`, 2 to 4 per painting): from a source about that painting. Same form.
4. **Marks** (`x`, `y`: 0 to 1 from the left and top edge): find them by looking. `node scripts/art-sheet.ts out.png <painting-id> --grid` draws the picture with a grid of tenths; then run it without `--grid` and look whether every number sits on the thing its text names. Left and right in texts are the viewer's.
5. **Attribution as the holding museum gives it.** "Attributed to…", "Workshop of…", "Circle of…", "Disputed" go into `attribution`; if simply by the artist, leave it out. If scholars disagree, say who says what.
6. **Never a similar picture instead.** The Commons file must show exactly this painting (this version, this museum, the whole picture without a frame). Check title, museum and inventory number on its Commons page and look at it. At least 1920 pixels wide where possible (960 is the minimum). No good picture: choose another key work.
   **Pictures and people under 18 (owner's rule for the whole app, 28 December 2026):** "No pictures that show anyone who was, or may have been, under 18 in a sexual or erotic way, and no nudes for which a real person under 18 posed or may have posed. Non-sexual pictures are fine: mothers with babies, religious and mythological figures, cherubs, statues, and ordinary scenes such as swimming. Nudes of adults are fine. If you're unsure, leave the picture out and ask me." ("Me" is the owner: helpers leave the picture out and say so in their report.) Look up who posed where a nude looks young. Choose another key work; one that can't be left out gets `"textOnly": true` instead of `img` and is shown without a picture. Signs, faces and comparisons can't point to such a work.
7. **Key works:** the ones most often named and reproduced, well spread over the career and showing what makes the hand recognisable; prefer public museums and, between equals, works whose museum page can be read. Your task names the number: usually 5 to 10; up to 20 for a painter with many defining works (owner's decision, 27 December 2026), but only truly important ones, never to reach a number.
8. **Facts of a painting:** `date`, `technique`, `size` (height × width in cm: "44.5 × 39 cm", without frame) and `where` ("Rijksmuseum, Amsterdam") as the holding museum gives them; if its page can't be read: Wikipedia, or Wikidata's entry. If sources differ, the museum's figure wins. `from`/`to`: the date as years ("c. 1660" → 1660, 1660; "1656–57" → 1656, 1657; "early 1660s" → 1660, 1663).
9. **`about`** of a painting: what is happening in it, 1 or 2 paragraphs, 40 to 90 words in all. `story` only when there is a real one (a theft, a rediscovery, a famous error, a quarrel): up to 100 words. `original`: the Dutch title only where it is well known.
10. **`genres`**: from the list in the schema, 1 or 2 (a cityscape is a landscape; a single head without a named sitter is `portrait`; a genre scene is `everyday`). **`subjects`**: 1 to 4 plain words for comparing paintings: use these where they fit, others if needed: `music`, `letter`, `drinking`, `tavern`, `housework`, `maid`, `mother-and-child`, `doctor`, `courtship`, `artist-at-work`, `scholar`, `old-age`, `child`, `candlelight`, `courtyard`, `winter`, `skating`, `river`, `ships`, `storm`, `trees`, `windmill`, `cows`, `dunes`, `ruins`, `town-view`, `church`, `vanitas`, `breakfast`, `banquet`, `flowers`, `group-portrait`, `couple`, `soldier`, `card-game`, `bible`, `mythology`, `feast`.

**The artist's page:** `hook` one memorable sentence (up to 25 words). `about` 2 or 3 short paragraphs (up to 160 words in all): life, what they painted, why they matter. `places`: where they worked, with years. `people`: teachers, pupils, friends, rivals with a one-line `note`; give `id` if they are in the table above. `ru`: the usual Russian name (Russian Wikipedia's title form: "Ян Вермеер"). `say`: only for Dutch names with a published pronunciation (IPA on Wikipedia or a dictionary): simple English syllables with the stressed one in CAPS, Russian with an acute accent (U+0301) on the same syllable; the source is the page with the IPA. Otherwise leave it out.

**The school's page:** `about` (what it was, when, where), `before` (what it grew out of or reacted against), `after` (what followed), 1 or 2 short paragraphs each; `signs` 3 to 5; `artists` with a one-line `note` each (what this painter is known for within the school); `extra` for something special (for the Little Dutch Masters: the term, below). `years` like "c. 1650–1675" from a source.

## Sources

Best: the holding museum's page or catalogue, a national museum's essays, Wikipedia (with its footnotes), the Journal of Historians of Netherlandish Art, Britannica, the RKD, national encyclopedias, the Web Gallery of Art. Only sites in `scripts/source-sites.json`; propose others in your report. **No** blogs, shops, personal sites (essentialvermeer.com included), Artsy, WikiArt, Google Arts & Culture's crowd texts, AI pages.

Readable by our tool (tested 27 December 2026): rijksmuseum.nl (`/en/collection/SK-A-2344`, and `/nl/collectie/…`), nationalgallery.org.uk (`/paintings/…`), collections.louvre.fr, **theleidencollection.com (long essays on Rembrandt, Dou, Lievens, Bol, Flinck, Fabritius, Maes, De Gelder, Steen, Ter Borch, Metsu, Van Mieris, Vermeer, Hals…)**, sammlung.staedelmuseum.de, khm.at, philamuseum.org, getty.edu, centraalmuseum.nl, rmg.co.uk (sea painting), wga.hu, nmwa.org, jhna.org, Wikipedia, Wikidata. The Met: use its open data address `https://collectionapi.metmuseum.org/public/collection/v1/objects/{number}`. **These refuse programs: don't try to get round it, use another source:** mauritshuis.nl, nga.gov, britannica.com, museodelprado.es, rct.uk, dulwichpicturegallery.org.uk, nationalgalleries.org, collections.mfa.org, artic.edu.

**Adding paintings to a finished page:** `from art_build import f, t, src, add` and `add('johannes-vermeer', [ {…}, … ])` in a build file: it leaves the rest of the page alone, sorts by date and moves the log along; run it again after every correction (never `artist(…)` on a finished page). Don't change the old paintings or texts; report what you think is wrong in them.

**Phase 2, tested 27 December 2026.** For French museums (Orsay and others): the French Ministry of Culture's Joconde database, pop.culture.gouv.fr/notice/joconde/…, is readable (find the notice's number with WebSearch). Readable: nationalgallery.org.uk, courtauld.ac.uk, tate.org.uk, vangoghmuseum.nl, vangoghletters.org, clevelandart.org, harvardartmuseums.org, phillipscollection.org, collection.barnesfoundation.org, sfmoma.org, museothyssen.org, buehrle.ch, kunstmuseumbasel.ch, museum-folkwang.de, museum-barberini.de, marmottan.fr, lenbachhaus.de, leopoldmuseum.org, kirchnermuseum.ch, munchmuseet.no, nasjonalmuseet.no, ndl.go.jp (National Diet Library), philamuseum.org, getty.edu, collections.dma.org, and metmuseum.org essays (gently: it asks programs to slow down). Refused: musee-orsay.fr, artic.edu, moma.org, britishmuseum.org, smk.dk, belvedere.at, guggenheim.org, pushkinmuseum.art, hermitagemuseum.org, si.edu. For those museums use Wikipedia, Wikidata, or the museum's text on the Commons page. theartstory.org is on the list, but avoid it: a museum or Wikipedia is better.

**Tools** (run from the worktree):

- `node scripts/art-lookup.ts painter "Jan Steen"`: the best-known paintings with museum, size, Wikidata number, picture and article. `… file "File:X.jpg"`: size and licence. `… category "Category:Paintings by X"`.
- `python3 dev/lead-tools/page.py URL ['regex' [lines of context]]`: opens a page politely and prints the matching lines; `'all:40-120'` prints lines 40 to 120. **Quotes must be copied from what it prints.** Wikimedia and museums limit how often programs may ask: no loops of dozens of pages at once, never your own curl.
- WebSearch to find pages; a search preview is never a source.

**Order of work for each artist:** choose the works → read → build file → `npm run art:media -- {id}` → look at the sheet (`node scripts/art-sheet.ts <png> {id}` and `signs:{id}`), correct the marks → `npm run data:verify -- {id}` until nothing is open (a quote it can't find: read the page and correct it) → `node scripts/source-check.ts {id}` ends with "OK" → `npm run art:index` → `node scripts/validate-art.ts {id}` without errors. Finish one artist before starting the next, so that nothing is lost if you are stopped.

**Don't** run git, `npm run build`, or change any file outside your artists' and school's files (index.json is rebuilt by the script). Don't start helpers of your own.

**Your report** (short): paintings per artist; what you left out and why (no source, no picture); doubts; sites to accept.

## The audit

The auditor never wrote the page and doesn't trust the log. For every value and sentence: open the page the log names and check that it really says that. Check every picture against its Commons page (this painting, this version, whole, right way round) and every mark on the sheet: does the number sit on what the text describes? Read each page as a reader would: unclear or misleading sentences, contradictions (also with other artists' pages), a very famous work missing, signs that fit any painter.

Findings go to `dev/audit/{id}.json`, in the format of "The audit" in `dev/SOLAR-BRIEF.md` (`path`, `verdict`, `why`, `set`, `log`), saved every 25 facts or so. The lead applies them with `python3 dev/art_apply.py {id}`.
