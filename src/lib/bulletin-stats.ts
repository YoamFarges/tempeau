// The figures of a bulletin for a given day, from the satellite series (data/sst.json): the measurement of the latest day,
// the one of 7 days before, and the 10-year normal for that day. The daily page (/fr/bulletin/) uses them at every build;
// scripts/build-bulletin.ts freezes them once a week in data/bulletins/.
import { spotsOf, regions, countries, seas, recentDaily, normalOn, satelliteCell, BUILD_TIME, type Spot } from './data';
import { PARENT_SEA } from './geo';
import type { Bulletin, Stat } from './bulletin';

const DAY = 86400_000;

/** null when the satellite measurements are more than 6 days old. */
export function makeBulletin(date: string): Bulletin | null {
  const spots = spotsOf('fr');
  const series = new Map(spots.map((s) => [s.id, new Map(recentDaily(s, 30))]));
  // The day of the bulletin: the latest day most places have a measurement for.
  const count = new Map<string, number>();
  for (const m of series.values()) { const d = [...m.keys()].at(-1); if (d) count.set(d, (count.get(d) ?? 0) + 1); }
  const measured = [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (!measured || (Date.parse(date) - Date.parse(measured)) / DAY > 6) {
    return null;
  }
  const before = new Date(Date.parse(measured) - 7 * DAY).toISOString().slice(0, 10);

  type Row = { s: Spot; v: number; p: number | null; n: number | null };
  const rows = new Map<string, Row>();
  for (const s of spots) {
    const v = series.get(s.id)!.get(measured);
    if (v != null) rows.set(s.id, { s, v, p: series.get(s.id)!.get(before) ?? null, n: normalOn(s, measured) });
  }
  const r1 = (x: number) => Math.round(x * 10) / 10;
  const mean = (a: number[]) => (a.length ? r1(a.reduce((x, y) => x + y, 0) / a.length) : null);
  function stat(list: Spot[]): Stat | null {
    const r = list.map((s) => rows.get(s.id)).filter((x): x is Row => !!x);
    if (!r.length) return null;
    const both = r.filter((x) => x.p != null), norm = r.filter((x) => x.n != null);
    return {
      n: r.length,
      avg: mean(r.map((x) => x.v))!,
      // Change and gap are computed on the places that have both values, so a missing pixel never shifts the average.
      d7: both.length ? r1(mean(both.map((x) => x.v))! - mean(both.map((x) => x.p!))!) : null,
      anom: norm.length ? r1(mean(norm.map((x) => x.v))! - mean(norm.map((x) => x.n!))!) : null,
    };
  }
  /** Warmest places, one per satellite pixel and per `group`, the most populated place of a pixel first. */
  function warmest(list: Spot[], group: (s: Spot) => string, n: number, dir = -1): { id: string; v: number }[] {
    const out: { id: string; v: number }[] = [], cells = new Set<string>(), groups = new Set<string>();
    const sorted = list.map((s) => rows.get(s.id)).filter((x): x is Row => !!x).sort((a, b) => dir * (a.v - b.v) || b.s.pop - a.s.pop);
    for (const x of sorted) {
      const cell = satelliteCell(x.s) ?? x.s.id;
      if (cells.has(cell) || groups.has(group(x.s))) continue;
      cells.add(cell); groups.add(group(x.s));
      out.push({ id: x.s.id, v: x.v });
      if (out.length === n) break;
    }
    return out;
  }

  const keyed = <K extends string>(list: { key: K; spots: Spot[] }[]) => list.flatMap((g) => { const st = stat(g.spots); return st ? [{ key: g.key, ...st }] : []; });
  const OWN = ['france', 'royaume-uni', 'allemagne', 'italie']; // the country each language's readers look at first
  return {
    date, measured, before,
    europe: stat(spots)!,
    seas: seas('fr').filter((x) => !PARENT_SEA[x.sea]).flatMap((x) => { const st = stat(x.spots); return st && st.n >= 10 ? [{ sea: x.sea, ...st }] : []; }),
    countries: keyed(countries('fr')),
    regions: keyed(regions('fr')).filter((r) => r.n >= 3),
    warmest: warmest(spots, (s) => s.countryKey, 5),
    warmestIn: Object.fromEntries(OWN.map((k) => [k, warmest(spots.filter((s) => s.countryKey === k), (s) => s.regionKey, 5)])),
    coldest: warmest(spots, (s) => s.countryKey, 1, 1)[0],
  };
}

let daily: Bulletin | null | undefined;
/** The bulletin of the day of the build, computed once. */
export const dailyBulletin = () => (daily === undefined ? (daily = makeBulletin(BUILD_TIME.toISOString().slice(0, 10))) : daily);
