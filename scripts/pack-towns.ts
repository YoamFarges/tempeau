// After `astro build`: render every town page in the four languages and store them, gzipped, in dist/client/_towns/
// (format in functions/_lib/pack.ts). Asks the server build for each page over a local connection, 2-3 ms per page.
// Fails if one page is missing or broken: nothing is deployed then.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { Agent, createServer, get } from 'node:http';
import type { AddressInfo } from 'node:net';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { packOf, type PackIndex } from '../functions/_lib/pack';

const zip = promisify(gzip), OUT = 'dist/client';
// The list of town pages is the one published in the sitemaps.
const paths = readdirSync(OUT).filter((f) => /^sitemap-[a-z]{2}-places\.xml$/.test(f))
  .flatMap((f) => [...readFileSync(`${OUT}/${f}`, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname));
if (paths.length < 10_000) throw new Error(`pack-towns: only ${paths.length} town pages in the sitemaps`);

const { handler } = await import(pathToFileURL('dist/server/entry.mjs').href);
const server = createServer(handler);
await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
const { port } = server.address() as AddressInfo;
const agent = new Agent({ keepAlive: true, maxSockets: 8 });
const page = (path: string) => new Promise<Buffer>((ok, fail) => {
  get({ host: '127.0.0.1', port, path, agent }, (res) => {
    const parts: Buffer[] = [];
    res.on('data', (d) => parts.push(d)).on('error', fail).on('end', () => {
      const html = Buffer.concat(parts);
      if (res.statusCode !== 200 || !html.subarray(-20).includes('</html>')) fail(new Error(`pack-towns: ${path} answered ${res.statusCode}, ${html.length} bytes`));
      else ok(html);
    });
  }).on('error', fail);
});

const packs = new Map<string, { path: string; body: Buffer }[]>();
let next = 0;
await Promise.all(Array.from({ length: 8 }, async () => {
  while (next < paths.length) {
    const path = paths[next++];
    const entry = { path, body: await zip(await page(path), { level: 9 }) };
    (packs.get(packOf(path)) ?? packs.set(packOf(path), []).get(packOf(path))!).push(entry);
  }
}));
agent.destroy();
server.close();

rmSync(`${OUT}/_towns`, { recursive: true, force: true });
mkdirSync(`${OUT}/_towns`);
let largest = 0, total = 0;
for (const [file, entries] of packs) {
  entries.sort((a, b) => (a.path < b.path ? -1 : 1));
  const index: PackIndex = {};
  let offset = 0;
  for (const e of entries) { index[e.path] = [offset, e.body.length]; offset += e.body.length; }
  const head = Buffer.from(JSON.stringify(index)), size = Buffer.alloc(4);
  size.writeUInt32BE(head.length);
  const data = Buffer.concat([size, head, ...entries.map((e) => e.body)]);
  writeFileSync(OUT + file, data);
  largest = Math.max(largest, data.length); total += data.length;
}
console.log(`pack-towns: ${paths.length} pages in ${packs.size} files, ${(total / 1e6).toFixed(0)} MB, largest ${(largest / 1e6).toFixed(2)} MB`);
process.exit(0);
