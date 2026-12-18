/*
 * Read time
 *
 * Blog post page:
 *   <span tc-readtime-target>5</span> min read
 *   <div tc-readtime-source> ...rich text... </div>
 *
 * Blog list (CMS collection list): put both inside each item. Each target uses the source
 * nearest to it, so every card shows its own post's time. The source can be a hidden
 * (display: none) rich text field bound to the post body.
 *   <div class="blog_item">
 *     <span tc-readtime-target>5</span> min read
 *     <div tc-readtime-source style="display:none"> ...post body... </div>
 *   </div>
 *
 * Options (on the target, or on any wrapper around it, e.g. <body>):
 *   tc-readtime-wpm="230"           words per minute (default 200)
 *   tc-readtime-image-seconds="12"  extra seconds per image in the source (default 0)
 *   tc-readtime-format="{n} min read"  output text; {n} is the number (default: just the number)
 *
 * Inside the source, add tc-readtime-ignore to anything that shouldn't count (captions, author box).
 * Code embeds (<script>, <style>) are never counted.
 *
 * Content added later (CMS load more, filters): call window.tcReadtime.refresh()
 */
const SOURCE_ATTR = 'tc-readtime-source';
const TARGET_ATTR = 'tc-readtime-target';
const WPM_ATTR = 'tc-readtime-wpm';
const IMAGE_ATTR = 'tc-readtime-image-seconds';
const FORMAT_ATTR = 'tc-readtime-format';
const IGNORE_ATTR = 'tc-readtime-ignore';

const DEFAULTS = { wpm: 200, imageSeconds: 0, format: '{n}' }; // 200 = average adult reading speed

export function initReadtime() {
  // stop if this already ran on the page
  if (window.tcReadtimeReady) return;
  window.tcReadtimeReady = true;

  window.tcReadtime = { refresh: updateAll };
  updateAll();
}

function updateAll() {
  document.querySelectorAll(`[${TARGET_ATTR}]`).forEach(updateTarget);
}

function updateTarget(target) {
  // a named target uses the source with the same name; an unnamed one uses the nearest source
  const name = target.getAttribute(TARGET_ATTR).trim();
  const selector = name ? `[${SOURCE_ATTR}="${CSS.escape(name)}"]` : `[${SOURCE_ATTR}]`;
  const source = findNearest(target, selector);
  if (!source) return;

  const wpm = readNumber(target, WPM_ATTR) || DEFAULTS.wpm;
  const imageSeconds = readNumber(target, IMAGE_ATTR) ?? DEFAULTS.imageSeconds;
  const format = target.closest(`[${FORMAT_ATTR}]`)?.getAttribute(FORMAT_ATTR) || DEFAULTS.format;

  const { words, images } = measure(source);
  const seconds = (words / wpm) * 60 + images * imageSeconds;
  const minutes = Math.max(1, Math.round(seconds / 60)); // never show "0 min"

  target.textContent = format.replace('{n}', minutes);
  target.setAttribute('data-tc-words', words); // handy for checking the count in DevTools
}

// Count words and images in a source, skipping code embeds and anything marked to ignore
function measure(source) {
  const copy = source.cloneNode(true);
  copy.querySelectorAll(`script, style, noscript, template, [${IGNORE_ATTR}]`).forEach((el) => el.remove());

  // split the text wherever there's whitespace, and ignore empty pieces
  const words = copy.textContent.trim().split(/\s+/).filter(Boolean).length;
  const images = copy.querySelectorAll('img').length;
  return { words, images };
}

// The nearest match: inside the target's parent first, then its grandparent, and so on.
// In a CMS list that's the source in the same item; on a post page it's the article.
function findNearest(from, selector) {
  for (let el = from.parentElement; el; el = el.parentElement) {
    const match = el.querySelector(selector);
    if (match) return match;
  }
  return null;
}

// A number set on the element or any wrapper around it, or null
function readNumber(el, attr) {
  const value = parseFloat(el.closest(`[${attr}]`)?.getAttribute(attr));
  return Number.isFinite(value) ? value : null;
}
