# thunderclap-utils

Attribute-based scripts for Webflow sites, by Thunderclap. Vite bundles them, and an Astro app on Webflow Cloud serves the bundle. The app has no pages.

## Scripts

- `npm run dev` – Vite dev server at https://localhost:5173 (self-signed SSL, CORS on). Entry: `/scripts/main.js`. Demo page: https://localhost:5173/demo/
- `npm run build:scripts` – bundle to `scripts-dist/main.js`
- `npm run build` – bundle, then build the Astro app (this is what Webflow Cloud runs)
- `npm run preview` – build, then run the worker locally with wrangler
- `npm run deploy` – `webflow apps deploy` (not needed normally: Webflow Cloud deploys on every push to main)

## Structure

- `scripts/main.js` – entry; runs every utility's `init` once the DOM is ready
- `scripts/core/` – one module per utility (popup, accordion, marquee, counter, tabs, readtime, compare, copy, share, year)
- `demo/` – demo page with markup for every utility
- `src/pages/dist/[...file].ts` – serves `scripts-dist/*.js` at `<mount>/dist/*` (live: domain.com/scripts/dist/main.js) with CORS and cache headers
- `src/pages/[...slug].ts` – every other URL, including the app root, redirects to the Webflow homepage `/` (noindex)

The Astro `src/` folder is not the scripts source; the scripts live in `scripts/`.

## Using it on a Webflow site

Add before `</body>` in site settings:

```html
<script type="module" src="https://<domain>/scripts/dist/main.js"></script>
```

## Adding a utility

1. Create `scripts/core/<name>.js` exporting `init<Name>()`.
2. Import it in `scripts/main.js` and call it from `init()`.
3. Add its markup to `demo/index.html`.
