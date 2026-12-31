import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

// Set SITE_URL in CI once the domain is chosen.
export default defineConfig({
  site: process.env.SITE_URL || 'https://seatemp.eu',
  trailingSlash: 'always',
  // Only the home pages, the 404 pages and the data files are written as files in dist/client/. The server build in
  // dist/server/ renders all the others for scripts/pack-pages.ts, on the build machine. No server runs in production.
  adapter: node({ mode: 'middleware' }),
  session: false,
  // Site CSS inlined in each page (~7 kB gzipped): no render-blocking request on the first visit from a search.
  build: { format: 'directory', inlineStylesheets: 'always' },
  // Sitemaps are built by src/pages/sitemap-*.xml.ts (one per language and kind of page, with real <lastmod> dates).
  vite: {
    // MapLibre is imported dynamically (only when a map scrolls into view): pre-bundle it at dev-server
    // start, otherwise Vite discovers it late, re-optimizes and serves "504 Outdated Optimize Dep".
    optimizeDeps: { include: ['maplibre-gl'] },
  },
});
