import type { APIRoute } from 'astro';

export const prerender = false;

// This app only serves /dist/*. Every other URL (including the app root) goes to
// the Webflow site's homepage, so nothing here can be indexed as a page.
export const ALL: APIRoute = () =>
  new Response(null, {
    status: 302,
    headers: { Location: '/', 'X-Robots-Tag': 'noindex, nofollow' },
  });
