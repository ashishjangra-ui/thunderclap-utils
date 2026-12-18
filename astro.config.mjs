import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

// This app has no pages. It only serves the bundled Webflow scripts
// (built by Vite into /scripts-dist) from /scripts/dist/*. See src/pages/dist.
export default defineConfig({
  base: '/scripts',
  output: 'server',
  adapter: cloudflare({ platformProxy: { enabled: true } }),
});
