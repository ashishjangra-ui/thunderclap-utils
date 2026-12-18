const TRIGGER_ATTR = 'tc-popup-trigger';
const POPUP_ATTR = 'tc-popup';
const CLOSE_ATTR = 'tc-popup-close';
const ACTIVE_CLASS = 'is_active';

export function initPopup() {
  // Remove href from all trigger elements on init
  document.querySelectorAll(`[${TRIGGER_ATTR}]`).forEach((el) => {
    const triggerValue = el.getAttribute(TRIGGER_ATTR);

    // Remove href only if attribute has a non-empty value
    if (triggerValue && el.hasAttribute('href')) {
      el.removeAttribute('href');
    }
  });

  // Single delegated listener on the document
  document.addEventListener('click', (e) => {
    const target = e.target;

    // Walk up the DOM to support nested elements inside a trigger/close element
    const triggerEl = target.closest(`[${TRIGGER_ATTR}]`);
    const closeEl = target.closest(`[${CLOSE_ATTR}]`);

    // Close takes priority (e.g. an element could technically be both)
    if (closeEl) {
      const name = closeEl.getAttribute(CLOSE_ATTR);
      closePopup(name);
      return;
    }

    if (triggerEl) {
      const name = triggerEl.getAttribute(TRIGGER_ATTR);
      openPopup(name);
    }
  });

  // Expose API globally for programmatic use if needed
  window.Popup = { open: openPopup, close: closePopup };
}

// Open a popup by name
function openPopup(name) {
  // Close all other open popups first
  document.querySelectorAll(`[${POPUP_ATTR}].${ACTIVE_CLASS}`).forEach((el) => {
    if (el.getAttribute(POPUP_ATTR) !== name) {
      closePopup(el.getAttribute(POPUP_ATTR));
    }
  });

  const popup = document.querySelector(`[${POPUP_ATTR}="${name}"]`);
  if (popup) popup.classList.add(ACTIVE_CLASS);
  updateScrollLock();
}

// Close a popup by name
function closePopup(name) {
  const popup = document.querySelector(`[${POPUP_ATTR}="${name}"]`);
  if (popup) popup.classList.remove(ACTIVE_CLASS);
  updateScrollLock();
}

// Lock/unlock body scroll based on whether any popup is active
function updateScrollLock() {
  const anyActive = document.querySelector(`[${POPUP_ATTR}].${ACTIVE_CLASS}`);
  document.body.style.overflow = anyActive ? 'hidden' : '';
}