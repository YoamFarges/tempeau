// The sitemaps: one file per language and kind of page (/sitemap-fr-places.xml…), listed in /sitemap-index.xml.
// Split this way, Search Console shows how many French town pages are indexed, apart from the German month pages.
// <lastmod> is the day the content of the page last changed, because Google only uses the field when it is always true:
//  - towns and areas show today's water temperature: the day of the build;
//  - month pages show 10-year normals and the last complete month: the first day of the current month;
//  - guides: their own `updated` date; weekly bulletins: the day they came out (they never change afterwards).
// Legal pages are noindex and stay out.
import { allPages, type Page } from './routes';
import { homeUrl, BUILD_TIME } from './data';
import { LANGS, type Lang } from '../i18n/langs';
import { bulletins } from './bulletin';

export const SITEMAP_KINDS = ['places', 'areas', 'months', 'guides'] as const;
export type SitemapKind = (typeof SITEMAP_KINDS)[number];

const today = BUILD_TIME.toISOString().slice(0, 10);
const thisMonth = `${today.slice(0, 7)}-01`;

function entry(p: Page): { kind: SitemapKind; lastmod: string } | null {
  const r = p.route;
  switch (r.view) {
    case 'spot': return { kind: 'places', lastmod: today };
    case 'region': case 'dept': case 'country': case 'sea': case 'seas': case 'countries': return { kind: 'areas', lastmod: today };
    case 'month': case 'countryMonth': case 'seaMonth': case 'regionMonth': case 'months': return { kind: 'months', lastmod: thisMonth };
    case 'guide': return { kind: 'guides', lastmod: r.guide.data.updated.toISOString().slice(0, 10) };
    case 'guides': return { kind: 'guides', lastmod: thisMonth };
    case 'bulletin': return { kind: 'guides', lastmod: r.bulletin.date };
    case 'bulletins': return { kind: 'guides', lastmod: bulletins[0]?.date ?? thisMonth };
    default: return null; // legal, privacy, credits
  }
}

export async function sitemapUrls(lang: Lang, kind: SitemapKind): Promise<{ url: string; lastmod: string }[]> {
  const out = kind === 'areas' ? [{ url: homeUrl(lang), lastmod: today }] : [];
  for (const p of await allPages()) {
    if (p.lang !== lang) continue;
    const e = entry(p);
    if (e?.kind === kind) out.push({ url: p.url, lastmod: e.lastmod });
  }
  return out;
}

export const sitemapFiles = () => LANGS.flatMap((lang) => SITEMAP_KINDS.map((kind) => ({ lang, kind, path: `/sitemap-${lang}-${kind}.xml` })));
export const SITEMAP_LASTMOD = { places: today, areas: today, months: thisMonth, guides: thisMonth } satisfies Record<SitemapKind, string>;
