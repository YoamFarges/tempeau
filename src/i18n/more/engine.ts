// Languages described by one text file each (es.ts, pl.ts…): a list of `key = text` lines with {slots}, read by defs.ts
// together with the names of countries, seas and months. This file turns such a list into everything the pages need: interface (Dict), prose, weekly
// report, 404 and legal texts. fr, en, de and it are written by hand and don't come through here.
//
// {p} is the place, already in the form a sentence needs ("en España", "nella…"). Languages that decline place names
// (Polish, Czech, Hungarian, Finnish…) use the bare name with a colon instead: "Nicea: temperatura morza".
import type { Dict } from '../fr';
import type { BulletinText } from '../bulletin';
import type { SeaForms } from '../places';
import { DEFS, shortMonth, type MoreLang } from './defs';
import { PARENT_SEA, TIDAL_SEAS } from '../../lib/geo';
import { title as T60, desc as D155 } from '../fit';
import { isBeachName } from '../../lib/beach-names';
import {
  anomaly, climateOf, latestSst, monthlyHistory, nearby, normalNow, normalOn, trend7, waterNow, average, averageNormal, byWaterTemp,
  placesNear, nearestCity, CURRENT_MONTH, CLIMATE_PERIOD, groupMonth, monthNormal, type Spot,
} from '../../lib/data';
import { pick, monthsAbove, addDays, lastObserved, gearBand, feelBand, readableHere, type Prose, type MonthGroup, type GroupKind } from '../prose/common';

type Slots = Record<string, string | number>;

export function build(code: MoreLang) {
  const f = DEFS[code], K = f.text;
  const used = new Set<string>();
  const raw = (k: string): string => {
    used.add(k);
    const v = K.get(k);
    if (!v) throw new Error(`Language ${code}: text "${k}" is missing`);
    return v;
  };
  const rules = new Intl.PluralRules(f.intl);
  /** The text of a key with its slots filled. "one:{n} lugar|other:{n} lugares" picks the plural form for {n}. */
  const x = (k: string, slots: Slots = {}, count?: number): string => {
    let s = raw(k);
    if (/^(one|few|many|other):/.test(s)) {
      const forms = Object.fromEntries(s.split('|').map((v) => [v.slice(0, v.indexOf(':')), v.slice(v.indexOf(':') + 1)]));
      s = forms[rules.select(count ?? 0)] ?? forms.other;
    }
    return s.replace(/\{(\w+)\}/g, (_, n) => {
      if (!(n in slots)) throw new Error(`Language ${code}: unknown slot {${n}} in "${k}"`);
      return String(slots[n]);
    });
  };
  const parts = (k: string) => raw(k).split('|').map((v) => v.trim());
  const num = (v: number | null | undefined, digits?: number) =>
    v == null || Number.isNaN(v) ? '—' : digits == null ? String(v).replace('.', ',') : v.toFixed(digits).replace('.', ',');
  const int = (n: number) => n.toLocaleString(f.intl);
  const cap = (s: string) => s.charAt(0).toLocaleUpperCase(f.intl) + s.slice(1);
  const M = f.months, IM = f.inMonths;
  const date = (o: Intl.DateTimeFormatOptions) => { const fmt = new Intl.DateTimeFormat(f.intl, { timeZone: 'UTC', ...o }); return (iso: string) => fmt.format(new Date(`${iso}T12:00:00Z`)); };
  const formatDay = date({ weekday: 'long', day: 'numeric', month: 'long' }), monthDay = date({ day: 'numeric', month: 'long' }), shortDay = date({ weekday: 'short', day: 'numeric' });

  const atPlace = (name: string) => f.forms[name] ?? x(isBeachName(name) ? 'at.beach' : 'at', { p: name });
  const inPlace = (name: string) => f.forms[name] ?? x('in', { p: name });
  const span = (list: string[]) => (list.length === 1 ? list[0] : `${list[0]}–${list.at(-1)}`);
  const places = (n: number) => x('places', { n: int(n) }, n);
  const beaches = (n: number) => x('beaches', { n: int(n) }, n);

  const comfortBand = (t: number) => (t < 14 ? 0 : t < 17 ? 1 : t < 20 ? 2 : t < 23 ? 3 : t < 26 ? 4 : 5);
  const wetsuits = parts('wetsuits'); // from the thickest to "not needed"
  const T = (p: string) => x('T', { p });
  const Ttoday = (p: string) => x('T.today', { p });
  const Tmonth = (p: string, m: string) => x('T.month', { p, m, im: IM[M.indexOf(m)] });
  const title = (p: string) => T60(x('T.long', { p }), `${Ttoday(p)} | SeaTemp`, Ttoday(p), T(p));
  /** Description of a page about an area: today's average, then what the page has. */
  const areaDesc = (p: string, avg: string | null, warm: { v: string; name: string } | null, n: number) => {
    const head = avg ? x('desc.area', { p, v: avg }) : `${Ttoday(p)}.`, hot = warm ? ` ${x('warmest')}: ${warm.name}, ${warm.v} °C.` : '';
    const tail = ` ${x('desc.areaTail', { n: beaches(n) })}`;
    return D155(head + hot + tail, head + tail, head + hot, head);
  };
  const monthDesc = (p: string, m: string, g: { avg: string; min: string; max: string } | null, period: string) => {
    const im = IM[M.indexOf(m)];
    return g ? D155(`${x('desc.month', { p, m, im, v: g.avg, a: g.min, b: g.max })} ${x('desc.monthTail', { period })}`, x('desc.month', { p, m, im, v: g.avg, a: g.min, b: g.max })) : `${Tmonth(p, m)}.`;
  };
  const [place, region, water, normal, zone, avgWord, range, swim, today, sea, seas, country, dept, depts, month, guide] = parts('words');
  const of = (s: SeaForms) => s.in;

  const dict: Dict = {
    lang: code, months: M, num, int, cap, places,
    formatDay, monthDay,
    updated: (d: Date) => `${x('updated')}: ${new Intl.DateTimeFormat(f.intl, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris', hour12: false }).format(d)} (${parisZone(d)})`,
    updatedAgo: (ago: string) => `${x('updated')} ${ago}`,
    dataFrom: (s: string) => s.replace(x('updated'), x('dataOf')),
    longDate: (d: Date) => new Intl.DateTimeFormat(f.intl, { dateStyle: 'long', timeZone: 'UTC' }).format(d),
    ccLang: code,
    atPlace, ofPlace: (name: string) => name, inPlace, inRegion: (name: string) => inPlace(name), inDept: (name: string) => x('in', { p: name }),
    around: (name: string) => name,
    monthSpan: span, inMonth: (m: string) => IM[M.indexOf(m)],
    fromTo: (lo: number, loName: string, hi: number, hiName: string, d = 1) => `${loName}: ${num(lo, d)}°, ${hiName}: ${num(hi, d)}°.`,
    range: (a: string, b: string) => `${a}–${b}`,
    comfort(t: number | null) {
      if (t == null) return { label: x('noReading'), detail: x('noReading') };
      const [label, detail] = parts(`feel${comfortBand(t)}`);
      return { label, detail };
    },
    wetsuit: (t: number | null) => (t == null ? '—' : wetsuits[gearBand(t)]),
    ui: {
      home: x('home'), homeAria: `SeaTemp, ${x('home')}`, mainNav: x('mainNav'), crumbs: x('crumbs'), countries: cap(parts('nav')[0]), months: parts('nav')[1], seas: parts('nav')[2], guides: x('guides'),
      popularCountries: x('popularCountries'), otherCountries: x('otherCountries'), allCountries: `${x('allCountries')} →`, allMonths: `${x('allMonths')} →`, allSeas: `${x('allSeas')} →`,
      searchCity: x('searchCity'), searchDialog: x('searchCity'), searchPlaceholder: x('searchPlaceholder'), close: x('close'), menu: x('menu'), nearMe: x('nearMe'), further: x('further'), guidesLink: x('guides'), language: x('language'),
      search: {
        popular: x('search.popular'), none: (q: string) => x('search.none', { q }),
        kinds: { country, region, dept, sea, month, guide },
        noGeo: x('search.noGeo'), locating: x('search.locating'), far: (km: number) => x('search.far', { km }), near: x('search.near'), denied: x('search.denied'),
      },
      footer: {
        disclaimer: x('footer.about'), nav: x('footer.nav'), seas, countries: cap(parts('nav')[0]), months: parts('nav')[1], swimIn: (m: string) => x('swimIn', { m, im: IM[M.indexOf(m)] }),
        site: x('footer.site'), legal: x('legal'), privacy: x('privacy'), cookies: x('cookies'), credits: x('credits'), data: x('footer.data'), maps: x('footer.maps'), osm: x('footer.osm'),
      },
      map: { label: (s: string) => `${x('map')}: ${s}`, ctrl: x('map.zoom', { key: 'Ctrl' }), mac: x('map.zoom', { key: '⌘' }), touch: x('map.touch'), more: `${x('map.more')} →` },
      gauge: (v: string, min: number, max: number, n: string | null) => `${v} °C (${min}–${max} °C)${n ? `, ${normal.toLocaleLowerCase(f.intl)}: ${n} °C` : ''}`,
      gaugeNormal: (n: string) => `${normal}: ${n} °C`,
      noReading: x('noReading'), ad: x('ad'),
      photo: {
        takenAt: (from: string, km: number) => `${from} (${km} km). `, photo: x('photo'), cropped: x('photo.cropped'), credits: x('credits'), source: x('photo.source'), footer: x('photo.footer'),
        viewOf: (name: string) => `${x('photo')}: ${name}`, viewNear: (name: string) => `${x('photo')}: ${name}`,
      },
      affiliate: { label: x('partner'), title: (at: string) => x('stay', { p: at }), text: x('stay.text'), link: x('stay.link') },
      table: { place, region, water, normal, zone, average: avgWord, range, swim, today, sea, seas, country, dept, depts },
      heat: {
        normal, normalTitle: (m: string, v: string, period?: string) => `${m}: ${v} °C${period ? ` (${period})` : ''}`, periodTitle: (period: string) => `${avgWord} ${period}`,
        cellTitle: (m: string, y: string, avg: string, min: string, max: string, d: string | null) => `${m} ${y}: ${avg} °C (${min}–${max} °C)${d ? `, ${d} °C` : ''}`,
        matrixTitle: (name: string, m: string, v: string) => `${name}, ${m}: ${v} °C`,
      },
      chart: { normalWord: normal.toLocaleLowerCase(f.intl), shortMonth, title: (at: string) => `${T(at)} (${x('last60')})`, measured: x('chart.measured'), normal: (period: string) => `${normal} ${period}` },
      hub: { avgToday: x('avgToday'), warmest: x('warmest') },
      faq: x('faq'), lastYears: x('lastYears'), otherMonths: x('otherMonths'), readMore: `${x('guides')} →`, updatedOn: (d: string) => `${x('updated')}: ${d}`, minRead: (n: number) => `${n} min`,
    },
    seaTitle: (s: SeaForms) => T(of(s)),
    waterIn: (where: string) => T(where),
    home: {
      title: x('home.title'), description: (n: number) => x('home.desc', { n: beaches(n) }), h1: x('home.h1'), sub: (n: number) => x('home.sub', { n: beaches(n) }), europe: x('home.europe'),
      vsNormal: (deg: string | null, below: boolean) => (deg ? x(below ? 'below' : 'above', { d: `${deg}°` }) : x('atNormal')),
      mapLabel: x('home.map'), warmestEurope: x('home.warmest'), warmestHome: (c: string) => x('warmestIn', { p: inPlace(c) }), whereToGo: x('home.whereToGo'), bySea: x('bySea'), byCountry: x('byCountry'), guides: x('guides'), howTo: x('home.howTo'),
    },
    spot: {
      title, h1: T, degrees: (v: string) => `${v} °C`, measured: (day: string) => `${x('satellite')}, ${day}`, noReading: x('noReading'), normal: x('seasonNormal'), yearAgo: x('yearAgo'), week: x('week'), wetsuit: x('wetsuit'),
      mapTitle: (name: string) => `${x('map')}: ${name}`, mapLabel: (name: string) => `${x('map')}: ${name}`, nearby: x('nearby'), last60: cap(x('last60')), seasons: x('seasons'), around: x('around'), seeAlso: x('seeAlso'),
      seaMonth: (short: string, m: string) => `${short}: ${IM[M.indexOf(m)]}`, now: x('now'), afternoon: (tomorrow: boolean) => x(tomorrow ? 'pmTomorrow' : 'pmToday'), waves: (m: string, from: string) => x('waves', { h: m, d: from }), calm: x('calm'),
      next7: x('next7'), day: x('day'), water, wavesCol: x('wavesCol'), today, satellite: x('satellite'), forecastNote: x('forecastNote'), compass: parts('compass'), shortDay,
    },
    country: {
      title: (where: string) => title(where), description: areaDesc, avgOver: (n: number) => `${avgWord}: ${places(n)}`, topByRegion: x('topByRegion'), regions: () => x('regions'), byDept: x('byDept'),
      warmest: (where: string) => x('warmestIn', { p: where }), now: (where: string) => Ttoday(where), byMonth: (where: string) => x('T.byMonth', { p: where }), all: (where: string) => x('allPlaces', { p: where }),
    },
    region: {
      title: (where: string, c: string) => T60(x('T.long', { p: `${where} (${c})` }), Ttoday(`${where} (${c})`), Ttoday(where), T(where)),
      description: (where: string, _c: string, avg: string | null, n: number) => areaDesc(where, avg, null, n),
      towns: x('towns'), byDept: x('byDept'), deptChip: (name: string, n: number) => `${name} · ${places(n)}`, byTown: (where: string) => `${T(where)} · ${x('towns')}`,
    },
    dept: {
      title: (where: string, c: string) => T60(x('T.long', { p: `${where} (${c})` }), Ttoday(`${where} (${c})`), Ttoday(where)), description: areaDesc,
      beaches: (where: string) => x('allPlaces', { p: where }), byMonth: parts('nav')[1], elsewhere: (inR: string) => x('allPlaces', { p: inR }), wholeRegion: x('wholeRegion'), wholeCountry: x('wholeCountry'),
    },
    sea: {
      title: (s: SeaForms) => title(of(s)), description: (s: SeaForms, avg: string | null, r: [string, string] | null, n: number) => areaDesc(r && avg ? of(s) : of(s), avg, null, n),
      avgOver: (n: number) => `${x('avgToday')}: ${places(n)}`, topByCountry: x('topByCountry'), today: (short: string) => `${short}: ${today.toLocaleLowerCase(f.intl)}`,
      normalOfMonth: (m: string, avg: string, min: string, max: string) => `${normal}, ${m}: ${avg}° (${min}–${max}°).`, monthLink: (s: SeaForms, m: string) => `${Tmonth(of(s), m)} →`, whereToday: (s: SeaForms) => x('swimToday', { p: of(s) }),
      frenchCoast: x('frenchCoast'), warmest: x('warmest'), coldest: x('coldest'), byMonth: (s: SeaForms) => x('T.byMonth', { p: of(s) }), allTowns: (s: SeaForms) => x('allPlaces', { p: of(s) }), others: x('otherSeas'),
    },
    seas: {
      title: x('seas.title'), description: (n: number, period: string) => x('seas.desc', { n, period }), h1: x('seas.title'), avgIn: () => x('avgToday'), top: x('seas.top'), all: x('allSeas'), ranking: x('ranking'), subSeas: x('seas.sub'), byMonth: `${x('bySea')}, ${parts('nav')[1].toLocaleLowerCase(f.intl)}`,
    },
    countries: {
      title: x('countries.title'), description: (n: number, spots: number, period: string) => x('countries.desc', { n, b: beaches(spots), period }), h1: x('countries.title'), avgIn: () => x('avgToday'), top: x('countries.top'), all: x('allCountries'), ranking: x('ranking'),
      byMonth: `${x('byCountry')}, ${parts('nav')[1].toLocaleLowerCase(f.intl)}`, franceByDept: `${x('frenchCoast')} · ${x('byDept')}`,
    },
    month: {
      title: (m: string) => T60(`${Tmonth(x('europe'), m)} | SeaTemp`, Tmonth(x('europe'), m)),
      description: (m: string, n: number, r: [string, string] | null, period: string) => D155(`${Tmonth(x('europe'), m)}${r ? `: ${r[0]}–${r[1]} °C` : ''}. ${beaches(n)}. ${x('desc.monthTail', { period })}`, `${Tmonth(x('europe'), m)}. ${x('desc.monthTail', { period })}`),
      h1: (m: string) => x('whereSwim', { m, im: IM[M.indexOf(m)] }), europe: x('europe'), subjectEurope: x('europe'), byCountry: (m: string) => `${cap(m)}: ${x('byCountry').toLocaleLowerCase(f.intl)}`, bySea: (m: string) => `${cap(m)}: ${x('bySea').toLocaleLowerCase(f.intl)}`,
      todayEurope: Ttoday(x('europe')), indexTitle: x('T.byMonth', { p: x('europe') }), indexDescription: (n: number, period: string) => x('months.desc', { n: beaches(n), period }), indexH1: x('months.h1'), pick: x('months.pick'), countriesTitle: x('byCountry'), seasTitle: x('bySea'),
      countryTitle: (where: string, m: string) => T60(`${Tmonth(where, m)} | SeaTemp`, Tmonth(where, m)), countryDescription: monthDesc, countryH1: Tmonth, regionDescription: monthDesc, subject: (where: string) => where,
      byRegion: (c: string, m: string) => `${c}, ${m}: ${x('regions').toLocaleLowerCase(f.intl)}`, byDept: (Mo: string) => `${Mo}: ${x('byDept').toLocaleLowerCase(f.intl)}`, todayIn: Ttoday,
      seaTitle: (s: SeaForms, m: string) => T60(`${Tmonth(of(s), m)} | SeaTemp`, Tmonth(of(s), m)), seaDescription: (s: SeaForms, m: string, g, period: string) => monthDesc(of(s), m, g, period), seaH1: (s: SeaForms, m: string) => Tmonth(of(s), m), seaSubject: of,
      seaByCountry: (s: SeaForms, m: string) => `${s.short}, ${m}: ${x('byCountry').toLocaleLowerCase(f.intl)}`, frenchCoast: (m: string) => `${x('frenchCoast')}, ${m}`, frenchCoastIntro: `${x('byDept')}.`, seaToday: (s: SeaForms) => Ttoday(of(s)),
      avgLabel: (m: string, period: string) => `${avgWord}, ${m} (${period})`, warmestIn: (m: string) => `${x('warmest')}, ${m}`, swim: (where: string, m: string) => x('swimWhere', { p: where, m, im: IM[M.indexOf(m)] }), todayDefault: today, inMonthCol: (m: string) => cap(m), warmestWaters: (m: string) => `${x('warmest')}, ${m}`,
    },
    guides: { title: `${x('guides.h1')} | SeaTemp`, description: x('guides.desc'), h1: x('guides.h1') },
  };

  // ---- prose ----
  const deg = (v: number, d = 1) => `${num(v, d)}°`;
  const abs = (v: number) => deg(Math.abs(v));
  const feel = (w: number, seed: string) => pick(parts(`feel${feelBand(w)}`).slice(1), `${seed}feel`);
  const one = (seed: string, slots: Slots, ...keys: string[]) => x(pick(keys, seed), slots);
  const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} ${x('and')} ${items.at(-1)}`);
  const spanOf = (idx: number[]) => span(idx.map((i) => M[i]));
  const vs = (an: number) => (Math.abs(an) < 0.5 ? x('atNormal') : x(an > 0 ? 'above' : 'below', { d: abs(an) }));
  const trend = (tr: number, seed: string) => one(seed, { d: abs(tr) }, ...(tr > 0 ? ['up1', 'up2'] : ['down1', 'down2']));
  const asOf = (o: { model: boolean; date: string }) => (o.model ? x('now').toLocaleLowerCase(f.intl) : monthDay(o.date));

  function season(months: number[], p: string, period: string, seed: string): string {
    const hi = months.indexOf(Math.max(...months)), lo = months.indexOf(Math.min(...months)), swing = months[hi] - months[lo];
    const warm = monthsAbove(months, 20);
    const out = [one(seed, { p, P: cap(p), m: M[hi], Mo: cap(M[hi]), im: IM[hi], v: deg(months[hi]), m2: M[lo], im2: IM[lo], v2: deg(months[lo]), period }, 'season1', 'season2')];
    if (hi === 8) out.push(x('seasonLate'));
    if (swing < 5) out.push(x('seasonSmall', { d: deg(swing) })); else if (swing > 13) out.push(x('seasonBig', { d: deg(swing) }));
    out.push(warm.length === 12 ? x('over20All') : warm.length ? x('over20', { span: spanOf(warm) }) : x('never20', { v: deg(months[hi]) }));
    return out.join(' ');
  }

  const prose: Prose = {
    spotIntro(s) {
      const obs = latestSst(s), cl = climateOf(s), at = atPlace(s.name), out: string[] = [];
      if (obs) {
        const an = anomaly(s), n = normalNow(s), slots = { p: at, P: cap(at), v: deg(obs.value), when: asOf(obs) };
        const head = an == null || n == null ? x('is1', slots) : `${one(s.id, slots, 'is1', 'is2')} ${cap(vs(an))} (${deg(n)}).${Math.abs(an) >= 3 ? ` ${x('rareGap')}` : ''}`;
        out.push(`${head} ${feel(obs.value, s.id)}`);
        const extra: string[] = [];
        const tr = trend7(s);
        if (tr != null) {
          const n0 = normalOn(s, addDays(obs.date, -7)), n1 = normalOn(s, obs.date), expected = n0 != null && n1 != null ? n1 - n0 : 0;
          extra.push(Math.abs(tr) < 0.3 ? x('flat') : trend(tr, `${s.id}tr`));
          if (Math.abs(tr) >= 0.3 && Math.sign(tr) !== Math.sign(expected) && Math.abs(expected) >= 0.2) extra.push(x(tr > 0 ? 'oddUp' : 'oddDown'));
        }
        const ly = monthlyHistory(s, 13).find((h) => Number(h.month.slice(5)) - 1 === CURRENT_MONTH);
        if (ly) extra.push(one(`${s.id}ly`, { m: M[CURRENT_MONTH], Mo: cap(M[CURRENT_MONTH]), im: IM[CURRENT_MONTH], y: ly.month.slice(0, 4), v: deg(ly.avg), a: deg(ly.min), b: deg(ly.max) }, 'lastYear1', 'lastYear2'));
        out.push(extra.join(' '));
      }
      if (cl) out.push(season(cl.months, at, cl.period, `${s.id}season`));
      const base = s.name.split(/[ -]/)[0];
      const nb = nearby(s, 10).filter((n) => n.km >= 4 && n.km <= 40 && !n.name.startsWith(base)).map((n) => ({ ...n, w: waterNow(n) })).filter((n): n is typeof n & { w: number } => n.w != null);
      if (obs && nb.length) {
        const warmer = nb.filter((n) => n.w - obs.value >= 0.5).sort((a, b) => b.w - a.w)[0], colder = nb.filter((n) => obs.value - n.w >= 0.5).sort((a, b) => a.w - b.w)[0];
        if (!warmer && !colder) out.push(x('nearSame', { list: list(nb.slice(0, 2).map((n) => `${n.name} (${n.km} km)`)) }));
        else out.push([warmer && x('nearWarm', { n: warmer.name, km: warmer.km, v: deg(warmer.w) }), colder && x('nearCold', { n: colder.name, km: colder.km, v: deg(colder.w) })].filter(Boolean).join(' '));
      }
      return out.filter(Boolean);
    },
    spotVerdict(s) {
      const w = waterNow(s);
      if (w == null) return `${x('noReading')}.`;
      const an = anomaly(s), tr = trend7(s);
      return `${dict.comfort(w).label}, ${vs(an ?? 0)}.${tr != null && Math.abs(tr) >= 0.5 ? ` ${trend(tr, s.id)}` : ''}`;
    },
    spotFaq(s) {
      const obs = latestSst(s), cl = climateOf(s), p = atPlace(s.name), P = cap(p), out: { q: string; a: string }[] = [];
      if (obs) {
        const w = obs.value;
        out.push({ q: x('q.now', { p, P }), a: `${deg(w)} (${asOf(obs)}). ${feel(w, `${s.id}faq`)}` });
        out.push({ q: x('q.suit', { p, P }), a: w >= 22 ? x('a.suitNo', { v: deg(w) }) : w >= 19 ? x('a.suitMaybe', { v: deg(w) }) : x('a.suitYes', { v: deg(w), g: wetsuits[gearBand(w)] }) });
      }
      if (cl) {
        const [a, b] = cl.months.map((v, i) => [v, i] as const).sort((c, d) => d[0] - c[0]), ok = monthsAbove(cl.months, 18), warm = monthsAbove(cl.months, 20);
        out.push({ q: x('q.warm', { p, P }), a: x('a.warm', { m: M[a[1]], Mo: cap(M[a[1]]), im: IM[a[1]], v: deg(a[0]), m2: M[b[1]], v2: deg(b[0]), period: cl.period }) });
        out.push({ q: x('q.best', { p, P }), a: `${ok.length ? x('a.over18', { span: spanOf(ok) }) : x('a.never18', { m: M[a[1]], v: deg(a[0]) })}${warm.length ? ` ${warm.length === 12 ? x('over20All') : x('over20', { span: spanOf(warm) })}` : ''}` });
      }
      return out;
    },
    spotDescription(s) {
      const obs = latestSst(s), an = anomaly(s), p = atPlace(s.name), r = s.region !== s.name ? ` (${s.region})` : '';
      if (!obs) return D155(`${T(p + r)}. ${x('desc.spotTail')}`, T(p));
      const head = (q: string) => `${x('desc.spot', { p: q, v: deg(obs.value) })}, ${vs(an ?? 0)}.`;
      return D155(`${head(p + r)} ${x('desc.spotTail')}`, `${head(p)} ${x('desc.spotTail')}`, head(p + r), head(p));
    },
    hubIntro(spots, where, seed, months, period) {
      const out: string[] = [], ranked = byWaterTemp(spots).filter((s): s is typeof s & { water: number } => s.water != null), avg = average(spots), n = averageNormal(spots);
      if (avg != null && ranked.length) {
        out.push(`${x('hub.avg', { p: where, P: cap(where), v: deg(avg), n: places(ranked.length) })}${n != null ? ` ${cap(vs(avg - n))} (${deg(n)}).` : ''}`);
        if (ranked.length > 2) {
          const hot = ranked[0], cold = ranked.at(-1)!, warmer = ranked.filter((s) => (anomaly(s) ?? 0) >= 0.5).length, colder = ranked.filter((s) => (anomaly(s) ?? 0) <= -0.5).length;
          const bits = [x(hot.water - cold.water >= 3 ? 'gapWide' : 'gapSmall', { a: cold.name, va: deg(cold.water), b: hot.name, vb: deg(hot.water) })];
          if (warmer > ranked.length * 0.7) bits.push(x('mostWarm')); else if (colder > ranked.length * 0.7) bits.push(x('mostCold'));
          out.push(bits.join(' '));
        }
      }
      if (months && period) out.push(season(months, where, period, seed));
      return out;
    },
    aroundText(s) {
      const near = placesNear(s, 8).filter((q) => !/\d/.test(q.n) && readableHere(q.n, s.countryKey) && q.n !== s.name), out: string[] = [];
      const bs = near.filter((q) => q.t === 'beach' || q.t === 'cove' || q.t === 'calanque');
      if (bs.length) out.push(x('around.beaches', { p: s.name, list: bs.slice(0, 4).map((b) => `${cap(b.n)} (${b.km} km)`).join(', ') }));
      const others = [near.find((q) => q.t === 'marina' || q.t === 'port'), near.find((q) => q.t === 'lighthouse'), near.find((q) => q.t === 'cape'), near.find((q) => q.t === 'island')].filter((q) => !!q);
      if (others.length) out.push(x('around.sea', { list: others.map((q) => `${cap(q!.n)}${q!.km > 1 ? ` (${q!.km} km)` : ''}`).join(', ') }));
      const bits: string[] = [], city = s.pop < 100_000 ? nearestCity(s) : null;
      if (city) bits.push(x('around.city', { n: city.name, km: city.km }));
      const med = s.sea === 'mediterranee' || PARENT_SEA[s.sea] === 'mediterranee';
      if (TIDAL_SEAS.includes(s.sea)) bits.push(x('tide')); else if (med || s.sea === 'mer-noire') bits.push(x('noTide'));
      const warm = climateOf(s) ? monthsAbove(climateOf(s)!.months, 21) : [];
      if (warm.length && med) bits.push(x('snorkel', { span: spanOf(warm) }));
      if (bits.length) out.push(bits.join(' '));
      return out;
    },
    monthIntro(spots, i, where, seed, groups: MonthGroup[] = [], _kind: GroupKind = 'country') {
      const g = groupMonth(spots, i);
      if (!g) return [];
      const all = Array.from({ length: 12 }, (_, k) => groupMonth(spots, k)!.avg), hi = all.indexOf(Math.max(...all)), lo = all.indexOf(Math.min(...all)), prev = (i + 11) % 12, d = g.avg - all[prev];
      const slots = { p: where, P: cap(where), m: M[i], Mo: cap(M[i]), im: IM[i], v: deg(g.avg), n: places(g.n), period: CLIMATE_PERIOD };
      const out = [`${one(seed + i, slots, 'month1', 'month2')} ${i === hi ? x('monthWarmest') : i === lo ? x('monthColdest') : Math.abs(d) < 0.5 ? x('monthSame') : x(d > 0 ? 'monthUp' : 'monthDown', { d: abs(d) })}`];
      const warm = spots.filter((s) => (monthNormal(s, i) ?? 0) >= 20).length;
      out.push(`${x(g.max - g.min >= 3 ? 'gapWide' : 'gapSmall', { a: g.coldest.name, va: deg(g.min), b: g.warmest.name, vb: deg(g.max) })} ${warm === 0 ? x('month20none') : warm === g.n ? x('month20all') : x('month20share', { s: Math.max(1, Math.round((warm / g.n) * 100)) })}`);
      const ranked = groups.filter((q): q is { name: string; avg: number } => q.avg != null).sort((a, b) => b.avg - a.avg);
      if (ranked.length >= 3) out.push(x('monthTop', { list: ranked.slice(0, 3).map((q) => `${q.name} (${deg(q.avg)})`).join(', '), z: ranked.at(-1)!.name, v: deg(ranked.at(-1)!.avg) }));
      const last = lastObserved(spots, i);
      out.push([g.max - g.min <= 8 ? feel(g.avg, seed + M[i]) : '', last ? x('monthLast', { m: M[i], Mo: cap(M[i]), im: IM[i], y: last.month.slice(0, 4), v: deg(last.avg) }) : ''].filter(Boolean).join(' '));
      return out.filter(Boolean);
    },
    monthFaq(spots, i, where, _subject, groups: MonthGroup[] = []) {
      const g = groupMonth(spots, i);
      if (!g) return [];
      const all = Array.from({ length: 12 }, (_, k) => groupMonth(spots, k)!.avg), hi = all.indexOf(Math.max(...all)), lo = all.indexOf(Math.min(...all));
      const slots = { p: where, P: cap(where), m: M[i], im: IM[i] };
      const out = [{ q: x('q.month', slots), a: x('a.month', { v: deg(g.avg), a: g.coldest.name, va: deg(g.min), b: g.warmest.name, vb: deg(g.max), period: CLIMATE_PERIOD }) }];
      const ranked = groups.filter((q): q is { name: string; avg: number } => q.avg != null).sort((a, b) => b.avg - a.avg);
      if (ranked.length >= 2) out.push({ q: x('q.monthWhere', slots), a: `${ranked.slice(0, 2).map((q) => `${q.name} (${deg(q.avg)})`).join(', ')}. ${x('warmest')}: ${g.warmest.name} (${deg(g.max)}).` });
      out.push({ q: x('q.monthSuit', slots), a: g.avg >= 22 ? x('a.suitNo', { v: deg(g.avg) }) : g.avg >= 19 ? x('a.suitMaybe', { v: deg(g.avg) }) : x('a.suitYes', { v: deg(g.avg), g: wetsuits[gearBand(g.avg)] }) });
      out.push({ q: x('q.warm', { p: where, P: cap(where) }), a: x('a.warmCold', { m: M[hi], Mo: cap(M[hi]), v: deg(all[hi]), m2: M[lo], v2: deg(all[lo]) }) });
      return out;
    },
  };

  // ---- weekly report, 404, legal pages, home page ----
  const gapText = (v: number, n: (v: number) => string) => x(v < 0 ? 'below' : 'above', { d: `${n(Math.abs(v))}°` });
  const bulletin: BulletinText = {
    name: x('b.name'), indexTitle: x('b.title'), indexDescription: x('b.desc'), indexH1: x('b.name'), indexLead: x('b.lead'),
    title: (d) => `${x('b.title')}, ${d}`, description: (d, avg) => D155(`${d}: ${x('b.avg', { v: `${avg}°` })} ${x('b.desc')}`, `${d}: ${x('b.avg', { v: `${avg}°` })}`), stamp: (p, m) => `${x('b.published')}: ${p}. ${x('b.measured')}: ${m}.`.replace(/\.\./g, '.'),
    lead: (avg, n, d7, an, nf) => `${x('b.avg', { v: `${avg}°` })} (${n})${d7 == null ? '' : ` ${Math.abs(d7) < 0.2 ? x('flat') : trend(d7, 'b')}`}${an == null ? '' : ` ${cap(Math.abs(an) < 0.2 ? x('atNormal') : gapText(an, nf))}.`}`,
    warmest: x('warmest'), inEurope: cap(x('europe')), coldest: x('coldest'), moved: x('b.moved'), up: x('b.up'), down: x('b.down'), calm: (th) => x('b.calm', { d: `${th}°` }), normal: x('b.vsNormal'),
    cols: { sea, avg: avgWord, d7: x('b.days7'), anom: x('b.gap') }, biggestGap: (name, v, n) => `${name}: ${gapText(v, n)}.`, swim: x('b.swim'), noSuit: x('b.noSuit'), suit: x('b.suit'), none20: x('b.none20'),
    source: (period) => x('b.source', { period }), all: x('b.all'), previous: x('b.previous'), next: x('b.next'), item: (d) => `${x('b.name')}: ${d}`, itemSub: (avg, d7) => `${cap(x('europe'))} ${avg}°, ${d7} (${x('b.days7')})`, feedTitle: `SeaTemp: ${x('b.name')}`, homeTitle: x('b.name'),
  };
  const notFound = { title: `${x('nf.title')} | SeaTemp`, h1: x('nf.title'), text: x('nf.text'), home: x('nf.home') };
  const legal = {
    legal: x('legal'), privacy: x('privacy'), credits: x('credits'), publisher: x('l.publisher'), contact: x('l.contact'), director: x('l.director'), hosting: x('l.hosting'), usa: x('l.usa'), data: x('l.data'), dataText: x('l.dataText'),
    pv: [x('pv.site'), x('pv.ads'), x('pv.consent'), x('pv.cookie')], adsTitle: x('pv.adsTitle'), maps: x('pv.maps'), photos: x('pv.photos'), creditsText: x('l.creditsText'), by: x('l.by'), licence: x('l.licence'), cropped: x('l.cropped'),
  };
  const howTo = [x('how1'), x('how2'), x('how3')];
  /** Texts of the file used nowhere so far (for a check after a full build). */
  const check = () => [...K.keys()].filter((k) => !used.has(k));
  return { dict, prose, bulletin, notFound, legal, howTo, check };
}
/** "CET" in winter, "CEST" in summer: the time on the page is the one in Paris. */
function parisZone(d: Date): string {
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Paris' }).format(d));
  return (h - d.getUTCHours() + 24) % 24 === 2 ? 'CEST' : 'CET';
}
export type Built = ReturnType<typeof build>;
