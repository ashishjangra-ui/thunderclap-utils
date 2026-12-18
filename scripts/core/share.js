/*
 * Social share
 *
 * <a tc-share="linkedin">LinkedIn</a>
 * <a tc-share="x">X</a>
 * <a tc-share="copy">Copy link</a>
 *
 * Shares the current page by default. To share something else (a blog card in a CMS list),
 * put tc-share-url / tc-share-title on the button or on any wrapper around it:
 * <div tc-share-url="/blog/my-post" tc-share-title="My post"> ...share buttons... </div>
 */
import { copyText, showFeedback, makeButton } from './copy.js';

const ATTR = 'tc-share';
const URL_ATTR = 'tc-share-url';
const TITLE_ATTR = 'tc-share-title';
const TEXT_ATTR = 'tc-share-text';
const IMAGE_ATTR = 'tc-share-image';
const UTM_ATTR = 'tc-share-utm';

const WINDOW_SIZE = { width: 600, height: 600 };

// Each platform: its display name (for aria-label) and how to build its share link.
// To add one: add a line here.
const PLATFORMS = {
  linkedin: ['LinkedIn', (d) => `https://www.linkedin.com/sharing/share-offsite/?url=${e(d.url)}`],
  x: ['X', (d) => `https://x.com/intent/tweet?url=${e(d.url)}&text=${e(d.title)}`],
  facebook: ['Facebook', (d) => `https://www.facebook.com/sharer/sharer.php?u=${e(d.url)}`],
  whatsapp: ['WhatsApp', (d) => `https://wa.me/?text=${e(`${d.title} ${d.url}`)}`],
  telegram: ['Telegram', (d) => `https://t.me/share/url?url=${e(d.url)}&text=${e(d.title)}`],
  reddit: ['Reddit', (d) => `https://www.reddit.com/submit?url=${e(d.url)}&title=${e(d.title)}`],
  pinterest: [
    'Pinterest',
    (d) => `https://pinterest.com/pin/create/button/?url=${e(d.url)}&media=${e(d.image)}&description=${e(d.title)}`,
  ],
  threads: ['Threads', (d) => `https://www.threads.net/intent/post?text=${e(`${d.title} ${d.url}`)}`],
  bluesky: ['Bluesky', (d) => `https://bsky.app/intent/compose?text=${e(`${d.title} ${d.url}`)}`],
  email: ['email', (d) => `mailto:?subject=${e(d.title)}&body=${e(`${d.text ? d.text + '\n\n' : ''}${d.url}`)}`],
};
PLATFORMS.twitter = PLATFORMS.x; // old name still works

const e = encodeURIComponent;

export function initShare() {
  // stop if this already ran on the page
  if (window.tcShareReady) return;
  window.tcShareReady = true;

  document.querySelectorAll(`[${ATTR}]`).forEach(setupButton);

  // one click listener for every share button on the page
  document.addEventListener('click', (event) => {
    const button = event.target.closest(`[${ATTR}]`);
    if (!button) return;

    const platform = button.getAttribute(ATTR).trim().toLowerCase();
    const data = getShareData(button, platform);

    // links already carry the mailto: href set up front; other elements open it here
    if (platform === 'email' && button.tagName === 'A') return emit(button, platform, data);

    event.preventDefault();
    if (platform === 'copy') return copyLink(button, data);
    if (platform === 'native') return nativeShare(button, data);

    const link = PLATFORMS[platform]?.[1](data);
    if (!link) return console.warn(`[thunderclap] Unknown share platform "${platform}".`);
    if (platform === 'email') window.location.href = link;
    else openWindow(link);
    emit(button, platform, data);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const button = event.target.closest(`[${ATTR}][role="button"]`);
    if (!button) return;
    event.preventDefault();
    button.click();
  });
}

// Real share links in href, so they work with JS off, on middle-click, and for crawlers
function setupButton(button) {
  const platform = button.getAttribute(ATTR).trim().toLowerCase();
  const entry = PLATFORMS[platform];

  if (button.tagName === 'A' && entry) {
    button.setAttribute('href', entry[1](getShareData(button, platform)));
    if (platform !== 'email') {
      button.setAttribute('target', '_blank');
      button.setAttribute('rel', 'noopener noreferrer');
    }
  } else {
    makeButton(button);
  }

  // icon-only buttons still need a name for screen readers
  if (!button.textContent.trim() && !button.hasAttribute('aria-label')) {
    const label =
      platform === 'copy' ? 'Copy link' : platform === 'native' ? 'Share' : entry ? `Share on ${entry[0]}` : 'Share';
    button.setAttribute('aria-label', platform === 'email' ? 'Share by email' : label);
  }
}

// url, title, text and image for one button. Each comes from the nearest element that sets it,
// so a wrapper on a CMS item can set it once for every button inside.
function getShareData(button, platform) {
  const read = (attr) => button.closest(`[${attr}]`)?.getAttribute(attr) || '';
  const meta = (selector) => document.querySelector(selector)?.getAttribute('content') || '';

  const rawUrl =
    read(URL_ATTR) || document.querySelector('link[rel="canonical"]')?.href || window.location.href.split('#')[0];

  // relative CMS slugs like "/blog/my-post" become full links
  const url = new URL(rawUrl, window.location.origin);
  if (button.closest(`[${UTM_ATTR}]`) && platform !== 'copy') {
    url.searchParams.set('utm_source', platform);
    url.searchParams.set('utm_medium', 'social');
    const campaign = read(UTM_ATTR);
    if (campaign) url.searchParams.set('utm_campaign', campaign);
  }

  return {
    url: url.href,
    title: read(TITLE_ATTR) || meta('meta[property="og:title"]') || document.title,
    text: read(TEXT_ATTR) || meta('meta[name="description"]') || meta('meta[property="og:description"]'),
    image: read(IMAGE_ATTR) || meta('meta[property="og:image"]'),
  };
}

function copyLink(button, data) {
  copyText(data.url).then((ok) => {
    showFeedback(button, ok);
    if (ok) emit(button, 'copy', data);
  });
}

// The phone's own share sheet. Where it isn't supported (most desktops), copy the link instead.
function nativeShare(button, data) {
  const payload = { url: data.url, title: data.title, text: data.text };
  if (navigator.share && (!navigator.canShare || navigator.canShare(payload))) {
    navigator.share(payload).then(
      () => emit(button, 'native', data),
      () => {}, // the visitor closed the share sheet: nothing to do
    );
  } else {
    copyLink(button, data);
  }
}

// A small centred window on desktop; phones ignore the size and open a new tab
function openWindow(link) {
  const { width, height } = WINDOW_SIZE;
  const left = Math.round(window.screenX + (window.outerWidth - width) / 2);
  const top = Math.round(window.screenY + (window.outerHeight - height) / 2);
  window.open(link, 'tc-share', `width=${width},height=${height},left=${left},top=${top},noopener,noreferrer`);
}

function emit(button, platform, data) {
  button.dispatchEvent(new CustomEvent('tc:share', { bubbles: true, detail: { platform, ...data } }));
}
