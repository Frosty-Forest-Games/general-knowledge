# Solar System: spec for the second category

This is a new category in the General Knowledge app, next to Countries. The owner is not a programmer, so explain everything in plain words.

It uses what the app already has: the look and feel, the "no source, no claim" rules, the source button and panel, the picture viewer, the media rules, the validator and the separate check before publishing. Don't rebuild any of these.

## 1. What's in it

| Item | How much |
|---|---|
| The Moon | The biggest page in the category |
| The 8 planets | A full page each |
| The Sun | A full page |
| Pluto and the other dwarf planets | A small card each |
| Important or interesting moons | A small card each |
| All other known moons | One line each in a list on their planet's page |

Only our solar system. No stars, galaxies or black holes.

## 2. Main screen

A simple, calm picture of the solar system that can be zoomed and tapped, with two views:

- **Order:** the Sun and planets in their order. Say clearly that the distances are not to scale.
- **True size:** the planets side by side at their real relative sizes.

Tapping a planet opens its page. Below the picture is a plain list of everything in the category, and a **Compare** button.

**Compare:** pick any two planets and see their key numbers and true sizes side by side.

## 3. Planet page

### First screen (short, like the country pages)

- Large real photo
- Name in English and Russian, and its symbol
- One memorable line: a short, surprising, sourced fact
- Key numbers: type, diameter, distance from the Sun, length of a day, length of a year, temperature, number of moons

### Sections that open when tapped

1. **Size**
   - Diameter and circumference in km
   - How many Earths would fit inside
   - Mass compared with Earth
   - The planet next to Earth at true scale
2. **Distance**
   - From the Sun: in km, and compared with Earth's distance
   - From Earth: nearest and farthest
   - How long light takes from the Sun, and how long a real spacecraft took to get there
3. **Day and year:** both lengths in Earth time, with the difference between them explained where it's surprising
4. **Inside:** a simple cutaway diagram of the layers, with one line on each
5. **Surface, air and weather:** short
6. **Moons:** see section 4
7. **Rings:** only for the planets that have them
8. **Missions:** each important mission with its date, country or agency, what it did and what it discovered
9. **Seeing it from Earth:** whether it's visible without a telescope, and what it looks like
10. **Records:** a small section, one to three lines
11. **Name:** where it comes from, and what the symbol means
12. **Actually…:** see section 6
13. **Open questions:** two or three things scientists still don't know
14. **Photos:** a gallery of real photos

Hide any section that has nothing to show. On Earth's page, leave out or adapt the parts that make no sense there, such as comparisons with Earth.

The Sun's page uses the same layout, with only the sections that fit.

## 4. Moons

Keep this small. Don't overdo it.

**Small card for important or interesting moons,** such as Io, Europa, Ganymede, Callisto, Titan, Enceladus, Triton, Phobos and Deimos. Being named is not enough to get a card: the moon must be large, or there must be something really interesting about it. Each card has:
- Photo, if a real one exists
- Name in English and Russian
- Discovered: when and by whom
- Diameter, distance from its planet, and time to go round it once
- One interesting fact, for example why scientists think Europa might be able to support life

**All other moons:** one line each in a list on the planet's page, collapsed until tapped, with the name or official code, size and year of discovery. Fill this from an official list (NASA/JPL or the Minor Planet Center) with a script, not by hand. Show the date of the count, because new moons are still being found.

## 5. The Moon

The biggest and most detailed page. It has everything a planet page has that fits, plus:

- **Missions:** a timeline with dates, names, countries, crews and results. The important ones can be opened to read more. The rest are one line each.
- **People on the Moon:** everyone who walked on it, with a portrait, their mission and the dates
- **Landing map:** a simple map of the Moon with the landing sites
- **How it works:** phases, eclipses, tides, and why we always see the same side
- **How it formed:** the leading explanation, described as a theory
- **The "seas":** what they are and the names of the main ones
- **What we discovered** by going there

Check the web for current and planned missions, because these change. Put upcoming ones on the dated re-check list.

## 6. "Actually…"

Common misconceptions and surprising facts, in the spirit of the TV show QI. Each one gives:
- What many people believe
- What's really true, in two or three sentences

Example: Earth is sometimes said to have a second moon, Cruithne. It's a real object, but it goes round the Sun, not the Earth.

Only include really good ones. If a page has none, hide the section. Both parts need a source: that people really believe it, and what the truth is.

## 7. Pictures

- **Real photos only,** taken by spacecraft, telescopes or astronauts. No artists' impressions and no AI images.
- If a photo's colours aren't natural, say so in the caption.
- The cutaways, size comparisons and landing map are simple diagrams drawn for the app, in its own style.
- Check the licence of each picture, and follow the existing media rules.

## 8. Build order

**Step 1: Structure and two sample pages**
Build the category, the main screen, the page layout, and two complete pages: **Mars** (with its two moons) and **the Moon**. Publish them, then **stop and wait for the owner's approval**.

**Step 2: The rest**
After approval: Mercury, Venus, Earth, Jupiter, Saturn, Uranus, Neptune and the Sun, with their moons. Then the dwarf planet cards and Compare.

Every page is written from sources and gets the separate check before publishing. After each batch, update the status file and report what was added, how many errors the check found, anything uncertain, and the size of all media.
