import type { APIRoute } from 'astro';

// Robots of SEO tools read whole sites without bringing a visitor, and each page counts in Cloudflare's free 100,000 requests a day.
const NOT_WELCOME = ['AhrefsBot', 'SemrushBot', 'MJ12bot', 'DotBot', 'BLEXBot', 'DataForSeoBot', 'serpstatbot', 'Bytespider',
  'GPTBot', 'ExaSearchBot', 'KeenableBot', 'RiverBot', 'ShapBot', 'meta-externalagent'];

export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\n\n${NOT_WELCOME.map((b) => `User-agent: ${b}`).join('\n')}\nDisallow: /\n\nUser-agent: PerplexityBot\nAllow: /en/\nAllow: /fr/\nDisallow: /\n\nSitemap: ${new URL('sitemap-index.xml', site).href}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
