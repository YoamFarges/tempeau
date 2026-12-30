// /sitemap-fr-places.xml, /sitemap-de-months.xml… (see src/lib/sitemap.ts).
import type { APIRoute } from 'astro';
import { sitemapFiles, sitemapUrls, type SitemapKind } from '../lib/sitemap';
import type { Lang } from '../i18n/langs';

export function getStaticPaths() {
  return sitemapFiles().map(({ lang, kind }) => ({ params: { name: `${lang}-${kind}` }, props: { lang, kind } }));
}

export const GET: APIRoute = async ({ props, site }) => {
  const { lang, kind } = props as { lang: Lang; kind: SitemapKind };
  const urls = await sitemapUrls(lang, kind);
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
    + urls.map((u) => `<url><loc>${new URL(u.url, site).href}</loc><lastmod>${u.lastmod}</lastmod></url>`).join('\n')
    + `\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
