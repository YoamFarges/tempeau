// Weekly bulletin: freezes this week's figures in data/bulletins/<date>.json, so the page of a past week never changes.
// Run on every CI build; it writes a file at most once a week (on Thursday, ready for the weekend), or with --force.
// The figures are computed in src/lib/bulletin-stats.ts. The pages are in src/views/BulletinPages.astro.
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { makeBulletin } from '../src/lib/bulletin-stats';

const DIR = 'data/bulletins';
const DAY = 86400_000;
const today = new Date().toISOString().slice(0, 10);
const force = process.argv.includes('--force');

mkdirSync(DIR, { recursive: true });
const last = readdirSync(DIR).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1)?.slice(0, 10);
const age = last ? (Date.parse(today) - Date.parse(last)) / DAY : Infinity;
const thursday = new Date().getUTCDay() === 4;
if (!force && !((thursday && age >= 5) || age >= 8)) {
  console.log(`Bulletin: nothing to do (last one ${last}, ${age} days ago).`);
  process.exit(0);
}
if (existsSync(`${DIR}/${today}.json`)) {
  console.log(`Bulletin: ${today} already exists.`);
  process.exit(0);
}

const bulletin = makeBulletin(today);
if (!bulletin) {
  console.log('Bulletin: satellite data too old, skipped.');
  process.exit(0);
}
writeFileSync(`${DIR}/${today}.json`, JSON.stringify(bulletin) + '\n');
console.log(`Bulletin ${today}: measurements of ${bulletin.measured} against ${bulletin.before}, ${bulletin.europe.n} places, Europe ${bulletin.europe.avg}°.`);
