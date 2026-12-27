# Timeline: progress

The plan is `docs/TIMELINE_SPEC.md`. How it is built and checked: "Timeline" in `CLAUDE.md` and `dev/TIMELINE-BRIEF.md`.

## Finished decades

| Decade | State | Items | Highlights | Date |
| --- | --- | --- | --- | --- |
| 1880s (1880–1889) | written, audited, corrected; **waiting for the owner's feedback** | 169 in the years | 10 a year | 28 December 2026 |

Also there: 23 long-lasting events ("Going on at the time") and 102 people.

**Next, only after the owner's approval** (spec, section 8): 1890s, 1900s, 1910s, 1920s, 1930s, 1940s, 1950s, 1960s, 1970s, 1980s, 1990s (including 2000), then 1870s, 1860s, 1850s, 1840s, 1830s, 1820s, 1810s, 1800s. A finished decade is added to `FINISHED_DECADES` in `src/categories/timeline/decades.ts`.

## Years where a type was left empty

None in the 1880s: every year has at least one event, one discovery and one creation.

## Other gaps, and why

- **No pair ("Meanwhile") in 1882 and 1887:** nothing found was really surprising.
- **No Middle Eastern item in 1883, 1885 and 1886.** In 1888 and 1889 there are only events from there.
- **Georgia in 1880:** nothing reached the level of a highlight with good sources. The Caucasus highlight, Raffi's The Fool, is Armenian and was printed in Tiflis.
- **The Caucasus in 1889:** one item only.
- **Thin:** South Asia in 1884 (only Koch's work in Calcutta), Latin America in 1885 (only Firmin's book, published in Paris).
- **Highlights without a picture:** Sangeet Shakuntal (1880) and Scheherazade (1888); no real picture of the subject with a free licence was found.
- **Pictures that show only the place:** Elguja (1881, the Kazbegi family's house) and Khevisberi Gocha (1884, the church in Khevi). The captions say so.

## Doubtful points

- **Ekaterine Gabashvili's sewing school** was taken out of 1883: only the Georgian Encyclopedia gives that year, Georgian Wikipedia has 1895, English and Russian Wikipedia 1897. Settle it with the 1890s.
- **Vazha-Pshavela's death:** 10 July or 9 August 1915, depending on the source; the app gives the year only.
- **Emigration from Adjara:** 22,000–25,000 or at least 80,000, for different areas; both are shown as estimates.
- **The ban on Georgian in schools (1885)** was for state schools; church schools went on teaching in it.
- **One source only, or Wikipedia only:** the date of The Hermit (1883), the state paying for the Baku line, the Nobels being first to ship oil from Batumi, Stalin taking the name Koba from The Patricide ("by one version" in Russian Wikipedia).
- **Not readable for our programs:** the National Parliamentary Library of Georgia and Encyclopaedia Iranica refuse them, so the standard Georgian histories were not used.
- **Portraits to decide with the owner:** Bahá'u'lláh (a genuine photograph of 1868, but Bahá'ís ask that it is not displayed) and the Mahdi (an engraving of 1884, not proven to be from life).

## Checks

- Every fact has its source, its quote and the date it was read in `dev/sources/timeline/`. A second helper, never the writer, checked everything: 232 findings, 47 of them real errors, corrected (nothing is published yet).
- Tested in Chromium at 320, 390 (iPhone) and 1280 pixels. **Not tested in Safari itself:** its engine does not start on this computer. Try it on the iPhone after publishing.
