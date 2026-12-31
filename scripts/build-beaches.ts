// Adds beach pages to data/spots.json (kind: "beach"): named beaches from Wikidata (CC0) whose satellite pixel is used by no
// town and no other beach, so that each page has its own measurements. One beach per pixel, the best known (most Wikipedia
// articles, at least one). Region, sea, normals cell and département come from the nearest town of the same country.
// Input: data/raw/wd-beaches.json (not committed), [{ id, lat, lon, links, cc, labels, px, d }]: px is the Coral Reef Watch
// pixel (as in scripts/crw-cells.ts), d its distance in degrees. Running it again rebuilds the beach entries from scratch.
// Usage: npx tsx scripts/build-beaches.ts, then npx tsx scripts/fetch-sst.ts for the history of the new pixels.
import { readFileSync, writeFileSync } from 'node:fs';
import { slugify } from '../src/lib/geo';

type Beach = { id: string; lat: number; lon: number; links: number; cc: string; labels: Record<string, string>; px: string; d: number };
type Spot = { id: string; slug: string; name: string; country: string; countrySlug: string; region: string; regionSlug: string; lat: number; lon: number; sea: string; pop: number; cell: string; kind?: 'beach'; names?: Record<string, string> };
const read = <T>(f: string): T => JSON.parse(readFileSync(f, 'utf8'));
const KEY: Record<string, string> = { FR: 'france', ES: 'espagne', PT: 'portugal', IT: 'italie', GR: 'grece', HR: 'croatie', ME: 'montenegro', AL: 'albanie', SI: 'slovenie', MT: 'malte', CY: 'chypre', MC: 'monaco', GB: 'royaume-uni', IE: 'irlande', BE: 'belgique', NL: 'pays-bas', DE: 'allemagne', DK: 'danemark', NO: 'norvege', SE: 'suede', FI: 'finlande', EE: 'estonie', LV: 'lettonie', LT: 'lituanie', PL: 'pologne', IS: 'islande', FO: 'iles-feroe', BG: 'bulgarie', RO: 'roumanie' };
// Languages in which the beach is known where it is; English otherwise.
const LOCAL: Record<string, string[]> = { FR: ['fr'], ES: ['es', 'ca', 'gl', 'eu'], PT: ['pt'], IT: ['it'], HR: ['hr'], BE: ['nl'], NL: ['nl'], DE: ['de'], DK: ['da'], NO: ['nb', 'nn'], SE: ['sv'], FI: ['fi', 'sv'], PL: ['pl'], RO: ['ro'], IS: ['is'], SI: ['sl'], AL: ['sq'], EE: ['et'], LT: ['lt'], LV: ['lv'] };
const LATIN = /^[\p{Script=Latin}\p{N}\s'’.\-–/]+$/u;
const GENERIC = /^(la |the |a )?(beach|plage|playa|platja|praia|spiaggia|strand|sandy beach|city beach|main beach|plaža)$/i;
const NOT_SEA = /\b(lago|lake|lac|loch|lough|see|estany|embalse|pantano|fluvial|barragem|river|rio|étang|piscina|swimming|järvi|jezero|jezioro|sjön|sjö|plan d'eau|wildlife|naturist|nudist|dog beach)\b|järv/i;
// Bays, camp sites, nature reserves and the like, filed as beaches in Wikidata.
const NOT_BEACH = /\b(bay of|gulf|bucht|gorge|coastline|forest|camping|fredning\w*|fredningsområde|brygge|bruk|savikallas|supluskoht|queens links|ostseebad|schanze|lagoon|islet|lighthouse|port|harbour|\S*vogur|\S*fjörður)\b|^beach (in|of) /iu;
const MAX_PX = 0.09, MAX_TOWN_KM = 25;

const km = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const r = Math.PI / 180, h = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
const towns = read<Spot[]>('data/spots.json').filter((s) => s.kind !== 'beach');
const cells = read<Record<string, string>>('data/crw-cells.json'), depts = read<Record<string, unknown>>('data/departments.json');
const ids = new Set(towns.map((t) => t.id));
for (const o of [cells, depts]) for (const id of Object.keys(o)) if (!ids.has(id)) delete o[id];
const used = new Set(Object.values(cells)), townNames = new Set(towns.map((t) => slugify(t.name)));

function nameOf(b: Beach): string | null {
  const pick = [...(LOCAL[b.cc] ?? []), 'en', ...Object.keys(b.labels).filter((l) => l !== 'fr')].map((l) => b.labels[l]).find((n) => n && LATIN.test(n));
  // "Praia Grande (Sintra)", "Barley Cove, Cork": the beach alone.
  const n = pick?.replace(/\s*\(.*\)$/, '').replace(/,.*$/, '').trim();
  if (!n || n.length < 4 || n.length > 45 || GENERIC.test(n) || NOT_BEACH.test(n) || Object.values(b.labels).some((l) => NOT_SEA.test(l))) return null;
  // "Beach Ückeritz", "Nissi beach", "Świnoujście beach on Usedom"
  const t = n.replace(/^beach (.+)$/i, '$1 Beach').replace(/ beach\b.*$/i, ' Beach');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

const slugs = new Set(towns.map((t) => `${t.countrySlug}/${t.regionSlug}/${t.slug}`));
const out: Spot[] = [];
const skipped = { pixel: 0, name: 0, far: 0, twin: 0 };
for (const b of read<Beach[]>('data/raw/wd-beaches.json').filter((b) => b.links >= 1 && b.px && b.d <= MAX_PX).sort((a, b) => b.links - a.links || a.id.localeCompare(b.id))) {
  if (used.has(b.px)) { skipped.pixel++; continue; }
  const name = nameOf(b);
  if (!name) { skipped.name++; continue; }
  let town: Spot | null = null, best = MAX_TOWN_KM;
  for (const t of towns) if (t.countrySlug === KEY[b.cc] && Math.abs(t.lat - b.lat) < 0.3) { const d = km(t, b); if (d < best) [best, town] = [d, t]; }
  if (!town) { skipped.far++; continue; }
  const slug = slugify(name), path = `${town.countrySlug}/${town.regionSlug}/${slug}`;
  // Same name as a town, or as another beach of the region: a reader could not tell the two pages apart.
  if (townNames.has(slug) || slugs.has(path)) { skipped.twin++; continue; }
  slugs.add(path); used.add(b.px);
  const { country, countrySlug, region, regionSlug, sea, cell } = town;
  const id = `${countrySlug}-${regionSlug}-${slug}`;
  if (ids.has(id)) throw new Error(`duplicate id ${id}`);
  ids.add(id);
  // Names in another alphabet, for the Greek and Bulgarian pages.
  const names = Object.fromEntries(['el', 'bg'].map((l) => [l, b.labels[l]?.replace(/\s*\(.*\)$/, '').replace(/,.*$/, '')]).filter(([l, n]) => n && (l === 'el' ? /^[\p{Script=Greek}\s'’.\-]+$/u : /^[\p{Script=Cyrillic}\s'’.\-]+$/u).test(n)));
  out.push({ id, slug, name, country, countrySlug, region, regionSlug, lat: +b.lat.toFixed(4), lon: +b.lon.toFixed(4), sea, pop: 0, cell, kind: 'beach', ...(Object.keys(names).length ? { names } : {}) });
  cells[id] = b.px;
  if (depts[town.id]) depts[id] = depts[town.id];
}
const indent = readFileSync('data/spots.json', 'utf8').startsWith('[\n') ? 1 : 0;
writeFileSync('data/spots.json', JSON.stringify([...towns, ...out], null, indent) + '\n');
writeFileSync('data/crw-cells.json', JSON.stringify(cells) + '\n');
writeFileSync('data/departments.json', JSON.stringify(depts) + '\n');
const by: Record<string, number> = {};
for (const s of out) by[s.countrySlug] = (by[s.countrySlug] ?? 0) + 1;
console.log(`${out.length} beaches`, by, 'skipped', skipped);
