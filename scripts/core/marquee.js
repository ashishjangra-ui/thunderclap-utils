const ATTR = 'tc-marquee';
const DIRECTION_ATTR = 'tc-marquee-direction';
const MOBILE_DIRECTION_ATTR = 'tc-marquee-direction-mobile';
const SPEED_ATTR = 'tc-marquee-speed';
const PAUSE_ATTR = 'tc-marquee-pause';
const DRAGGABLE_ATTR = 'tc-marquee-draggable';
const COPY_ATTR = 'tc-marquee-copy';

const DEFAULT_SPEED = 50; // pixels per second
const MOBILE_QUERY = '(max-width: 767px)';
const DIRECTIONS = ['left', 'right', 'up', 'down'];
const FRICTION = 0.95; // how quickly a flick slows down (closer to 1 = glides longer)

export function initMarquee() {
  // stop if this already ran on the page
  if (window.tcMarqueeReady) return;
  window.tcMarqueeReady = true;

  // visitors who turned on "reduce motion" see a still list
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.querySelectorAll(`[${ATTR}]`).forEach(setupMarquee);
}

function setupMarquee(marquee) {
  const list = marquee.firstElementChild;
  if (!list) return;

  // 1. wrap the list in a "track": the part that moves, holding the list and its copies
  const track = document.createElement('div');
  marquee.appendChild(track);
  track.appendChild(list);
  marquee.style.overflow = 'hidden';

  let animation = null;
  let lastSize = '';
  // details of the current build, shared with the drag code
  const state = { distance: 0, duration: 0, vertical: false, reverse: false };

  // 2. build (or rebuild) the copies and the animation
  function build() {
    const direction = getDirection(marquee);
    const vertical = direction === 'up' || direction === 'down';

    // remove copies from a previous build
    track.querySelectorAll(`[${COPY_ATTR}]`).forEach((copy) => copy.remove());

    // the track lines up the list and its copies, using the list's own gap
    const listStyle = getComputedStyle(list);
    const gap = parseFloat(vertical ? listStyle.rowGap : listStyle.columnGap) || 0;
    track.style.display = 'flex';
    track.style.flexDirection = vertical ? 'column' : 'row';
    track.style.gap = `${gap}px`;
    track.style.width = vertical ? '' : 'max-content';

    // distance = one list plus one gap: moving exactly this far lines up the next copy perfectly
    const listSize = vertical ? list.offsetHeight : list.offsetWidth;
    const distance = listSize + gap;
    if (distance <= gap) return; // list is hidden or empty, nothing to animate

    // add enough copies to always cover the visible area, plus one extra
    const visibleSize = vertical ? marquee.clientHeight : marquee.clientWidth;
    const copies = Math.ceil(visibleSize / distance) + 1;
    for (let i = 0; i < copies; i++) {
      track.appendChild(makeCopy(list));
    }

    // keep the current position if we're rebuilding, so it doesn't jump back to the start
    const progress = animation && state.duration ? (animation.currentTime % state.duration) / state.duration : 0;
    const wasPaused = animation ? animation.playState === 'paused' : false;
    if (animation) animation.cancel();

    // 3. move the track by `distance`, forever, at a constant speed
    const speed = parseFloat(marquee.getAttribute(SPEED_ATTR)) || DEFAULT_SPEED;
    const duration = (distance / speed) * 1000; // milliseconds
    const axis = vertical ? 'Y' : 'X';
    const start = `translate${axis}(0px)`;
    const end = `translate${axis}(${-distance}px)`;
    const reverse = direction === 'right' || direction === 'down';

    animation = track.animate([{ transform: reverse ? end : start }, { transform: reverse ? start : end }], {
      duration,
      iterations: Infinity,
      easing: 'linear',
    });
    animation.currentTime = progress * duration;
    if (wasPaused) animation.pause();

    Object.assign(state, { distance, duration, vertical, reverse });

    // let the page scroll normally in the other direction while dragging on touch screens
    if (marquee.hasAttribute(DRAGGABLE_ATTR)) {
      marquee.style.touchAction = vertical ? 'pan-x' : 'pan-y';
    }
  }

  build();

  // 4. rebuild when the width or the list size changes (resizing, images loading)
  const observer = new ResizeObserver(() => {
    const size = `${marquee.clientWidth}x${list.offsetWidth}x${list.offsetHeight}`;
    if (size === lastSize) return;
    lastSize = size;
    build();
  });
  lastSize = `${marquee.clientWidth}x${list.offsetWidth}x${list.offsetHeight}`;
  observer.observe(marquee);
  observer.observe(list);

  // 5. switch direction when crossing the mobile breakpoint
  if (marquee.hasAttribute(MOBILE_DIRECTION_ATTR)) {
    window.matchMedia(MOBILE_QUERY).addEventListener('change', build);
  }

  // 6. pause on hover
  let hovering = false;
  let dragging = false;
  let gliding = false;

  // play again, unless something should keep it still
  function resume() {
    const pausedByHover = hovering && marquee.hasAttribute(PAUSE_ATTR);
    if (animation && !dragging && !gliding && !pausedByHover) animation.play();
  }

  marquee.addEventListener('mouseenter', () => {
    hovering = true;
    if (marquee.hasAttribute(PAUSE_ATTR)) animation?.pause();
  });
  marquee.addEventListener('mouseleave', () => {
    hovering = false;
    resume();
  });

  // 7. dragging
  if (marquee.hasAttribute(DRAGGABLE_ATTR)) {
    setupDrag();
  }

  function setupDrag() {
    let lastPos = 0;
    let lastTime = 0;
    let velocity = 0; // pixels per millisecond
    let moved = 0; // total distance dragged, to tell a drag from a click
    let glideFrame = null;

    marquee.style.cursor = 'grab';
    marquee.style.userSelect = 'none';

    // the pointer's position along the marquee's direction
    const pointerPos = (e) => (state.vertical ? e.clientY : e.clientX);

    // move the content by `px` on screen by shifting the animation's time
    function moveBy(px) {
      if (!animation) return;
      const forward = state.reverse ? px : -px; // dragging with the direction moves it "forward"
      const time = animation.currentTime + (forward / state.distance) * state.duration;
      animation.currentTime = ((time % state.duration) + state.duration) % state.duration; // wrap around
    }

    marquee.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return; // left mouse button or touch only
      dragging = true;
      gliding = false;
      cancelAnimationFrame(glideFrame);
      animation?.pause();

      lastPos = pointerPos(e);
      lastTime = performance.now();
      velocity = 0;
      moved = 0;

      marquee.style.cursor = 'grabbing';
    });

    marquee.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const pos = pointerPos(e);
      const now = performance.now();
      const delta = pos - lastPos;

      moveBy(delta);
      moved += Math.abs(delta);

      // once it's clearly a drag, keep receiving moves even if the pointer leaves the marquee
      // (capturing straight away would stop clicks reaching links inside)
      if (moved > 5 && !marquee.hasPointerCapture(e.pointerId)) {
        marquee.setPointerCapture(e.pointerId);
      }
      if (now > lastTime) velocity = delta / (now - lastTime);

      lastPos = pos;
      lastTime = now;
    });

    function endDrag() {
      if (!dragging) return;
      dragging = false;
      marquee.style.cursor = 'grab';

      // if the pointer stopped before letting go, don't fling
      if (performance.now() - lastTime > 100) velocity = 0;
      glide();
    }
    marquee.addEventListener('pointerup', endDrag);
    marquee.addEventListener('pointercancel', endDrag);

    // keep moving after a flick, slowing down each frame, then carry on as normal
    function glide() {
      gliding = true;
      let previous = performance.now();

      function step(now) {
        const elapsed = now - previous;
        previous = now;
        velocity *= Math.pow(FRICTION, elapsed / 16.67); // same slowdown at any frame rate

        if (Math.abs(velocity) < 0.02) {
          gliding = false;
          resume();
          return;
        }
        moveBy(velocity * elapsed);
        glideFrame = requestAnimationFrame(step);
      }
      glideFrame = requestAnimationFrame(step);
    }

    // a drag shouldn't count as a click on a link inside the marquee
    marquee.addEventListener(
      'click',
      (e) => {
        if (moved > 5) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      true,
    );

    // stop the browser's own image and link dragging
    marquee.addEventListener('dragstart', (e) => e.preventDefault());
  }
}

// The direction to use right now, taking the mobile setting into account
function getDirection(marquee) {
  const mobileDirection = marquee.getAttribute(MOBILE_DIRECTION_ATTR);
  const isMobile = window.matchMedia(MOBILE_QUERY).matches;
  const direction = isMobile && mobileDirection ? mobileDirection : marquee.getAttribute(DIRECTION_ATTR);
  return DIRECTIONS.includes(direction) ? direction : 'left';
}

// A copy of the list that screen readers and the keyboard skip, but the mouse can still click
function makeCopy(list) {
  const copy = list.cloneNode(true);
  copy.setAttribute(COPY_ATTR, '');
  copy.setAttribute('aria-hidden', 'true');
  copy.removeAttribute('id');
  // links in copies stay clickable, but the Tab key skips them
  copy.querySelectorAll('a, button, input, select, textarea, [tabindex]').forEach((el) => {
    el.setAttribute('tabindex', '-1');
  });
  copy.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id')); // ids must be unique
  return copy;
}