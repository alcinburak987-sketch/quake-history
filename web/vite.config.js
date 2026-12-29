import { defineConfig } from 'vitest/config';

// Vite 8 compiles JSX by itself, so no React plugin is needed.
export default defineConfig({
  // GitHub Pages serves the site from /quake-history/, so addresses must be relative.
  base: './',
  // The licences of Leaflet and React travel with the built site.
  build: { license: { fileName: 'licenses.md' } },
  server: { port: 5174, strictPort: true },
  test: { environment: 'jsdom' },
});
