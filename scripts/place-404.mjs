// After the build: move dist/<lang>/404/index.html to dist/<lang>/404.html, where Cloudflare Pages looks for it.
import { existsSync, renameSync, rmdirSync } from 'node:fs';

for (const lang of ['fr', 'en', 'de', 'it']) {
  const from = `dist/${lang}/404/index.html`;
  if (!existsSync(from)) continue;
  renameSync(from, `dist/${lang}/404.html`);
  rmdirSync(`dist/${lang}/404`);
}
if (!existsSync('dist/404.html')) { console.error('place-404: dist/404.html is missing'); process.exit(1); }
console.log('place-404: 404 pages in place');
