# thunderclap-utils

Attribute-based scripts for Webflow sites, by Thunderclap. Vite bundles them into `scripts-dist/` (`main.js` with every utility, plus one file per page, loaded only on that page), which is committed to this repo and served from GitHub through jsDelivr.

You never need to build by hand: a GitHub Action rebuilds `scripts-dist/` on every push to `main` that changes `scripts/`, and commits it. Clone, edit, push.

## Use it on a Webflow site

Add before `</body>` in site settings:

```html
<script type="module" src="https://cdn.jsdelivr.net/gh/ashishjangra-ui/thunderclap-utils@main/scripts-dist/main.js"></script>
```

For page scripts, set `data-page` on the page body in Webflow (page settings → custom attributes on Body), e.g. `data-page="home"`.

To pin a version, tag a release (for example `v1.0.0`) and use `@v1.0.0` instead of `@main`. jsDelivr caches `@main` for up to 12 hours; after a push, purge `main.js` at https://www.jsdelivr.com/tools/purge to update sooner. Purge any page files you changed too.

## Demo

Live on GitHub Pages: https://ashishjangra-ui.github.io/thunderclap-utils/demo/ (loads the source in `scripts/` directly, so it updates on every push).

## Scripts

- `npm run dev` – Vite dev server at https://localhost:5173 (self-signed SSL, CORS on). Demo page: https://localhost:5173/demo/
- `npm run build` – bundle to `scripts-dist/` locally (optional: the Action does this on push)

## Structure

- `scripts/main.js` – entry; imports `core/global.js`, then loads the page module named by `<body data-page="...">`
- `scripts/core/global.js` – runs every utility on every page
- `scripts/core/` – one module per utility, each exporting an `init<Name>()` function (popup, accordion, marquee, counter, tabs, readtime, compare, copy, share, year). Bundled into `main.js`.
- `scripts/pages/` – one module per page, each exporting `init()`. Loaded only on that page.
- `scripts-dist/` – built output (committed by the Action, served by jsDelivr)
- `demo/` – demo page with markup for every utility
- `.github/workflows/build.yml` – the build Action

## Adding a utility

1. Create `scripts/core/<name>.js` exporting `init<Name>()`.
2. Import it in `scripts/core/global.js` and call it there.
3. Add its markup to `demo/index.html`.

## Adding a page script

1. Create `scripts/pages/<name>.js` exporting `init`.
2. Register it in the `pages` map in `scripts/main.js`.
3. Set `data-page="<name>"` on the Webflow page body.
