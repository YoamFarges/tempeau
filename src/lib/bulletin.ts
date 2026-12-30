// The weekly bulletins: one frozen file per week in data/bulletins/ (written by scripts/build-bulletin.ts).
// Only figures and ids are stored; names, links and sentences are made at build time in each language.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import type { Sea } from './geo';
import type { Lang } from '../i18n/langs';
import { SEGMENTS } from '../i18n/places';

/** Average of a group of places on the day of the bulletin, its change over 7 days and its gap to the 10-year normal. */
export type Stat = { n: number; avg: number; d7: number | null; anom: number | null };
export type Bulletin = {
  date: string;     // day of publication
  measured: string; // day of the satellite measurements
  before: string;   // 7 days earlier
  europe: Stat;
  seas: ({ sea: Sea } & Stat)[];
  countries: ({ key: string } & Stat)[];
  regions: ({ key: string } & Stat)[];
  warmest: { id: string; v: number }[];
  warmestIn: Record<string, { id: string; v: number }[]>;
  coldest: { id: string; v: number };
};

const DIR = 'data/bulletins';
/** Every bulletin, newest first. */
export const bulletins: Bulletin[] = existsSync(DIR)
  ? readdirSync(DIR).filter((f) => f.endsWith('.json')).sort().reverse().map((f) => JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')))
  : [];

export const bulletinsUrl = (lang: Lang) => `/${lang}/${SEGMENTS[lang].bulletin}/`;
export const bulletinUrl = (lang: Lang, date: string) => `${bulletinsUrl(lang)}${date}/`;
export const feedUrl = (lang: Lang) => `/${lang}/feed.xml`;
