# Task: Territory pages

Read this whole task first, then look at how the app currently handles countries and territories before changing anything. I'm not a programmer, so explain what you did in plain words.

## What already exists

- Every country page has a **Territories** tab. It lists that country's territories, and each one has a button that opens the map centred on it.
- On the main map, tapping a country (e.g. France) lights up France and all its territories in slightly different shades of green, and each shade shows that territory's type of relationship to the country. Zooming in shows each territory's name.

## What I want

Territories become full pages, **exactly like country pages**: same layout, same sections and same look, but with content about that specific territory (its own culture, music, writers, food, wonders, religion, economy, and so on).

### 1. Data

- Each territory gets its own data file in the **same format as a country**, named by its ISO code where one exists (e.g. `REU` for Réunion, `GUF` for French Guiana).
- Add these fields:
  - `type`: `"country"` or `"territory"` (add `"country"` to all existing country files)
  - `parent`: the parent country's code, e.g. `"FRA"`
  - `status`: a one-line legal status, e.g. "Overseas department and region of France"
  - `relationshipType`: the same category the map already uses for the green shades
- Fields that are identical to the parent (currency, calling code, head of state, etc.) can be marked as `"sameAsParent": true`. They are then shown as "Same as France" instead of repeating the data.
- Update the validation script to check `parent` links and the new fields.

### 2. Territory page

The territory page uses the same page component as countries, with these differences:

- **At the top:** a "Part of 🇫🇷 France" link that goes to the parent country's page.
- **"Birth of the country" becomes "History & Status":** how and when the territory became part of the parent country, its current legal status, and a coloured badge matching its green shade on the map.
- **Leaders:** show both levels, the head of state (usually the parent's) and the local leader (governor, territorial president, etc.), if there is one.
- **Shared facts:** anything marked `sameAsParent` shows "Same as France" with a link.
- Sections that don't apply are hidden. Never show empty sections.

### 3. Getting to territory pages

1. **Countries home:** two entries, **Countries** (the recognised countries, as now) and **Territories**.
   - The Territories list is grouped by parent country (parents alphabetical, territories alphabetical inside each group). Each row has a small flag, the name and a coloured dot for its relationship type.
   - At the top of the list, a small key explains what each colour means.
2. **The parent country's Territories tab:** tapping a territory's name opens its page. Keep the existing "show on map" button.
3. **Main map:**
   - Tapping a territory highlights the whole family as now, but the tapped territory gets a stronger highlight than the rest.
   - Its floating label reads e.g. "Réunion · France", and tapping the label opens the Réunion page.

### 4. Pages without content yet

If a territory has no content file yet, its label and list row lead to the **parent country's page** instead, and the row is shown in grey. This lets me add territories one at a time without broken links.

## Order of work

1. Data format + validation changes
2. Territory page, tested with **Réunion** as a single fully written example
3. The Territories list and the Countries / Territories entries on the countries home
4. Map label linking and the stronger highlight
5. Stop and show me. Territory content is then written later in batches by parent country (France first), using the same content and accuracy rules as countries.
