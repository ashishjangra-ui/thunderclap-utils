# thunderclap-utils

Attribute-based scripts for Webflow sites, by Thunderclap. Vite bundles them into one file, `scripts-dist/main.js`, which is committed to this repo and served from GitHub through jsDelivr.

## Use it on a Webflow site

Add before `</body>` in site settings:

```html
<script type="module" src="https://cdn.jsdelivr.net/gh/ashishjangra-ui/thunderclap-utils@main/scripts-dist/main.js"></script>
```

To pin a version, tag a release (for example `v1.0.0`) and use `@v1.0.0` instead of `@main`. jsDelivr caches `@main` for up to 12 hours; after a push, purge it at https://www.jsdelivr.com/tools/purge to update sooner.

## Scripts

- `npm run dev` – Vite dev server at https://localhost:5173 (self-signed SSL, CORS on). Demo page: https://localhost:5173/demo/
- `npm run build` – bundle to `scripts-dist/main.js`. Run it and commit the result before pushing.

## Structure

- `scripts/main.js` – entry; runs every utility's `init` once the DOM is ready
- `scripts/core/` – one module per utility (popup, accordion, marquee, counter, tabs, readtime, compare, copy, share, year)
- `scripts-dist/` – built bundle (committed, served by jsDelivr)
- `demo/` – demo page with markup for every utility

## Adding a utility

1. Create `scripts/core/<name>.js` exporting `init<Name>()`.
2. Import it in `scripts/main.js` and call it from `init()`.
3. Add its markup to `demo/index.html`.
4. `npm run build`, commit, push.
