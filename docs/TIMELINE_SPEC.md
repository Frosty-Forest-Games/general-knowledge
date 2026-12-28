# Timeline: specification

A new section inside the existing general knowledge app. File location in the repo: `docs/TIMELINE_SPEC.md`.

## 1. Purpose

Slide through the years 1800–2000 and see what was happening in different parts of the world **at the same time**: events, discoveries, inventions, creations, and the people who were alive together. The pleasure is in the comparison ("these two were contemporaries?", "that was the same year?"). It is not meant to be a complete history.

It is for reading and exploring. No quizzes, no scores, no notifications, no badges.

## 2. Two views

### 2.1 Slider view (the main screen)

- The current year, large.
- A slider covering 1800–2000 for jumping around, plus a swipe left or right (arrow keys on the web) to move exactly one year.
- Small dots along the slider show which years have content of the types currently switched on. The dots change with the switches.
- Four switches, in any combination, remembered between visits:
  - Events
  - Discoveries and inventions
  - Creations
  - People
- Below, for each type switched on: this year's highlights, each with a picture, a short line and its region.
- "Going on at the time": things that last several years (wars, reigns, eras, long constructions), shown in every year they cover. Belongs to the Events switch.
- Lifelines, when People is on (section 3).
- A button to open the year.

**When a year has nothing of a type:** keep showing the most recent earlier item, in grey, with a small line such as "3 years earlier". This is a last resort for years where research found nothing good. It should be rare (section 5).

### 2.2 Year view

- Opens from the slider view. Closing it returns to the same year on the slider.
- Grouped by region, always in the order of section 4. A region with nothing to show that year does not appear.
- Uses the same four switches in the same state.
- Shows highlights first. "Show everything" opens the rest.
- When two things in the year make a genuinely surprising pair, show that coincidence at the top. Leave it out when there is no good one.
- Swipe to go to the previous or next year.

### 2.3 Item page

Tapping an event, discovery, invention or creation opens a short article: picture, what it is, why it mattered (worldwide or to its own country), its sources, and links to related pages already in the app, such as the country.

## 3. People and lifelines

- Each person is entered **once**: name, birth and death dates, region, what they are known for, picture, sources. The app calculates ages and overlaps from this. Never write ages by hand.
- A lifeline is a bar from birth to death, with a marker at the current year and the person's age beside it. The age shown is the one they reach that year.
- Without pins, show about ten well-known people alive in the current year, spread across regions.
- The list must not reshuffle with every step. A person stays until they die or the user has moved well away from their time.

**Pinning**
- A small pin next to a person moves them to the top, where they stay while the user moves through time. The same tap unpins.
- Up to five pins, remembered between visits.
- Pinned people stay visible when they are not alive, greyed out, with "not born yet" or "died 1890".
- People can be pinned from the slider view, the year view, or a search by name.

**Person page**
- Tapping a person shows the name with its pronunciation, a short introduction, the major events they lived through with their age at each, their own works or discoveries in the timeline, and their contemporaries.

## 4. Regions, in display order

1. Europe
2. Russia
3. Georgia and the Caucasus
4. North America
5. Latin America (Mexico, Central America, the Caribbean, South America)
6. East and Southeast Asia
7. South Asia
8. Middle East
9. Africa
10. Australia and the Pacific

Every item also stores its country, so it can link to that country's page.

## 5. Choosing content

### 5.1 The bar

Choose what was **groundbreaking, seminal or most important**. An item earns a highlight in either of two ways:

- **Important to the world:** famous and influential almost everywhere, such as War and Peace, Les Misérables, or Van Gogh's masterpieces.
- **Important to its own country or culture:** a defining work or event there, even if it is little known elsewhere. A seminal work of Japanese art or literature, such as Hokusai's, or the most important Georgian book or building of its time, qualifies fully. Do not leave it out because a European work of the same year is more famous.

Nothing obscure is added just to fill a gap.

### 5.2 Several highlights per year

- A year can have several highlights of the same type, from different places. There is no single "winner".
- About 10 highlights is normal for a year, but there is no upper limit. Exceptional years get as many as they deserve. Never let one region crowd out the others. Everything else worth keeping goes under "Show everything".
- **Don't shy away from catastrophes, crimes and tragedies.** They are part of history and can be highlights.
- **Georgia gets priority.** Actively look for Georgia's most important events, works, buildings and people in every decade, and make them highlights when they were important for Georgia.
- **Special interests: the history of cinema, and the history of pens and writing instruments.** Look for their milestones in every decade and make them highlights.

### 5.3 What counts as a creation

Books, plays, poetry, paintings, prints, sculpture, buildings and other architecture, music, opera, ballet, photography and films. Consider all of these for every year, not only books and paintings. A product, brand, toy or dish belongs only if it was truly huge.

### 5.4 Every year

- Aim for at least one event, one discovery or invention, and one creation belonging to each year.
- Research each year on its own, and search region by region, so the result is not just Europe and the USA.
- If a proper search finds nothing that meets the bar with a credible source, leave the gap. The slider view handles it.

### 5.5 Dates

- A work that took years goes in the year it was finished, published, premiered or opened. War and Peace goes in 1869.
- A building may also appear under "Going on at the time" while it was being built.
- If a date is uncertain or disputed, say so ("around 1831").
- Where a country used the old calendar and the year differs, use the modern date and mention the other in the article.

## 6. Facts and sources

- Every fact and figure has a link to a credible source: museums, archives, universities, established encyclopedias, official institutions. No blogs or no-name sites.
- No guesses and no filling gaps from memory. If it cannot be sourced, leave it out.
- Any example named in this document must be checked like everything else.
- Sources open with a tap and stay out of sight otherwise, the same way as in the rest of the app.
- State facts plainly, without softening them.
- **Foreign names have English and Russian simplified pronunciation**, the same way as in Countries: every person, the original title of every work, and foreign names in an item's title, line or maker. Each pronunciation has its source, and a speaker button where a voice exists.
- **Every decade gets the same separate fact check as the 1880s:** somebody who did not write it opens every source again and checks every fact, date, picture and pronunciation, before the decade is published.

## 7. Pictures

- Every highlight and every person has a picture where a real one exists: the work itself, a photo of the building or object, a portrait or photo of the person.
- The picture must show the actual thing. If there is none, use no picture.
- A portrait that may not be a true likeness says so in its caption.
- No crime scene or mortuary photographs.
- **Pictures and people under 18 (owner's rule for the whole app, 28 December 2026):** "No pictures that show anyone who was, or may have been, under 18 in a sexual or erotic way, and no nudes for which a real person under 18 posed or may have posed. Non-sexual pictures are fine: mothers with babies, religious and mythological figures, cherubs, statues, and ordinary scenes such as swimming. Nudes of adults are fine. If you're unsure, leave the picture out and ask me." If the work itself matters, keep its text and leave the picture out.
- Keep files small, since the app is already heavy (countries alone are about 700 MB). The slider uses thumbnails, and the larger picture loads on the item page.

## 8. Order of work

1. Both views, lifelines and pinning, with the **1880s** (1880–1889) fully filled in. Then stop for feedback.
2. After approval, one decade at a time in this order:
   1890s, 1900s, 1910s, 1920s, 1930s, 1940s, 1950s, 1960s, 1970s, 1980s, 1990s (including 2000), 1870s, 1860s, 1850s, 1840s, 1830s, 1820s, 1810s, 1800s.

Until a decade is filled in, the slider covers only the finished decades.

Keep the list of finished decades in `docs/TIMELINE_PROGRESS.md`, along with any years where a type was left empty and why.
