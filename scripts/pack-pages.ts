// After `astro build`: render every page under /<lang>/ and store them in dist/client/_pages/ (format in functions/_lib/pack.ts),
// then write _routes.json, the list of addresses that go through the function. Asks the server build for each page over a
// local connection. One process per CPU core, one language at a time each.
// Fails if one page is missing or broken: nothing is deployed then.
import { fork } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { Agent, createServer, get } from 'node:http';
import type { AddressInfo } from 'node:net';
import { availableParallelism } from 'node:os';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { constants, crc32, deflateRawSync, gunzipSync } from 'node:zlib';
import { packOf, unpack, type PackIndex } from '../functions/_lib/pack';
import { LANGS } from '../src/i18n/langs';

const OUT = 'dist/client';
type Report = { lang: string; pages: number; files: number; bytes: number; largest: number };

/** Cut a page where the parts shared with its neighbours begin and end: styles, menus, footer. */
const CUTS = [/<style(?! data-font)/, /<\/head>/, /<ul class="lang-list"/, /<dialog class="sheet search-sheet"/, /<main/, /<footer class="site-footer"/];
function pieces(html: string): string[] {
  const at: number[] = [0];
  for (const cut of CUTS) {
    const from = at.at(-1)!, i = html.slice(from).search(cut);
    if (i > 0) at.push(from + i);
  }
  if (at.length !== CUTS.length + 1) throw new Error("pack-pages: the page has changed shape, see CUTS");
  return at.map((a, i) => html.slice(a, at[i + 1]));
}

async function packLanguages() {
  const { handler } = await import(pathToFileURL('dist/server/entry.mjs').href);
  const server = createServer(handler);
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  const { port } = server.address() as AddressInfo;
  const agent = new Agent({ keepAlive: true, maxSockets: 4 });
  const fetchPage = (path: string, end = '</html>') => new Promise<Buffer>((ok, fail) => {
    get({ host: '127.0.0.1', port, path, agent }, (res) => {
      const parts: Buffer[] = [];
      res.on('data', (d) => parts.push(d)).on('error', fail).on('end', () => {
        const body = Buffer.concat(parts);
        if (res.statusCode !== 200 || !body.subarray(-20).includes(end)) fail(new Error(`pack-pages: ${path} answered ${res.statusCode}, ${body.length} bytes`));
        else ok(body);
      });
    }).on('error', fail);
  });

  async function packLanguage(lang: string): Promise<Report> {
    const paths: string[] = JSON.parse((await fetchPage(`/${lang}/list.json`, ']')).toString());
    if (paths.length < 4_000) throw new Error(`pack-pages: only ${paths.length} pages in ${lang}`);
    const packs = Map.groupBy(paths.sort(), packOf);
    const report: Report = { lang, pages: paths.length, files: packs.size, bytes: 0, largest: 0 };
    const queue = [...packs];
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let job = queue.pop(); job; job = queue.pop()) {
        const [file, list] = job;
        const index: PackIndex = { c: [], p: {} }, data: Buffer[] = [], known = new Map<string, number>();
        let offset = 0;
        const add = (body: Buffer) => { data.push(body); index.c.push([offset, body.length]); offset += body.length; return index.c.length - 1; };
        for (const path of list) {
          const html = await fetchPage(path);
          const ids: number[] = [];
          let before = Buffer.alloc(0) as Buffer;
          for (const text of pieces(html.toString())) {
            const raw = Buffer.from(text);
            // Pieces that come back from page to page are stored alone; the others are compressed with what precedes them in
            // the page as dictionary (the browser has it at that point), which must then be part of their key.
            const dictionary = before.subarray(-32_768);
            const opts = { level: 9, memLevel: 9, finishFlush: constants.Z_SYNC_FLUSH };
            const shared = /^<(style|\/head|dialog|footer)/.test(text);
            const k = createHash('sha1').update(shared ? '' : dictionary).update('\0').update(raw).digest('base64');
            let id = known.get(k);
            if (id == null) known.set(k, id = add(deflateRawSync(raw, shared || !dictionary.length ? opts : { ...opts, dictionary })));
            ids.push(id);
            before = Buffer.concat([before, raw]);
          }
          index.p[path] = [crc32(html), html.length, ...ids];
        }
        const head = Buffer.from(JSON.stringify(index)), size = Buffer.alloc(4);
        size.writeUInt32BE(head.length);
        const pack = Buffer.concat([size, head, ...data]);
        // Read one page back the way the function does: gunzip checks the CRC and the size.
        const copy = new Uint8Array(pack).buffer;
        if (!gunzipSync(unpack(copy, list[0])!).subarray(-20).includes('</html>')) throw new Error(`pack-pages: ${file} cannot be read back`);
        writeFileSync(OUT + file, pack);
        report.bytes += pack.length; report.largest = Math.max(report.largest, pack.length);
      }
    }));
    return report;
  }

  process.on('message', async (lang: string) => {
    if (!lang) process.exit(0);
    try { process.send!(await packLanguage(lang)); } catch (e) { console.error(e); process.exit(1); }
  });
  process.send!(''); // ready
}

function main() {
  rmSync(`${OUT}/_pages`, { recursive: true, force: true });
  mkdirSync(`${OUT}/_pages`);
  // Cloudflare allows 100 rules. The home pages and the data files are plain files: no need for the function.
  writeFileSync(`${OUT}/_routes.json`, JSON.stringify({
    version: 1,
    include: ['/', ...LANGS.map((l) => `/${l}/*`)],
    exclude: LANGS.flatMap((l) => [`/${l}/`, `/${l}/feed.xml`, `/${l}/points.json`, `/${l}/places.json`]),
  }));
  const todo: string[] = [...LANGS], reports: Report[] = [];
  let running = Math.min(availableParallelism(), Number(process.env.PACK_JOBS) || 4, todo.length);
  for (let i = running; i > 0; i--) {
    const child = fork(fileURLToPath(import.meta.url), ['child'], { execArgv: process.execArgv });
    child.on('message', (r: Report | '') => {
      if (r) { reports.push(r); console.log(`  ${r.lang}: ${r.pages} pages, ${r.files} files, ${(r.bytes / 1e6).toFixed(0)} MB`); }
      child.send(todo.shift() ?? '');
    });
    child.on('exit', (code) => {
      if (code !== 0) { console.error('pack-pages: failed'); process.exit(1); }
      if (--running) return;
      if (reports.length !== LANGS.length) { console.error('pack-pages: languages missing'); process.exit(1); }
      const sum = (f: (r: Report) => number) => reports.reduce((n, r) => n + f(r), 0);
      console.log(`pack-pages: ${sum((r) => r.pages)} pages in ${sum((r) => r.files)} files, ${(sum((r) => r.bytes) / 1e6).toFixed(0)} MB, largest ${(Math.max(...reports.map((r) => r.largest)) / 1e6).toFixed(2)} MB`);
    });
  }
}
if (process.argv[2] === 'child') await packLanguages(); else main();
