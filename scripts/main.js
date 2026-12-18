// Each utility loads only when its attribute is on the page, so main.js stays tiny
// and a page downloads just the utilities it uses.
const utils = [
  ['[tc-popup-trigger], [tc-popup]', () => import('./core/popup.js').then((m) => m.initPopup())],
  ['[tc-accordion]', () => import('./core/accordion.js').then((m) => m.initAccordion())],
  ['[tc-marquee]', () => import('./core/marquee.js').then((m) => m.initMarquee())],
  ['[tc-odo]', () => import('./core/counter.js').then((m) => m.initCounter())],
  ['[tc-readtime-target]', () => import('./core/readtime.js').then((m) => m.initReadtime())],
  ['[tc-tabs]', () => import('./core/tabs.js').then((m) => m.initTabs())],
  ['[tc-compare]', () => import('./core/compare.js').then((m) => m.initCompare())],
  ['[tc-copy]', () => import('./core/copy.js').then((m) => m.initCopy())],
  ['[tc-share]', () => import('./core/share.js').then((m) => m.initShare())],
  ['[tc-year]', () => import('./core/year.js').then((m) => m.initYear())],
];

// Page modules, loaded only on the page that needs them. Set the key on the Webflow page body,
// e.g. <body data-page="home">, and register it here:
//   home: () => import('./pages/home.js'),
const pages = {};

function init() {
  for (const [selector, load] of utils) {
    if (document.querySelector(selector)) load().catch((err) => console.error(err));
  }

  const page = document.body.dataset.page;
  if (pages[page]) {
    pages[page]()
      .then((mod) => mod.init?.())
      .catch((err) => console.error(err));
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
