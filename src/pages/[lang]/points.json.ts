import type { APIRoute } from 'astro';
import { slugify } from '../../lib/geo';
import { mapPoints, spotsOf, spotIn, LANGS, type Lang } from '../../lib/data';

export function getStaticPaths() {
  return LANGS.map((lang) => ({ params: { lang } }));
}

// All spots for the Europe map and the search (loaded by the browser, keeps the HTML light).
// `x`: the place's names in the other languages, so a search for "Napoli" or "Neapel" finds Naples. In Latin letters only,
// and without the names that differ by an accent, which the search ignores: 19 languages would double the file.
const LATIN = /^[\p{Script=Latin}\s\d'’.,()/-]+$/u;
export const GET: APIRoute = ({ params }) => {
  const lang = params.lang as Lang;
  const spots = spotsOf(lang);
  const points = mapPoints(spots).map(({ i: _, ...p }, i) => { // the position is the array index here
    const s = spots[i];
    const seen = new Set([slugify(s.name)]);
    const others = LANGS.filter((l) => l !== lang).map((l) => spotIn(l, s.id).name).filter((n) => LATIN.test(n) && !seen.has(slugify(n)) && seen.add(slugify(n)));
    return others.length ? { ...p, x: others.join('|') } : p;
  });
  return new Response(JSON.stringify(points), { headers: { 'Content-Type': 'application/json' } });
};
