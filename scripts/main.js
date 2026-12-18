import { initPopup } from './core/popup.js';
import { initAccordion } from './core/accordion.js';
import { initMarquee } from './core/marquee.js';
import { initCounter } from './core/counter.js';
import { initTabs } from './core/tabs.js';
import { initReadtime } from './core/readtime.js';
import { initCompare } from './core/compare.js';
import { initCopy } from './core/copy.js';
import { initShare } from './core/share.js';
import { initYear } from './core/year.js';

// Page modules, loaded only on the page that needs them. Set the key on the Webflow page body:
// <body data-page="home">. Pages without data-page only get the core utilities above.
const pages = {
  home: () => import('./pages/home.js'),
};

// Core utilities: attribute-based, so each one does nothing on pages without its attributes.
function initCore() {
  initPopup();
  initAccordion();
  initMarquee();
  initCounter();
  initReadtime();
  initTabs();
  initCompare();
  initCopy();
  initShare();
  initYear();
}

function init() {
  initCore();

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
