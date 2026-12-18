import type { APIRoute } from 'astro';

export const prerender = false;

// Everything Vite built into /scripts-dist (main.js + lazy page chunks),
// bundled into the worker as text so we control CORS and cache headers.
const files = import.meta.glob('/scripts-dist/*.js', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Cross-Origin-Resource-Policy': 'cross-origin',
  'X-Robots-Tag': 'noindex, nofollow',
};

export const OPTIONS: APIRoute = () => new Response(null, { status: 204, headers: cors });

export const GET: APIRoute = ({ params }) => {
  const name = params.file ?? '';
  const code = /^[\w.-]+\.js$/.test(name) ? files[`/scripts-dist/${name}`] : undefined;
  if (code === undefined) return new Response('Not found', { status: 404, headers: cors });

  const isEntry = name === 'main.js';
  return new Response(code, {
    headers: {
      ...cors,
      'Content-Type': 'text/javascript; charset=utf-8',
      // main.js keeps a fixed name, so it revalidates; hashed chunks never change.
      'Cache-Control': isEntry
        ? 'public, max-age=60, must-revalidate'
        : 'public, max-age=31536000, immutable',
    },
  });
};
