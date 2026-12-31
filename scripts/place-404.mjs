// After the build: move dist/client/<lang>/404/index.html to dist/client/<lang>/404.html, where Cloudflare Pages looks for it.
import { existsSync, renameSync, rmdirSync } from 'node:fs';
import { LANGS } from '../src/i18n/langs.ts';

for (const lang of LANGS) {
  const from = `dist/client/${lang}/404/index.html`;
  if (!existsSync(from)) continue;
  renameSync(from, `dist/client/${lang}/404.html`);
  rmdirSync(`dist/client/${lang}/404`);
}
if (!existsSync('dist/client/404.html')) { console.error('place-404: dist/client/404.html is missing'); process.exit(1); }
console.log('place-404: 404 pages in place');
