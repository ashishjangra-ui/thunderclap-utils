/*
 * Copy to clipboard
 *
 * <button tc-copy="url">Copy link</button>                    copies the page URL
 * <button tc-copy tc-copy-text="SAVE20">Copy code</button>    copies fixed text
 * <button tc-copy="coupon">Copy</button>                      copies the text of [tc-copy-source="coupon"]
 * <button tc-copy>Copy</button>                               copies the nearest [tc-copy-source] (works in CMS lists)
 *
 * Feedback: the button gets is_copied for 2 seconds, and a [tc-copy-label] inside it
 * (or the button itself, if it only has text) shows "Copied!" in the meantime.
 */
const ATTR = 'tc-copy';
const TEXT_ATTR = 'tc-copy-text';
const SOURCE_ATTR = 'tc-copy-source';
const LABEL_ATTR = 'tc-copy-label';
const SUCCESS_ATTR = 'tc-copy-success';
const DURATION_ATTR = 'tc-copy-duration';

const COPIED_CLASS = 'is_copied';
const ERROR_CLASS = 'is_error';
const DEFAULT_SUCCESS = 'Copied!';
const DEFAULT_DURATION = 2; // seconds the "Copied!" state stays on

export function initCopy() {
  // stop if this already ran on the page
  if (window.tcCopyReady) return;
  window.tcCopyReady = true;

  // make div triggers usable with the keyboard
  document.querySelectorAll(`[${ATTR}]`).forEach(makeButton);

  // one click listener for every copy button on the page
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest(`[${ATTR}]`);
    if (!trigger) return;
    e.preventDefault(); // link blocks used as copy buttons shouldn't navigate

    const text = getText(trigger);
    if (text === null) {
      console.warn('[thunderclap] Nothing to copy for', trigger);
      return;
    }
    copyText(text).then((ok) => {
      showFeedback(trigger, ok);
      if (ok) trigger.dispatchEvent(new CustomEvent('tc:copy', { bubbles: true, detail: { text } }));
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const trigger = e.target.closest(`[${ATTR}][role="button"]`);
    if (!trigger) return;
    e.preventDefault(); // stops Space from scrolling the page
    trigger.click();
  });
}

// Work out what a button should copy
function getText(trigger) {
  if (trigger.hasAttribute(TEXT_ATTR)) return trigger.getAttribute(TEXT_ATTR);

  const name = trigger.getAttribute(ATTR).trim();
  if (name === 'url') return window.location.href;

  const selector = name ? `[${SOURCE_ATTR}="${CSS.escape(name)}"]` : `[${SOURCE_ATTR}]`;
  const source = findNearest(trigger, selector);
  if (!source) return null;

  // form fields copy what's typed in them, everything else copies its visible text
  if ('value' in source && source.tagName !== 'BUTTON') return source.value;
  return source.innerText.trim();
}

/**
 * The source closest to the trigger: first inside the trigger's own parent, then its
 * grandparent, and so on. In a CMS list this finds the source in the same item.
 */
export function findNearest(from, selector) {
  for (let el = from; el; el = el.parentElement) {
    const match = el.querySelector(selector);
    if (match) return match;
  }
  return null;
}

/** Copies text. Resolves to true if it worked. Used by share.js too. */
export function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text).then(
      () => true,
      () => legacyCopy(text),
    );
  }
  return Promise.resolve(legacyCopy(text));
}

// Older browsers and http:// pages: copy through a hidden textarea
function legacyCopy(text) {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

/** Shows the "Copied!" state on a button, then puts it back. Used by share.js too. */
export function showFeedback(trigger, ok = true) {
  const stateClass = ok ? COPIED_CLASS : ERROR_CLASS;
  const seconds = parseFloat(trigger.getAttribute(DURATION_ATTR));
  const durationMs = (Number.isFinite(seconds) ? seconds : DEFAULT_DURATION) * 1000;

  // the text to swap: a [tc-copy-label] inside, or the button itself if it has no child elements
  const label = trigger.querySelector(`[${LABEL_ATTR}]`) || (trigger.children.length ? null : trigger);
  const message = ok ? trigger.getAttribute(SUCCESS_ATTR) || DEFAULT_SUCCESS : 'Copy failed';

  // clicking again while "Copied!" is showing restarts the timer instead of stacking
  clearTimeout(trigger._tcCopyTimer);
  if (label && trigger._tcCopyOriginal === undefined) trigger._tcCopyOriginal = label.textContent;

  trigger.classList.remove(COPIED_CLASS, ERROR_CLASS);
  trigger.classList.add(stateClass);
  if (label) label.textContent = message;
  announce(message);

  trigger._tcCopyTimer = setTimeout(() => {
    trigger.classList.remove(stateClass);
    if (label && trigger._tcCopyOriginal !== undefined) label.textContent = trigger._tcCopyOriginal;
    trigger._tcCopyOriginal = undefined;
  }, durationMs);
}

// Screen readers hear "Copied!" even though focus stays on the button
let liveRegion = null;
function announce(message) {
  if (!liveRegion) {
    liveRegion = document.createElement('div');
    liveRegion.setAttribute('aria-live', 'polite');
    liveRegion.style.cssText =
      'position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0';
    document.body.appendChild(liveRegion);
  }
  liveRegion.textContent = '';
  setTimeout(() => (liveRegion.textContent = message), 50); // a change is what gets read out
}

/** Gives a div or link block button behaviour for keyboard and screen reader users. */
export function makeButton(el) {
  if (el.tagName === 'BUTTON' || (el.tagName === 'A' && el.hasAttribute('href'))) return;
  el.setAttribute('role', 'button');
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
}
