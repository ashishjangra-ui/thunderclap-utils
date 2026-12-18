// Example page module: a template for page-specific code. Copy this file, don't edit it.
//
// Code here runs only on the page that needs it, after core/global.js has run the
// site-wide utilities. It is built into its own file and downloaded only on that page.
//
// How to add a page script:
//
//   1. Copy this file to scripts/pages/<name>.js (e.g. home.js, about.js, pricing.js).
//
//   2. Export an init function and put the page's code in it:
//
//        export function init() {
//          initHero();
//          initPricingToggle();
//        }
//
//        function initHero() {
//          const hero = document.querySelector('[data-hero]');
//          if (!hero) return;
//          // ...
//        }
//
//   3. Register it in the pages map in scripts/main.js:
//
//        const pages = {
//          home: () => import('./pages/home.js'),
//        };
//
//   4. In Webflow, open the page settings and add a custom attribute on the Body:
//        name: data-page    value: home
//
//   5. Push to main. The GitHub Action builds scripts-dist/ for you.
//
// To reuse a site-wide utility on this page, import it from '../core/', e.g.
//   import { initTabs } from '../core/tabs.js';
//
// This file is not registered in main.js, so it is never built or loaded.
