const ATTR = 'tc-compare';
const AFTER_ATTR = 'tc-compare-after';
const HANDLE_ATTR = 'tc-compare-handle';
const START_ATTR = 'tc-compare-start';
const DIRECTION_ATTR = 'tc-compare-direction';
const HOVER_ATTR = 'tc-compare-hover';
const SMOOTH_ATTR = 'tc-compare-smooth';

const VAR_NAME = '--tc-compare'; // the position, e.g. "50%", for any custom CSS
const DRAGGING_CLASS = 'is_dragging';
const DEFAULT_START = 50; // percent
const DEFAULT_SMOOTH = 0.2; // 0.05 = very floaty, 1 = follows instantly
const KEY_STEP = 5; // percent moved per arrow key press

export function initCompare() {
  // stop if this already ran on the page
  if (window.tcCompareReady) return;
  window.tcCompareReady = true;

  document.querySelectorAll(`[${ATTR}]`).forEach(setupCompare);
}

function setupCompare(wrapper) {
  const after = wrapper.querySelector(`[${AFTER_ATTR}]`);
  if (!after) return;
  const handle = wrapper.querySelector(`[${HANDLE_ATTR}]`);

  const vertical = wrapper.getAttribute(DIRECTION_ATTR) === 'vertical';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const smooth = reducedMotion ? 1 : clamp(parseFloat(wrapper.getAttribute(SMOOTH_ATTR)) || DEFAULT_SMOOTH, 0.01, 1);

  let current = clamp(parseFloat(wrapper.getAttribute(START_ATTR)) || DEFAULT_START, 0, 100); // where it is now
  let target = current; // where it's heading
  let frame = null;

  /* ---------- 1. connect the layout to one CSS variable ---------- */

  // the after layer is cut off at the position; the handle sits on it
  // these read the variable, so each move only has to update the variable
  after.style.clipPath = vertical ? `inset(var(${VAR_NAME}) 0 0 0)` : `inset(0 0 0 var(${VAR_NAME}))`;
  if (handle) handle.style[vertical ? 'top' : 'left'] = `var(${VAR_NAME})`;

  wrapper.style.touchAction = vertical ? 'pan-x' : 'pan-y'; // the page can still scroll the other way
  wrapper.style.userSelect = 'none';
  wrapper.addEventListener('dragstart', (e) => e.preventDefault()); // no ghost images while dragging

  /* ---------- 2. drawing ---------- */

  function render() {
    wrapper.style.setProperty(VAR_NAME, `${current}%`);
    const slider = handle || wrapper;
    slider.setAttribute('aria-valuenow', Math.round(current));
  }

  // glide `current` towards `target` a little each frame, then stop the loop
  function animate() {
    let previous = performance.now();

    function step(now) {
      // the first frame's timestamp can be slightly earlier than performance.now(), so never go below 0
      const elapsed = Math.max(now - previous, 0);
      previous = now;

      // same feel at 60Hz and 120Hz: the share of the gap closed depends on time passed
      // smooth = 1 means "jump straight there"
      const amount = smooth >= 1 ? 1 : 1 - Math.pow(1 - smooth, elapsed / 16.67);
      current += (target - current) * amount;

      if (Math.abs(target - current) < 0.01) {
        current = target;
        render();
        frame = null;
        return;
      }
      render();
      frame = requestAnimationFrame(step);
    }

    if (!frame) frame = requestAnimationFrame(step);
  }

  function moveTo(percent) {
    target = clamp(percent, 0, 100);
    animate();
  }

  // the pointer's position as a percentage across (or down) the wrapper
  function percentFromPointer(e) {
    const rect = wrapper.getBoundingClientRect();
    return vertical ? ((e.clientY - rect.top) / rect.height) * 100 : ((e.clientX - rect.left) / rect.width) * 100;
  }

  render();

  /* ---------- 3. dragging (mouse, touch and pen) ---------- */

  let dragging = false;

  wrapper.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragging = true;
    wrapper.setPointerCapture(e.pointerId); // keep following even outside the wrapper
    wrapper.classList.add(DRAGGING_CLASS);
    moveTo(percentFromPointer(e)); // clicking anywhere jumps there
  });

  wrapper.addEventListener('pointermove', (e) => {
    const hoverMode = wrapper.hasAttribute(HOVER_ATTR) && e.pointerType === 'mouse';
    if (dragging || hoverMode) moveTo(percentFromPointer(e));
  });

  function stopDragging() {
    dragging = false;
    wrapper.classList.remove(DRAGGING_CLASS);
  }
  wrapper.addEventListener('pointerup', stopDragging);
  wrapper.addEventListener('pointercancel', stopDragging);

  /* ---------- 4. keyboard and screen readers ---------- */

  const slider = handle || wrapper;
  slider.setAttribute('role', 'slider');
  slider.setAttribute('tabindex', '0');
  slider.setAttribute('aria-valuemin', '0');
  slider.setAttribute('aria-valuemax', '100');
  slider.setAttribute('aria-orientation', vertical ? 'vertical' : 'horizontal');
  if (!slider.hasAttribute('aria-label')) slider.setAttribute('aria-label', 'Before and after comparison');

  slider.addEventListener('keydown', (e) => {
    const keys = {
      ArrowLeft: target - KEY_STEP,
      ArrowDown: target + (vertical ? KEY_STEP : -KEY_STEP),
      ArrowRight: target + KEY_STEP,
      ArrowUp: target + (vertical ? -KEY_STEP : KEY_STEP),
      Home: 0,
      End: 100,
    };
    if (!(e.key in keys)) return;
    e.preventDefault(); // stop the page scrolling
    moveTo(keys[e.key]);
  });
}

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);