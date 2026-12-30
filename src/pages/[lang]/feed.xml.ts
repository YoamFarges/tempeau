// RSS feed of the weekly bulletins, one per language (/fr/feed.xml). Google reads feeds to find new pages quickly,
// next to the sitemap; it is also what a feed reader or a newsroom subscribes to.
import type { APIRoute } from 'astro';
import { LANGS, LANG_META, T, type Lang } from '../../i18n';
import { BULLETIN_TEXT } from '../../i18n/bulletin';
import { bulletins, bulletinUrl, bulletinsUrl, feedUrl } from '../../lib/bulletin';

export const getStaticPaths = () => LANGS.map((lang) => ({ params: { lang } }));

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const GET: APIRoute = ({ params, site }) => {
  const lang = params.lang as Lang, x = BULLETIN_TEXT[lang], t = T(lang), intl = LANG_META[lang].intl;
  const abs = (u: string) => new URL(u, site).href;
  const long = (d: string) => new Intl.DateTimeFormat(intl, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`));
  const n1 = (v: number) => t.num(v, 1);
  const items = bulletins.slice(0, 30).map((b) => `<item>
<title>${esc(x.title(long(b.date)))}</title>
<link>${abs(bulletinUrl(lang, b.date))}</link>
<guid isPermaLink="true">${abs(bulletinUrl(lang, b.date))}</guid>
<pubDate>${new Date(`${b.date}T06:00:00Z`).toUTCString()}</pubDate>
<description>${esc(x.lead(n1(b.europe.avg), b.europe.n.toLocaleString(intl), b.europe.d7, b.europe.anom, n1))}</description>
</item>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${esc(x.feedTitle)}</title>
<link>${abs(bulletinsUrl(lang))}</link>
<atom:link href="${abs(feedUrl(lang))}" rel="self" type="application/rss+xml" />
<description>${esc(x.indexDescription)}</description>
<language>${LANG_META[lang].html}</language>
${bulletins[0] ? `<lastBuildDate>${new Date(`${bulletins[0].date}T06:00:00Z`).toUTCString()}</lastBuildDate>\n` : ''}${items}
</channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
