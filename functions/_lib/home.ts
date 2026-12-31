// "/": send each visitor to the home page in their language.
// Order: the language they picked in the switcher (cookie "tempeau_lang"), then their browser's Accept-Language, then English.
import { LANGS } from '../../src/i18n/langs';

const FALLBACK = 'en';

/** Languages from an Accept-Language header, best first: "de-CH,de;q=0.9,en;q=0.8" → ["de", "de", "en"]. */
function accepted(header: string | null): string[] {
  if (!header) return [];
  return header.split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().split(';');
      const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
      const code = tag.slice(0, 2).toLowerCase();
      return { lang: code === 'nb' || code === 'nn' ? 'no' : code, // Norwegian browsers say nb or nn
        q: q ? Number(q.slice(2)) || 0 : 1 };
    })
    .filter((x) => x.q > 0)
    .sort((a, b) => b.q - a.q)
    .map((x) => x.lang);
}

export const homeRedirect = (request: Request): Response => {
  const cookie = /(?:^|;\s*)tempeau_lang=([a-z]{2})/.exec(request.headers.get('Cookie') ?? '')?.[1];
  const lang = [cookie, ...accepted(request.headers.get('Accept-Language'))].find((l) => l && (LANGS as readonly string[]).includes(l)) ?? FALLBACK;
  return new Response(null, {
    status: 302,
    headers: {
      Location: new URL(`/${lang}/`, request.url).href,
      // Caches must keep one answer per language, and none for visitors with a saved choice.
      Vary: 'Accept-Language, Cookie',
      'Cache-Control': 'private, max-age=0',
    },
  });
};
