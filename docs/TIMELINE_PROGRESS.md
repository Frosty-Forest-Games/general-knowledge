# Timeline: progress

The plan is `docs/TIMELINE_SPEC.md`. How it is built and checked: "Timeline" in `CLAUDE.md` and `dev/TIMELINE-BRIEF.md`.

## Finished decades

| Decade            | State                                                                                                                                                                  | Items            | Highlights                                    | Date             |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | --------------------------------------------- | ---------------- |
| 1880s (1880–1889) | written, audited, corrected; the owner's changes of 28 December 2026 are in; merged into `main` and published the same day; **being tried by the owner on the iPhone** | 206 in the years | 139: 10 a year (1883: 11, 1886: 29, 1888: 29) | 28 December 2026 |

Also there: 23 long-lasting events ("Going on at the time") and 107 people.

## The owner's decisions (28 December 2026)

- About 10 highlights a year is normal, with no upper limit; 1886 and 1888 are especially important to the owner and were researched twice.
- Catastrophes, crimes and tragedies belong in the Timeline. No crime scene or mortuary photographs (Jack the Ripper has a newspaper drawing of the time).
- Cinema, and pens and writing instruments, are special interests: their milestones are looked for in every decade and are highlights.
- Foreign names have English and Russian simplified pronunciation, as in Countries.
- Bahá'u'lláh's photograph stays. The Mahdi's portrait stays, with a caption that it may not be a true likeness.
- Every later decade gets the same separate fact check.

**Next, only after the owner's approval** (spec, section 8): 1890s, 1900s, 1910s, 1920s, 1930s, 1940s, 1950s, 1960s, 1970s, 1980s, 1990s (including 2000), then 1870s, 1860s, 1850s, 1840s, 1830s, 1820s, 1810s, 1800s. A finished decade is added to `FINISHED_DECADES` in `src/categories/timeline/decades.ts`.

## Years where a type was left empty

None in the 1880s: every year has at least one event, one discovery and one creation.

## Other gaps, and why

- **No pair ("Meanwhile") in 1882 and 1887:** nothing found was really surprising.
- **No Middle Eastern item in 1883, 1885 and 1886** (1886 was searched twice). In 1888 and 1889 there are only events from there.
- **Georgia in 1880:** nothing reached the level of a highlight with good sources. The Caucasus highlight, Raffi's The Fool, is Armenian and was printed in Tiflis.
- **The Caucasus in 1889:** one item only.
- **Thin:** South Asia in 1884 (only Koch's work in Calcutta), Latin America in 1885 (only Firmin's book, published in Paris).
- **Highlights without a picture:** Sangeet Shakuntal (1880); Scheherazade, Marey's film strip, Miss Julie, Tchaikovsky's Fifth, Parker Pen and the Great Ethiopian Famine (1888). No real picture of the subject with a free licence was found. Edison's film plan (1888) shows a test film shot a little later on his cylinder machine; the caption says so. Le Prince's film (1886) has a very small picture, the only free one.
- **Pictures that show only the place:** Elguja (1881, the Kazbegi family's house) and Khevisberi Gocha (1884, the church in Khevi). The captions say so.

## Doubtful points

- **Ekaterine Gabashvili's sewing school** was taken out of 1883: only the Georgian Encyclopedia gives that year, Georgian Wikipedia has 1895, English and Russian Wikipedia 1897. Settle it with the 1890s.
- **Vazha-Pshavela's death:** 10 July or 9 August 1915, depending on the source; the app gives the year only.
- **Emigration from Adjara:** 22,000–25,000 or at least 80,000, for different areas; both are shown as estimates.
- **The ban on Georgian in schools (1885)** was for state schools; church schools went on teaching in it.
- **One source only, or Wikipedia only:** the date of The Hermit (1883), the state paying for the Baku line, the Nobels being first to ship oil from Batumi, Stalin taking the name Koba from The Patricide ("by one version" in Russian Wikipedia).
- **Not readable for our programs:** the National Parliamentary Library of Georgia and Encyclopaedia Iranica refuse them, so the standard Georgian histories were not used.
- **The Mahdi's portrait:** no page that can be opened calls it an engraving (it looks like a lithograph), so the caption says "Printed portrait of 1884 by an unknown artist; it may not be a true likeness".
- **Pronunciation, stress not known:** marked so in the app where no source gives the stress (most Georgian, Bengali, Marathi and Amharic names). No pronunciation at all for Akimori Hayashi (1880, Kimigayo): no source. No speaker button for Hawaiian, Armenian, Western Apache, Tigrinya, Lakota, Māori, Turkmen, Latin and Luganda words: there is no computer voice for them.
- **Sound files still to make (14 Russian ones):** the Russian computer voice failed most of the time on 28 December 2026; until then the device's own Russian voice reads them. Run `npm run data:audio -- timeline/PAGE` again for: 1880: Архип Куинджи; 1882: Сталин; 1883: Крестный ход в Курской губернии; 1885: Иван Грозный и сын его Иван 16 ноября 1581 года; 1886: Ромео и Джульетта; 1888: Шехеразада; 1888: Борки; alexander-ii: Александр II; alexander-iii: Александр III; dmitri-mendeleev: Дмитрий Менделеев; ilya-repin: Илья Репин; ivan-turgenev: Иван Тургенев; nikolai-rimsky-korsakov: Николай Римский-Корсаков; sofia-kovalevskaya: Софья Ковалевская.
- **The Parker Pen Company:** 1888 is the usual founding year; the formal company with W. F. Palmer is dated 1891 by the Wisconsin Historical Society (its page refuses our programs).
- **Colombia's constitution (1886):** signed by the delegates on 4 August and approved by the government on 5 August; the app uses the 5th and gives both.
- **Edison's film plan and Le Prince's film (1888):** Le Prince filmed on 14 October; Edison's paper is dated 8 October and was filed on 17 October.

## Checks

- Every fact has its source, its quote and the date it was read in `dev/sources/timeline/`. A second helper, never the writer, checked everything: 232 findings in the first round (47 real errors) and 78 in the second (the new items of 1886 and 1888 and all pronunciations). All corrected before publishing, except that the Borki train disaster stays a highlight (the lead's decision).
- `npm run data:check`: 0 errors.
- Tested in Chromium at 320, 390 (iPhone) and 1280 pixels. **Not tested in Safari itself:** its engine does not start on this computer. Try it on the iPhone after publishing.
