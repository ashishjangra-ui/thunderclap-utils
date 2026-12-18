const ATTR = 'tc-odo';
const START_ATTR = 'tc-odo-start';
const END_ATTR = 'tc-odo-end';
const DURATION_ATTR = 'tc-odo-duration';
const DELAY_ATTR = 'tc-odo-delay';
const SEPARATOR_ATTR = 'tc-odo-separator';
const STAGGER_ATTR = 'tc-odo-stagger';

const DEFAULTS = { start: 0, delay: 0, separator: '', stagger: 0.1 }; // no separator unless tc-odo-separator is set
const EASING = 'cubic-bezier(0.33, 1, 0.68, 1)'; // fast start, gentle stop
const MAX_ROLL_STEPS = 20; // the most digits a single column rolls through

// Each style of counter. To add one: write a function and add it here.
// It receives the element and its options, shows the start state, and returns a play() function.
const STYLES = {
  count: setupCount,
  roll: setupRoll,
  slide: setupSlide,
};

export function initCounter() {
  // stop if this already ran on the page
  if (window.tcCounterReady) return;
  window.tcCounterReady = true;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const players = new Map(); // element -> its play() function

  // play each counter once, when at least half of it is on screen
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target); // only once
        players.get(entry.target)();
      });
    },
    { threshold: 0.5 },
  );

  document.querySelectorAll(`[${ATTR}]`).forEach((el) => {
    const options = readOptions(el);
    if (!options) return; // no valid end number

    // reduced motion: just show the final number
    if (reducedMotion) {
      el.textContent = format(options.end, options);
      return;
    }

    const setup = STYLES[el.getAttribute(ATTR)] || STYLES.count;
    const play = setup(el, options);
    players.set(el, () => setTimeout(play, options.delay * 1000));
    observer.observe(el);
  });
}

/* ---------- style: count (the number itself counts up) ---------- */

function setupCount(el, options) {
  el.textContent = format(options.start, options);

  return function play() {
    const startTime = performance.now();
    const durationMs = (options.duration ?? 2) * 1000;

    function frame(now) {
      const progress = Math.min((now - startTime) / durationMs, 1); // 0 -> 1
      const eased = 1 - Math.pow(1 - progress, 3); // same curve as EASING
      const value = options.start + (options.end - options.start) * eased;

      el.textContent = format(value, options);
      if (progress < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };
}

/* ---------- style: roll (each digit rolls like a mechanical odometer) ---------- */

function setupRoll(el, options) {
  const endText = format(options.end, options);
  const digitCount = endText.replace(/\D/g, '').length;
  // the start number, padded with zeros so it has as many digits as the end number
  const startDigits = format(options.start, { ...options, separator: '' })
    .replace(/\D/g, '')
    .padStart(digitCount, '0');

  // work in whole numbers so decimals roll correctly: 98.5 becomes 985
  const scale = Math.pow(10, options.decimals);
  const startWhole = Math.round(options.start * scale);
  const endWhole = Math.round(options.end * scale);

  el.textContent = '';
  el.style.fontVariantNumeric = 'tabular-nums'; // every digit the same width, so nothing wobbles

  const visual = document.createElement('span');
  visual.setAttribute('aria-hidden', 'true');
  visual.style.display = 'inline-flex';
  el.append(visual, screenReaderText(endText));

  const strips = [];
  let digitIndex = 0;

  for (const char of endText) {
    // separators and decimal points stay still
    if (!/\d/.test(char)) {
      const span = document.createElement('span');
      span.textContent = char;
      visual.appendChild(span);
      continue;
    }

    const from = Number(startDigits[digitIndex]);
    const to = Number(char);
    const place = digitCount - 1 - digitIndex; // 0 = last digit, 1 = the one before it...
    const steps = rollSteps(startWhole, endWhole, place, from, to);
    digitIndex++;

    const column = document.createElement('span');
    column.style.cssText = 'position:relative;display:inline-block;overflow:hidden';

    // an invisible copy of the final digit gives the column its size
    const sizer = document.createElement('span');
    sizer.textContent = char;
    sizer.style.visibility = 'hidden';

    // the strip of digits that slides up: from, from+1, ... to
    const strip = document.createElement('span');
    strip.style.cssText = 'position:absolute;top:0;left:0;width:100%;text-align:center';
    for (let i = 0; i <= steps; i++) {
      const digit = document.createElement('span');
      digit.style.display = 'block';
      digit.textContent = (from + i) % 10;
      strip.appendChild(digit);
    }

    column.append(sizer, strip);
    visual.appendChild(column);
    strips.push({ strip, steps });
  }

  return function play() {
    strips.forEach(({ strip, steps }) => {
      const end = `translateY(-${(steps / (steps + 1)) * 100}%)`; // show the last digit in the strip
      strip.animate([{ transform: 'translateY(0)' }, { transform: end }], {
        duration: (options.duration ?? 2) * 1000,
        easing: EASING,
        fill: 'forwards', // stay on the final digit
      });
    });
  };
}

// How many digits one column rolls through. The ones column changes most,
// so it's capped; the cap keeps the same final digit.
function rollSteps(start, end, place, from, to) {
  const size = Math.pow(10, place);
  const total = Math.abs(Math.floor(end / size) - Math.floor(start / size));
  if (total <= MAX_ROLL_STEPS) return total;
  return MAX_ROLL_STEPS - 10 + ((to - from + 10) % 10);
}

/* ---------- style: slide (each character slides up into place, one after another) ---------- */

function setupSlide(el, options) {
  const text = format(options.end, options);

  el.textContent = '';
  const visual = document.createElement('span');
  visual.setAttribute('aria-hidden', 'true');
  visual.style.cssText = 'display:inline-flex;overflow:hidden'; // hides characters until they slide in
  el.append(visual, screenReaderText(text));

  const chars = [...text].map((char) => {
    const span = document.createElement('span');
    span.textContent = char;
    span.style.cssText = 'display:inline-block;white-space:pre;transform:translateY(100%)'; // start below
    visual.appendChild(span);
    return span;
  });

  return function play() {
    chars.forEach((span, i) => {
      span.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], {
        duration: (options.duration ?? 1) * 1000,
        delay: i * options.stagger * 1000, // each character starts a little after the previous one
        easing: 'cubic-bezier(0.5, 1, 0.89, 1)', // same as GSAP's power2.out
        fill: 'forwards',
      });
    });
  };
}

/* ---------- shared helpers ---------- */

function readOptions(el) {
  // the end number comes from tc-odo-end, or from the element's own text
  const end = toNumber(el.getAttribute(END_ATTR) ?? el.textContent);
  if (end === null) return null;

  const endText = el.getAttribute(END_ATTR) ?? el.textContent;
  const decimals = (endText.split('.')[1] || '').replace(/\D/g, '').length;

  return {
    start: toNumber(el.getAttribute(START_ATTR)) ?? DEFAULTS.start,
    end,
    duration: toNumber(el.getAttribute(DURATION_ATTR)), // null = each style uses its own default
    delay: toNumber(el.getAttribute(DELAY_ATTR)) ?? DEFAULTS.delay,
    separator: el.getAttribute(SEPARATOR_ATTR) ?? DEFAULTS.separator,
    stagger: toNumber(el.getAttribute(STAGGER_ATTR)) ?? DEFAULTS.stagger,
    decimals,
  };
}

// "1,200" -> 1200, "" or "abc" -> null
function toNumber(text) {
  if (text == null) return null;
  const number = parseFloat(String(text).replace(/[^\d.-]/g, ''));
  return Number.isFinite(number) ? number : null;
}

// 1200 -> "1,200" (with the chosen separator and decimal places)
function format(value, { decimals, separator }) {
  const fixed = value.toFixed(decimals);
  const [whole, fraction] = fixed.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
  return fraction ? `${grouped}.${fraction}` : grouped;
}

// Text only screen readers see, so they read "1,200" once instead of every rolling digit
function screenReaderText(text) {
  const span = document.createElement('span');
  span.textContent = text;
  span.style.cssText =
    'position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0';
  return span;
}