import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

export default defineConfig({
  base: './',
  plugins: [basicSsl()],
  server: {
    https: true,
    cors: true,
  },
  build: {
    outDir: 'scripts-dist',
    emptyOutDir: true,
    rollupOptions: {
      input: 'scripts/main.js',
      output: {
        format: 'es',
        entryFileNames: 'main.js',                 // stays fixed: Webflow points at this
        chunkFileNames: '[name].js',                // popup.js: no hash, jsDelivr @main must find the same names after a rebuild
        assetFileNames: '[name][extname]',  // only matters if you import CSS/images
      },
    },
  },
});