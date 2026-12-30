// Index of the sitemaps, at the address already given to Google (robots.txt and Search Console).
import type { APIRoute } from 'astro';
import { sitemapFiles, SITEMAP_LASTMOD } from '../lib/sitemap';

export const GET: APIRoute = ({ site }) => {
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
    + sitemapFiles().map((f) => `<sitemap><loc>${new URL(f.path, site).href}</loc><lastmod>${SITEMAP_LASTMOD[f.kind]}</lastmod></sitemap>`).join('\n')
    + `\n</sitemapindex>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
