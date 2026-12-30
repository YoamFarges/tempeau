// Tells Bing, Yandex, Seznam, Naver and the other IndexNow search engines which pages changed today, right after a deploy.
// Google does not take part: for Google the signal is <lastmod> in the sitemaps (src/lib/sitemap.ts).
// The list comes from the sitemaps just built: every URL whose <lastmod> is today. Run once a day (see build.yml), since
// the protocol asks for changed pages only and answers 429 to sites that send too much.
// The key is public by design: the engines check it against https://<host>/<key>.txt (public/<key>.txt).
// Run: npx tsx scripts/indexnow.ts            (add --dry to print the count without sending)
import { readFileSync, readdirSync } from 'node:fs';

const KEY = '4be2b0a3ec8ed34f4236fdd109c768b2';
const BATCH = 10_000; // protocol limit per request
const today = new Date().toISOString().slice(0, 10);

const urls: string[] = [];
for (const f of readdirSync('dist/client').filter((n) => /^sitemap-[a-z]{2}-\w+\.xml$/.test(n))) {
  for (const m of readFileSync(`dist/client/${f}`, 'utf8').matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)) {
    if (m[2] === today) urls.push(m[1]);
  }
}
if (!urls.length) { console.log('IndexNow: nothing changed today.'); process.exit(0); }
const host = new URL(urls[0]).host;
console.log(`IndexNow: ${urls.length} pages changed today on ${host}`);
if (process.argv.includes('--dry')) process.exit(0);

for (let i = 0; i < urls.length; i += BATCH) {
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host, key: KEY, keyLocation: `https://${host}/${KEY}.txt`, urlList: urls.slice(i, i + BATCH) }),
  });
  console.log(`  batch ${i / BATCH + 1}: HTTP ${res.status}`);
  // 200/202 = accepted. Anything else is reported but never fails the deploy, which is already done.
}
