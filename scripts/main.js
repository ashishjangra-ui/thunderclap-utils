import { initPopup } from "./core/popup.js";
import { initAccordion } from "./core/accordion.js";
import { initMarquee } from "./core/marquee.js";
import { initCounter } from "./core/counter.js";
import { initTabs } from "./core/tabs.js";
import { initReadtime } from "./core/readtime.js";
import { initCompare } from './core/compare.js';
import { initCopy } from './core/copy.js';
import { initShare } from './core/share.js';
import { initYear } from './core/year.js';

function init() {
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

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
