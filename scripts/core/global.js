import { initPopup } from './popup.js';
import { initAccordion } from './accordion.js';
import { initMarquee } from './marquee.js';
import { initCounter } from './counter.js';
import { initTabs } from './tabs.js';
import { initReadtime } from './readtime.js';
import { initCompare } from './compare.js';
import { initCopy } from './copy.js';
import { initShare } from './share.js';
import { initYear } from './year.js';

// Site-wide utilities, run on every page. Each one is attribute-based, so it does nothing on a
// page without its attributes. New site-wide behaviour goes here or in its own core/ module.
//
// main.js is a module script, so this runs after the HTML is parsed: the DOM is ready here.

initPopup();       // [tc-popup-trigger] / [tc-popup] / [tc-popup-close]
initAccordion();   // [tc-accordion]
initMarquee();     // [tc-marquee]
initCounter();     // [tc-odo]
initReadtime();    // [tc-readtime-source] / [tc-readtime-target]
initTabs();        // [tc-tabs] / [tc-tab-link] / [tc-tab-pane]
initCompare();     // [tc-compare]
initCopy();        // [tc-copy]
initShare();       // [tc-share]
initYear();        // [tc-year]
