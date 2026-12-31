// Names of the towns and regions in the languages of src/i18n/more/ (Spanish, Polish, Greek…), from Wikidata labels (CC0),
// found by GeoNames id. Writes data/raw/wd-names.json, read by build-names.ts. Run: npx tsx scripts/fetch-names.ts
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { spotIds } from './build-names';

const LANGS = ['es', 'pt', 'nl', 'pl', 'cs', 'sk', 'hu', 'ro', 'hr', 'bg', 'el', 'sv', 'da', 'nb', 'fi'];
const FILE = 'data/raw/wd-names.json';
type Names = Record<string, { n: number; l: Record<string, string> }>; // GeoNames id → number of Wikipedia links, labels
const out: Names = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {};
type V = { value: string; 'xml:lang'?: string };
async function ask<R>(query: string): Promise<R[]> {
  for (let t = 0; t < 5; t++) {
    try {
      const r = await fetch('https://query.wikidata.org/sparql', { method: 'POST', headers: { Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'coastal-names-script/1.0' }, body: new URLSearchParams({ query }) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return (await r.json()).results.bindings;
    } catch (e) { console.log(`retry: ${e}`); await new Promise((ok) => setTimeout(ok, 15_000 * (t + 1))); }
  }
  throw new Error('Wikidata does not answer');
}

const ids = [...new Set(spotIds().flatMap((s) => [s.gid, s.region]).filter((x): x is string => !!x))].filter((id) => !out[id]);
console.log(`${ids.length} ids to look up`);
for (let i = 0; i < ids.length; i += 250) {
  const part = ids.slice(i, i + 250);
  const query = `SELECT ?g ?i ?n ?label WHERE { VALUES ?g { ${part.map((g) => `"${g}"`).join(' ')} } ?i wdt:P1566 ?g; wikibase:sitelinks ?n; rdfs:label ?label. FILTER(LANG(?label) IN (${LANGS.map((l) => `"${l}"`).join(',')})) }`;
  const rows = await ask<{ g: V; n: V; label: V }>(query);
  for (const g of part) out[g] = { n: -1, l: {} };
  for (const r of rows) {
    const e = out[r.g.value], n = Number(r.n.value);
    if (n < e.n) continue;
    if (n > e.n) { e.n = n; e.l = {}; } // several items with the same id: the best-known one
    e.l[r.label['xml:lang']!] = r.label.value;
  }
  writeFileSync(FILE, JSON.stringify(out));
  console.log(`${Math.min(i + 250, ids.length)}/${ids.length}`);
  await new Promise((ok) => setTimeout(ok, 1500));
}

// Second pass: towns whose GeoNames id is not in Wikidata (Split, Rijeka…) or sits on a little-known item (Málaga's port
// district), found by name within 12 km: the best-known item wins.
const lost = spotIds().filter((s) => s.gid && out[s.gid].n < 10);
console.log(`${lost.length} towns to look up by name`);
for (let i = 0; i < lost.length; i += 25) {
  const part = lost.slice(i, i + 25);
  const names = [...new Set(part.map((s) => s.name))].flatMap((n) => ['en', 'fr'].map((l) => `${JSON.stringify(n)}@${l}`));
  const rows = await ask<{ i: V; n: V; c: V; key: V; label: V }>(`SELECT ?i ?n ?c ?key ?label WHERE { VALUES ?key { ${names.join(' ')} } ?i rdfs:label ?key; wdt:P625 ?c; wikibase:sitelinks ?n; rdfs:label ?label. FILTER(LANG(?label) IN (${LANGS.map((l) => `"${l}"`).join(',')})) }`);
  for (const s of part) {
    const e = { n: -1, l: {} as Record<string, string>, i: '' };
    for (const r of rows) {
      const m = /Point\((\S+) (\S+)\)/.exec(r.c.value);
      if (r.key.value !== s.name || !m || Math.hypot((+m[1] - s.lon) * Math.cos((s.lat * Math.PI) / 180), +m[2] - s.lat) * 111 > 12) continue;
      const n = Number(r.n.value);
      if (n < e.n || (n === e.n && r.i.value !== e.i)) continue;
      if (n > e.n) Object.assign(e, { n, l: {}, i: r.i.value });
      e.l[r.label['xml:lang']!] = r.label.value;
    }
    if (e.n > out[s.gid!].n) out[s.gid!] = { n: e.n, l: e.l };
  }
  writeFileSync(FILE, JSON.stringify(out));
  console.log(`${Math.min(i + 25, lost.length)}/${lost.length}`);
}
console.log(`${spotIds().filter((s) => s.gid && out[s.gid].n < 0).length} towns without labels`);
