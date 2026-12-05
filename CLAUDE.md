# General Knowledge app

The full build spec is [dev/General-Knowledge-App-Spec.md](dev/General-Knowledge-App-Spec.md). Read it first.

- The owner is not a programmer: explain in plain words, work one phase at a time (spec section 9), and wait for a "yes" before the next phase.
- Live app: https://frosty-forest-games.github.io/general-knowledge/ (each push to `main` deploys via `.github/workflows/deploy.yml`).
- Commands: `npm run dev` (local), `npm run build`, `npm run icons` (regenerate icons from `public/icon.svg`).

## Decisions made with the owner

- Hosting: GitHub Pages; the repo was made public for this.
- Offline: app, data, maps and flags are precached; other pictures are cached the first time they are viewed (`vite.config.ts` workbox settings).
- Pictures: the owner can supply images (e.g. banknotes) when no free-licence one exists. The app is personal and non-commercial.
- Fonts: Inter (interface) + Literata (headings); Literata was chosen over Newsreader because it has Cyrillic for Russian names.
- Routing uses hash URLs (`#/countries/read`) so reloads work on GitHub Pages.
