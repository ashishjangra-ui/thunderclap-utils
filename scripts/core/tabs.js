const GROUP_ATTR = 'tc-tabs';
const LINK_ATTR = 'tc-tab-link';
const PANE_ATTR = 'tc-tab-pane';
const PROGRESS_ATTR = 'tc-tab-progress';
const AUTOPLAY_ATTR = 'tc-tabs-autoplay';
const PAUSE_ATTR = 'tc-tabs-pause';
const INITIAL_ATTR = 'tc-tabs-initial';
const ACTIVE_CLASS = 'is_active';
const PAUSED_CLASS = 'is_paused';

export function initTabs() {
  // stop if this already ran on the page
  if (window.tcTabsReady) return;
  window.tcTabsReady = true;

  document.querySelectorAll(`[${GROUP_ATTR}]`).forEach(setupGroup);
}

function setupGroup(group) {
  // links and panes are matched by order: link 1 opens pane 1, and so on
  const links = [...group.querySelectorAll(`[${LINK_ATTR}]`)];
  const panes = [...group.querySelectorAll(`[${PANE_ATTR}]`)];
  if (!links.length || !panes.length) return;

  let current = -1; // index of the active tab
  let elapsed = 0; // milliseconds the active tab has been showing (for autoplay)
  let started = false; // becomes true the first time the tabs scroll into view (autoplay only)

  /* ---------- 1. accessibility setup ---------- */

  links[0].parentElement.setAttribute('role', 'tablist');
  links.forEach((link, i) => {
    link.setAttribute('role', 'tab');
    if (panes[i]) {
      panes[i].setAttribute('role', 'tabpanel');
    }
  });

  /* ---------- 2. switching tabs ---------- */

  function activate(index, { focus = false } = {}) {
    if (index === current) return;
    current = index;

    links.forEach((link, i) => {
      const active = i === index;
      link.classList.toggle(ACTIVE_CLASS, active);
      link.setAttribute('aria-selected', String(active));
      link.setAttribute('tabindex', active ? '0' : '-1'); // only the active tab is in the Tab order

      // the progress bar only runs once autoplay has started; CSS does the actual filling
      const bar = link.querySelector(`[${PROGRESS_ATTR}]`);
      bar?.classList.toggle(ACTIVE_CLASS, active && started);
      if (!active) bar?.classList.remove(PAUSED_CLASS);
    });

    panes.forEach((pane, i) => {
      const active = i === index;
      pane.classList.toggle(ACTIVE_CLASS, active);
      pane.style.display = active ? '' : 'none';
    });

    if (focus) links[index].focus();
    elapsed = 0; // restart the autoplay timer for the new tab
  }

  // start on tc-tabs-initial (1 = first tab), or a link that already has is_active, or the first
  const initial = parseInt(group.getAttribute(INITIAL_ATTR)) - 1;
  const preset = links.findIndex((t) => t.classList.contains(ACTIVE_CLASS));
  activate(links[initial] ? initial : Math.max(preset, 0));

  /* ---------- 3. clicks and keyboard ---------- */

  links.forEach((link, i) => {
    link.addEventListener('click', (e) => {
      e.preventDefault(); // link blocks used as tab links shouldn't navigate
      activate(i);
    });

    link.addEventListener('keydown', (e) => {
      const last = links.length - 1;
      const keys = {
        ArrowRight: i === last ? 0 : i + 1,
        ArrowDown: i === last ? 0 : i + 1,
        ArrowLeft: i === 0 ? last : i - 1,
        ArrowUp: i === 0 ? last : i - 1,
        Home: 0,
        End: last,
      };
      if (e.key in keys) {
        e.preventDefault(); // stop the page scrolling
        activate(keys[e.key], { focus: true });
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activate(i);
      }
    });
  });

  /* ---------- 4. autoplay ---------- */

  const seconds = parseFloat(group.getAttribute(AUTOPLAY_ATTR));
  if (!seconds) return; // no autoplay on this group

  // CSS can use this to fill the bar in exactly the autoplay time: var(--tc-tab-duration)
  group.style.setProperty('--tc-tab-duration', `${seconds}s`);

  const durationMs = seconds * 1000;
  let hovering = false;
  let onScreen = false;
  let lastTime = null;

  const isPaused = () => !onScreen || document.hidden || (hovering && group.hasAttribute(PAUSE_ATTR));

  // tell CSS when to freeze the bar: is_paused goes on the active progress bar
  function updatePaused() {
    const bar = links[current].querySelector(`[${PROGRESS_ATTR}]`);
    bar?.classList.toggle(PAUSED_CLASS, started && isPaused());
  }

  // runs every frame: adds up time while playing, switches tab when the time is up
  function tick(now) {
    const step = lastTime === null ? 0 : now - lastTime;
    lastTime = now;

    // ignore big jumps, e.g. after coming back to a browser tab that was in the background
    if (started && !isPaused() && step < 100) elapsed += step;

    if (elapsed >= durationMs) {
      activate((current + 1) % links.length); // after the last tab, go back to the first
    }
    updatePaused();
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // pause on hover
  group.addEventListener('mouseenter', () => (hovering = true));
  group.addEventListener('mouseleave', () => (hovering = false));
  document.addEventListener('visibilitychange', updatePaused);

  // start the first time the tabs come into view; pause whenever they leave
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen && !started) {
      started = true;
      links[current].querySelector(`[${PROGRESS_ATTR}]`)?.classList.add(ACTIVE_CLASS);
    }
    updatePaused();
  }).observe(group);
}