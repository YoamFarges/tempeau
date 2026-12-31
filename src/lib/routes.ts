// Every page of the site, in every language. URLs come from the helpers in data.ts, so links and routes always agree.
// `key` is the same for the translations of one page: it gives the hreflang links and the language switcher.
import { getCollection, type CollectionEntry } from 'astro:content';
import { LANGS, hasGuides, type Lang } from '../i18n/langs';
import { SEGMENTS } from '../i18n/places';
import {
  spotsOf, regions, countries, departments, seas, spotUrl, regionUrl, countryUrl, deptUrl, seaUrl, seaMonthUrl, countryMonthUrl,
  monthUrl, sectionUrl, homeUrl, regionMonthUrl, hasRegionMonths, hasCountryMonths, type Spot, type Region, type Country, type Dept, type SeaGroup,
} from './data';
import { bulletins, bulletinUrl, bulletinsUrl, type Bulletin } from './bulletin';

export type Route =
  | { view: 'spot'; spot: Spot }
  | { view: 'region'; region: Region }
  | { view: 'regionMonth'; region: Region; month: number }
  | { view: 'dept'; dept: Dept }
  | { view: 'country'; country: Country }
  | { view: 'countryMonth'; country: Country; month: number }
  | { view: 'sea'; sea: SeaGroup }
  | { view: 'seaMonth'; sea: SeaGroup; month: number }
  | { view: 'seas' | 'countries' | 'months' | 'guides' | 'legal' | 'privacy' | 'credits' }
  | { view: 'month'; month: number }
  | { view: 'guide'; guide: CollectionEntry<'guides'> }
  | { view: 'bulletins' }
  | { view: 'bulletin'; bulletin: Bulletin };
export type Page = { lang: Lang; url: string; key: string; route: Route };

const guideUrl = (lang: Lang, slug: string) => `/${lang}/${SEGMENTS[lang].guides}/${slug}/`;
export const guideHref = (g: CollectionEntry<'guides'>) => {
  const [lang, slug] = g.id.split('/') as [Lang, string];
  return guideUrl(lang, slug);
};

let all: Promise<Page[]> | null = null;
/** All pages except the home pages (/fr/, /en/…), which have their own route. */
export function allPages(): Promise<Page[]> {
  all ??= (async () => {
    const guides = await getCollection('guides');
    const out: Page[] = [];
    for (const lang of LANGS) {
      const add = (url: string, key: string, route: Route) => out.push({ lang, url, key, route });
      for (const spot of spotsOf(lang)) add(spotUrl(spot), `spot:${spot.id}`, { view: 'spot', spot });
      for (const region of regions(lang)) {
        add(regionUrl(region), `region:${region.key}`, { view: 'region', region });
        if (hasRegionMonths(region)) {
          for (let m = 0; m < 12; m++) add(regionMonthUrl(region, m), `region-month:${region.key}:${m}`, { view: 'regionMonth', region, month: m });
        }
      }
      for (const dept of departments(lang)) add(deptUrl(dept), `dept:${dept.code}`, { view: 'dept', dept });
      for (const country of countries(lang)) {
        add(countryUrl(country), `country:${country.key}`, { view: 'country', country });
        if (hasCountryMonths(country)) {
          for (let m = 0; m < 12; m++) add(countryMonthUrl(country, m), `country-month:${country.key}:${m}`, { view: 'countryMonth', country, month: m });
        }
      }
      for (const sea of seas(lang)) {
        add(seaUrl(sea.sea, lang), `sea:${sea.sea}`, { view: 'sea', sea });
        for (let m = 0; m < 12; m++) add(seaMonthUrl(sea.sea, m, lang), `sea-month:${sea.sea}:${m}`, { view: 'seaMonth', sea, month: m });
      }
      for (let m = 0; m < 12; m++) add(monthUrl(m, lang), `month:${m}`, { view: 'month', month: m });
      for (const view of ['seas', 'countries', 'months', ...(hasGuides(lang) ? ['guides' as const] : []), 'legal', 'privacy', 'credits'] as const) add(sectionUrl(lang, view), view, { view });
      add(bulletinsUrl(lang), 'bulletins', { view: 'bulletins' });
      for (const bulletin of bulletins) add(bulletinUrl(lang, bulletin.date), `bulletin:${bulletin.date}`, { view: 'bulletin', bulletin });
      for (const guide of guides.filter((g) => g.id.startsWith(`${lang}/`))) add(guideHref(guide), `guide:${guide.data.key}`, { view: 'guide', guide });
    }
    const seen = new Set<string>();
    for (const p of out) {
      if (seen.has(p.url)) throw new Error(`Two pages share the URL ${p.url}`);
      seen.add(p.url);
    }
    return out;
  })();
  return all;
}

let byUrl: Map<string, Page> | null = null;
/** The page at an address, if there is one. */
export async function pageAt(url: string): Promise<Page | undefined> {
  byUrl ??= new Map((await allPages()).map((p) => [p.url, p]));
  return byUrl.get(url);
}

let byKey: Map<string, Partial<Record<Lang, string>>> | null = null;
/** URLs of the same page in each language. */
export async function alternates(key: string): Promise<Partial<Record<Lang, string>>> {
  if (key === 'home') return Object.fromEntries(LANGS.map((l) => [l, homeUrl(l)]));
  if (!byKey) {
    byKey = new Map();
    for (const p of await allPages()) (byKey.get(p.key) ?? byKey.set(p.key, {}).get(p.key)!)[p.lang] = p.url;
  }
  return byKey.get(key) ?? {};
}
