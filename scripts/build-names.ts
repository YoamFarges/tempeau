// Generates data/names.json: the name of every spot and of its region in English, German and Italian
// (Neapel / Napoli for Naples, Bretagne / Bretagna / Brittany), from GeoNames alternate names (CC BY 4.0).
// French names stay in data/spots.json. A language falls back to the GeoNames local name when it has no name of its own.
// The other languages (Spanish, Polish, Greek…) come from Wikidata labels: run scripts/fetch-names.ts first.
// Needs data/raw/cities1000.txt, admin1.txt (from build-spots) and alt-en-de-it.txt:
//   curl -sL -o data/raw/alt.zip https://download.geonames.org/export/dump/alternateNamesV2.zip
//   unzip -p data/raw/alt.zip alternateNamesV2.txt | grep -P '\t(en|de|it)\t' > data/raw/alt-en-de-it.txt
// Run: npx tsx scripts/build-names.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { DEFS, MORE_LANGS, type MoreLang } from '../src/i18n/more/defs';
import { MORE_REGIONS, LOCAL_REGIONS, cleanRegion } from './region-names';

const RAW = 'data/raw';
const LANGS = ['en', 'de', 'it'] as const;
type L = (typeof LANGS)[number];

type Spot = { id: string; pop: number; name: string; region: string; regionSlug: string; countrySlug: string; lat: number; lon: number };
const spots: Spot[] = JSON.parse(readFileSync('data/spots.json', 'utf8')).filter((s: { kind?: string }) => s.kind !== 'beach'); // beaches keep their local name

const CC: Record<string, string> = {
  france: 'FR', espagne: 'ES', portugal: 'PT', italie: 'IT', grece: 'GR', croatie: 'HR', montenegro: 'ME', albanie: 'AL',
  slovenie: 'SI', malte: 'MT', chypre: 'CY', monaco: 'MC', 'royaume-uni': 'GB', irlande: 'IE', belgique: 'BE', 'pays-bas': 'NL',
  allemagne: 'DE', danemark: 'DK', norvege: 'NO', suede: 'SE', finlande: 'FI', estonie: 'EE', lettonie: 'LV', lituanie: 'LT',
  pologne: 'PL', islande: 'IS', 'iles-feroe': 'FO', bulgarie: 'BG', roumanie: 'RO',
};

// GeoNames places by rounded position (spots keep GeoNames coordinates to 4 decimals).
const key = (cc: string, lat: number, lon: number) => `${cc}:${Math.round(lat * 1e4)}:${Math.round(lon * 1e4)}`;
const places = new Map<string, { gid: string; name: string; admin1: string }>();
for (const l of readFileSync(`${RAW}/cities1000.txt`, 'utf8').split('\n')) {
  const r = l.split('\t');
  if (r.length < 11) continue;
  places.set(key(r[8], +r[4], +r[5]), { gid: r[0], name: r[1], admin1: r[10] });
}
const admin1 = new Map<string, { gid: string; name: string }>();
for (const l of readFileSync(`${RAW}/admin1.txt`, 'utf8').split('\n')) {
  const [code, name, , gid] = l.split('\t');
  if (code) admin1.set(code, { gid, name });
}

/** GeoNames ids of a spot and of its region (none for the resorts added by hand). Beaches have no GeoNames id. */
const townOf = (s: Spot) => { const cc = CC[s.countrySlug], p = places.get(key(cc, s.lat, s.lon)); return p && { ...p, cc, a1: admin1.get(`${cc}.${p.admin1}`) }; };
export const spotIds = () => spots.map((s) => { const p = townOf(s); return { id: s.id, gid: p?.gid, region: p?.a1?.gid, name: p?.name ?? s.name, lat: s.lat, lon: s.lon }; });

if (process.argv[1]?.endsWith('build-names.ts')) main();
function main() {
// Best alternate name per (geonameid, language): preferred > short > other; Latin script only, no colloquial/historic.
const LATIN = /^[\p{Script=Latin}\p{N}\s'’.,()\-]+$/u;
const best = new Map<string, { name: string; score: number }>();
for (const line of readFileSync(`${RAW}/alt-en-de-it.txt`, 'utf8').split('\n')) {
  const c = line.split('\t');
  if (c.length < 4 || c[6] === '1' || c[7] === '1' || /^https?:/.test(c[3]) || !LATIN.test(c[3])) continue;
  const score = (c[4] === '1' ? 2 : 0) + (c[5] === '1' ? 1 : 0);
  const k = `${c[1]}:${c[2]}`;
  const prev = best.get(k);
  if (!prev || score > prev.score) best.set(k, { name: c[3], score });
}
const alt = (gid: string, l: L) => best.get(`${gid}:${l}`)?.name;

// Administrative prefixes and suffixes that read badly in a title ("Region of Crete", "Regione Toscana", "Comune di Koper").
const CLEAN: Record<L, RegExp[]> = {
  en: [/^(Urban Municipality|Region|Province|County|District|Municipality|Autonomous Community|Community|Principality) of /i, / (Region|Province|County|District|Municipality|Regional Unit|Voivodeship|Governorate)$/i, /^(Région|Province|Comté|District) /i],
  de: [/^(Region|Provinz|Bezirk|Kreis|Gemeinde|Gespanschaft|Woiwodschaft|Distrikt|Autonome Gemeinschaft|Fürstentum) /i, / (Region|Provinz|Bezirk|Kreis|Gemeinde|län)$/i],
  it: [/^(Regione|Provincia|Distretto|Contea|Comune|Città|Voivodato|Comunità autonoma|Principato|Municipality of) (di |del |della |delle |dei |degli |dell'|d')?/i, / (Regione|Provincia|County|Municipality)$/i],
};
const clean = (s: string, l: L) => CLEAN[l].reduce((v, re) => v.replace(re, ''), s).trim();

// Regions whose GeoNames names are wrong or awkward for a visitor; French keys as in spots.json.
const REGION_FIX: Record<string, Partial<Record<L, string>>> = {
  'france/provence-alpes-cote-d-azur': { en: "Provence-Alpes-Côte d'Azur", de: "Provence-Alpes-Côte d'Azur", it: "Provenza-Alpi-Costa Azzurra" },
  'royaume-uni/angleterre': { en: 'England', de: 'England', it: 'Inghilterra' },
  'royaume-uni/ecosse': { en: 'Scotland', de: 'Schottland', it: 'Scozia' },
  'royaume-uni/pays-de-galles': { en: 'Wales', de: 'Wales', it: 'Galles' },
  'royaume-uni/irlande-du-nord': { en: 'Northern Ireland', de: 'Nordirland', it: 'Irlanda del Nord' },
  'espagne/canaries': { en: 'Canary Islands', de: 'Kanarische Inseln', it: 'Canarie' },
  'espagne/iles-baleares': { en: 'Balearic Islands', de: 'Balearen', it: 'Baleari' },
  'espagne/communaute-valencienne': { en: 'Valencian Community', de: 'Valencia', it: 'Comunità Valenciana' },
  'espagne/principaute-des-asturies': { en: 'Asturias', de: 'Asturien', it: 'Asturie' },
  'espagne/pays-basque': { en: 'Basque Country', de: 'Baskenland', it: 'Paesi Baschi' },
  'portugal/madere': { en: 'Madeira', de: 'Madeira', it: 'Madera' },
  'portugal/acores': { en: 'Azores', de: 'Azoren', it: 'Azzorre' },
  'islande/la-capitale': { en: 'Capital Region', de: 'Hauptstadtregion', it: 'Regione della Capitale' },
  'chypre/nicosie': { en: 'Nicosia', de: 'Nikosia', it: 'Nicosia' },
  'chypre/famagouste': { en: 'Famagusta' },
  'chypre/kyrenia': { en: 'Kyrenia' },
  'chypre/paphos': { en: 'Paphos' },
  'france/nouvelle-aquitaine': { en: 'Nouvelle-Aquitaine', de: 'Nouvelle-Aquitaine', it: 'Nuova Aquitania' },
  'france/hauts-de-france': { it: 'Alta Francia' },
  'france/occitanie': { en: 'Occitania' },
  'italie/basilicate': { en: 'Basilicata' },
  'italie/marches': { en: 'Marche' },
  'grece/grece-occidentale': { en: 'Western Greece' },
  'allemagne/ville-libre-hanseatique-de-breme': { en: 'Bremen', de: 'Bremen', it: 'Brema' },
  'danemark/hovedstaden': { en: 'Capital Region of Denmark', it: 'Hovedstaden' },
  'islande/fjords-de-l-ouest': { de: 'Westfjorde' },
  'islande/sud': { it: 'Sud' },
  'belgique/flandre': { it: 'Fiandre' },
  'croatie/dubrovnik-neretva': { it: 'Dubrovnik-Narenta' },
  'croatie/istrie': { it: 'Istria' },
  'croatie/lika-senj': { it: 'Lika-Segna' },
  'croatie/primorje-gorski-kotar': { it: 'Litoraneo-montana' },
  'croatie/sibenik-knin': { it: 'Sebenico-Tenin' },
  'croatie/split-dalmatie': { it: 'Spalato-Dalmazia' },
  'croatie/zadar': { it: 'Zara' },
  'portugal/porto': { it: 'Porto' },
  'montenegro/herceg-novi': { it: 'Herceg Novi' },
  'monaco/monaco': { en: 'Monaco', de: 'Monaco', it: 'Monaco' },
};

// Town names GeoNames gets wrong for today's readers (archaic exonyms).
const NAME_FIX: Partial<Record<L, Record<string, string>>> = { it: { Limisso: 'Limassol' } };

const out: Record<string, Partial<Record<L, [string, string]>>> = {};
let found = 0, missing: string[] = [];
for (const s of spots) {
  const cc = CC[s.countrySlug];
  const p = places.get(key(cc, s.lat, s.lon));
  if (p) found++; else missing.push(s.id);
  const a1 = p ? admin1.get(`${cc}.${p.admin1}`) : undefined;
  const entry: Partial<Record<L, [string, string]>> = {};
  for (const l of LANGS) {
    // French towns keep their French name (Saint-Malo, Le Touquet), except big cities with a name of their own
    // (Nizza, Marsiglia); manual resorts have no GeoNames id.
    const raw = !p || (cc === 'FR' && s.pop < 100_000) ? s.name : alt(p.gid, l) ?? p.name;
    const name = NAME_FIX[l]?.[raw] ?? raw;
    const fix = REGION_FIX[`${s.countrySlug}/${s.regionSlug}`]?.[l];
    const region = fix ?? (a1 ? clean(alt(a1.gid, l) ?? a1.name, l) : s.region);
    if (name !== s.name || region !== s.region) entry[l] = [name, region];
  }
  if (Object.keys(entry).length) out[s.id] = entry;
}
// One region name per (country, French region): the first spot found wins, so a region never splits in two.
const regionName = new Map<string, string>();
for (const s of spots) for (const l of LANGS) {
  const k = `${l}:${s.countrySlug}/${s.regionSlug}`;
  const r = out[s.id]?.[l]?.[1] ?? s.region;
  if (!regionName.has(k)) regionName.set(k, r);
  else if (regionName.get(k) !== r) {
    out[s.id] ??= {};
    out[s.id][l] = [out[s.id][l]?.[0] ?? s.name, regionName.get(k)!];
  }
}
// ---- the other languages: Wikidata labels ----
const wd: Record<string, { l: Record<string, string> }> = JSON.parse(readFileSync(`${RAW}/wd-names.json`, 'utf8'));
const towns: Record<string, Record<string, string>> = {}, regions: Record<string, Record<string, string>> = {};
for (const [k, r] of regionName) { const [l, key] = [k.slice(0, 2), k.slice(3)]; (regions[key] ??= {})[l] = r; }
const GREEK = /^[\p{Script=Greek}\p{N}\s'’´.,()\-–]+$/u, CYRILLIC = /^[\p{Script=Cyrillic}\p{N}\s'’.,()\-–]+$/u;
const SCRIPT: Partial<Record<MoreLang, RegExp>> = { el: GREEK, bg: CYRILLIC };
const missingOwn: string[] = [];
// Towns whose label is missing or written in the wrong alphabet.
const TOWN_FIX: Record<string, Partial<Record<MoreLang, string>>> = {
  'Constanţa': { ro: 'Constanța', es: 'Constanza', pt: 'Constança', nl: 'Constanța', pl: 'Konstanca', cs: 'Konstanca', sk: 'Konstanca', hu: 'Konstanca', hr: 'Constanța', bg: 'Констанца', el: 'Κωνστάντζα', sv: 'Constanța', da: 'Constanța', no: 'Constanța', fi: 'Constanța' },
  'Donostia / San Sebastián': { ...Object.fromEntries(MORE_LANGS.map((l) => [l, 'San Sebastián'])), bg: 'Сан Себастиан', el: 'Σαν Σεμπαστιάν' },
  Cadiz: { ...Object.fromEntries(MORE_LANGS.map((l) => [l, 'Cádiz'])), pl: 'Kadyks', pt: 'Cádis', bg: 'Кадис', el: 'Κάδιθ' },
  Páros: { el: 'Πάρος' }, Milos: { el: 'Μήλος' }, Síkinos: { el: 'Σίκινος' }, Edipsos: { el: 'Αιδηψός' }, Chálki: { el: 'Χάλκη' }, Balgarevo: { bg: 'Българево' },
};
const labelIn = (l: MoreLang, gid?: string) => { const v = gid ? wd[gid]?.l[l === 'no' ? 'nb' : l] : undefined; return v && (SCRIPT[l] ?? LATIN).test(v) ? v : undefined; };
for (const s of spots) {
  const key = `${s.countrySlug}/${s.regionSlug}`, gid = townOf(s)?.a1?.gid, r = (regions[key] ??= {});
  if (!gid && s.countrySlug !== 'monaco') continue;
  for (const l of MORE_LANGS) r[l] ??= s.countrySlug === 'monaco' ? DEFS[l].countries.monaco
    : MORE_REGIONS[key]?.[l] ?? (labelIn(l, gid) ? cleanRegion(labelIn(l, gid)!) : LOCAL_REGIONS[key] ?? r.en ?? s.region);
}
for (const s of spots) {
  const p = townOf(s), key = `${s.countrySlug}/${s.regionSlug}`, t: Record<string, string> = {};
  for (const l of LANGS) if (out[s.id]?.[l] && out[s.id][l]![0] !== s.name) t[l] = out[s.id][l]![0];
  for (const l of MORE_LANGS) {
    // Same rule as above for French towns, except where the alphabet changes (Saint-Tropez is written Сен Тропе in Bulgarian).
    const keepFrench = !p || (p.cc === 'FR' && s.pop < 100_000 && !SCRIPT[l]);
    const plain = (x: string) => x.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const wdName = TOWN_FIX[p?.name ?? '']?.[l] ?? (keepFrench ? undefined : labelIn(l, p!.gid)?.replace(/\s*\(.*\)$/, '').replace(/,.*$/, '').replace(/^(Δήμος|Община|Gmina|Općina|Municipi[ou]\S*|Gemeente|Comune|Concello|Freguesia) .*$/, '').trim());
    // "Estación de Sete Rios", "Ciudad de Cádiz": the town's name is inside a longer label, keep the name alone.
    const own = wdName && p && wdName !== p.name && plain(wdName) !== plain(p.name) && plain(wdName).includes(plain(p.name)) ? p.name : wdName;
    if (!own && s.countrySlug === DEFS[l].own) missingOwn.push(`${l}: ${s.name}`);
    // No label: the local name (the French one only for places added by hand).
    const name = own || (p && p.cc !== 'FR' ? p.name : s.name);
    if (name !== s.name) t[l] = name;
  }
  if (Object.keys(t).length) towns[s.id] = t;
}
writeFileSync('data/names.json', JSON.stringify({ towns, regions }) + '\n');
console.log(`No name in their own language: ${missingOwn.join(', ')}`);
for (const l of MORE_LANGS) console.log(`\n[${l}] ${Object.entries(regions).map(([, v]) => v[l]).join(' | ')}`);
console.log(`${found}/${spots.length} spots matched in GeoNames; ${missing.length} kept their French name (manual resorts or moved points)`);
for (const l of LANGS) {
  const regs = new Set([...regionName.entries()].filter(([k]) => k.startsWith(`${l}:`)).map(([k, v]) => `${k.split(':')[1].split('/')[0]}: ${v}`));
  console.log(`\n[${l}] ${regs.size} regions:\n${[...regs].join(' | ')}`);
}
}
