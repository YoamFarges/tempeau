// Past months of new satellite pixels (after scripts/build-beaches.ts): one day in three over 25 months from NOAA Coral Reef
// Watch, averaged by month into data/sst.json. fetch-sst.ts only keeps 70 days; without this a new page has no past years.
// Pixels that already have a year of history are left alone: run it again to finish after an outage.
// Usage: npx tsx scripts/seed-history.ts (after fetch-sst.ts)
import { readFileSync, writeFileSync } from 'node:fs';
import { fetchBox } from './lib/crw.ts';

const MONTHS = 25, ZONE = 12, STEP = 3;
type Store = { updated: string; cells: Record<string, { daily: [string, number][]; months: Record<string, [number, number, number]> }> };
const store: Store = JSON.parse(readFileSync('data/sst.json', 'utf8'));
const r1 = (v: number) => Math.round(v * 10) / 10;
const now = new Date(), month = (n: number) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - n, 1)).toISOString().slice(0, 10);
const from = month(MONTHS), to = new Date(Date.parse(month(0)) - 86400_000).toISOString().slice(0, 10);

const zones = new Map<string, { k: string; i: number; j: number }[]>();
for (const [k, c] of Object.entries(store.cells)) {
  if (Object.keys(c.months).length >= 12) continue;
  const [i, j] = k.split('_').map(Number), z = `${Math.floor(i / ZONE)}_${Math.floor(j / ZONE)}`;
  zones.set(z, [...(zones.get(z) ?? []), { k, i, j }]);
}
console.log(`${[...zones.values()].flat().length} pixels in ${zones.size} zones, ${from} to ${to}`);
let n = 0, failed = 0;
for (const list of zones.values()) {
  const is = list.map((c) => c.i), js = list.map((c) => c.j);
  try {
    const b = await fetchBox(from, to, Math.min(...is), Math.max(...is), Math.min(...js), Math.max(...js), STEP);
    for (const c of list) {
      const by = new Map<string, number[]>();
      b.days.forEach((d, t) => { const v = b.value(t, c.i, c.j); if (!Number.isNaN(v)) by.set(d.slice(0, 7), [...(by.get(d.slice(0, 7)) ?? []), r1(v)]); });
      // Months already computed from every day stay as they are.
      for (const [m, v] of by) if (v.length >= 8) store.cells[c.k].months[m] ??= [r1(v.reduce((a, x) => a + x, 0) / v.length), Math.min(...v), Math.max(...v)];
    }
  } catch (e) { failed++; console.warn(`  zone skipped (${(e as Error).message})`); }
  if (++n % 25 === 0) { console.log(`  ${n}/${zones.size} zones`); writeFileSync('data/sst.json', JSON.stringify(store) + '\n'); }
  await new Promise((ok) => setTimeout(ok, 400));
}
writeFileSync('data/sst.json', JSON.stringify(store) + '\n');
console.log(`Done, ${failed} zones skipped`);
