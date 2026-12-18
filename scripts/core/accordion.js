const ATTR = 'tc-accordion';
const SINGLE_ATTR = 'tc-accordion-single';
const INITIAL_ATTR = 'tc-accordion-initial';
const ACTIVE_CLASS = 'is_active';
const DURATION = 300; // open/close speed in milliseconds

export function initAccordion() {
  // stop if this already ran on the page
  if (window.tcAccordionReady) return;
  window.tcAccordionReady = true;

  // 1. put every item in its starting state (closed, unless it already has is_active)
  document.querySelectorAll(`[${ATTR}="item"]`).forEach(setupItem);

  // 2. open the starting item of each group, if tc-accordion-initial is set
  document.querySelectorAll(`[${ATTR}="group"]`).forEach((group) => {
    const number = parseInt(group.getAttribute(INITIAL_ATTR));
    if (!number) return;

    const item = getItems(group)[number - 1]; // "1" means the first item, which is index 0
    if (item) openItem(item, false);
  });

  // 3. one click listener for every accordion on the page
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest(`[${ATTR}="trigger"]`);
    if (!trigger) return;

    const item = trigger.closest(`[${ATTR}="item"]`);
    if (!item) return;

    if (item.classList.contains(ACTIVE_CLASS)) {
      closeItem(item);
    } else {
      openItem(item);
    }
  });

  // 4. Enter and Space open triggers that aren't real buttons
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;

    const trigger = e.target.closest(`[${ATTR}="trigger"][role="button"]`);
    if (!trigger) return;

    e.preventDefault(); // stops Space from scrolling the page
    trigger.click();
  });
}

// Set an item's starting state and accessibility attributes
function setupItem(item) {
  const trigger = getPart(item, 'trigger');
  const content = getPart(item, 'content');
  if (!trigger || !content) return;

  // make the trigger usable with the keyboard if it's a div
  if (trigger.tagName !== 'BUTTON') {
    trigger.setAttribute('role', 'button');
    trigger.setAttribute('tabindex', '0');
  }

  content.style.overflow = 'hidden';
  content.style.transition = `height ${DURATION}ms ease`;

  // after opening finishes, switch to "auto" so the content can resize freely
  content.addEventListener('transitionend', (e) => {
    if (e.target === content && item.classList.contains(ACTIVE_CLASS)) {
      content.style.height = 'auto';
    }
  });

  const isOpen = item.classList.contains(ACTIVE_CLASS);
  content.style.height = isOpen ? 'auto' : '0px';
  content.inert = !isOpen; // closed content can't be tabbed into or read out
  trigger.setAttribute('aria-expanded', String(isOpen));
}

function openItem(item, animate = true) {
  // in a "single" group, close every other open item first
  const group = item.closest(`[${ATTR}="group"]`);
  if (group && group.hasAttribute(SINGLE_ATTR)) {
    getItems(group).forEach((other) => {
      if (other !== item && other.classList.contains(ACTIVE_CLASS)) closeItem(other);
    });
  }

  item.classList.add(ACTIVE_CLASS);
  getPart(item, 'trigger')?.setAttribute('aria-expanded', 'true');

  const content = getPart(item, 'content');
  if (!content) return;
  content.inert = false;

  if (animate && !prefersReducedMotion()) {
    // animate from the current height to the full height of the content
    content.style.height = `${content.scrollHeight}px`;
  } else {
    content.style.height = 'auto';
  }
}

function closeItem(item) {
  item.classList.remove(ACTIVE_CLASS);
  getPart(item, 'trigger')?.setAttribute('aria-expanded', 'false');

  const content = getPart(item, 'content');
  if (!content) return;
  content.inert = true;

  // CSS can't animate from "auto", so set the current height in pixels first
  content.style.height = `${content.offsetHeight}px`;
  content.offsetHeight; // forces the browser to apply that height before the next line
  content.style.height = '0px';
}

// All items that belong to a group
function getItems(group) {
  return group.querySelectorAll(`[${ATTR}="item"]`);
}

// The trigger or content inside one item
function getPart(item, part) {
  return item.querySelector(`[${ATTR}="${part}"]`);
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}