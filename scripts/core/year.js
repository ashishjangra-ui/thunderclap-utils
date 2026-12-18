/*
 * Current year
 *
 * © <span tc-year>2024</span> Thunderclap                  -> © 2026 Thunderclap
 * © <span tc-year tc-year-start="2019">2019</span>         -> © 2019–2026
 *
 * Put a real year inside the element in Webflow, so the page still reads right with JS off.
 */
const ATTR = 'tc-year';
const START_ATTR = 'tc-year-start';
const SEPARATOR_ATTR = 'tc-year-separator';

const DEFAULT_SEPARATOR = '–'; // en dash, the correct mark for a range

export function initYear() {
  // stop if this already ran on the page
  if (window.tcYearReady) return;
  window.tcYearReady = true;

  const year = new Date().getFullYear();

  document.querySelectorAll(`[${ATTR}]`).forEach((el) => {
    const start = parseInt(el.getAttribute(START_ATTR));
    const separator = el.getAttribute(SEPARATOR_ATTR) ?? DEFAULT_SEPARATOR;

    // only show a range if the start year is in the past
    el.textContent = start && start < year ? `${start}${separator}${year}` : String(year);
  });
}
