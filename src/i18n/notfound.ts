// Texts of the "page not found" pages (src/components/NotFound.astro).
import type { Lang } from './langs';
import { MORE_LANGS, type MoreLang } from './more/defs';
import { more } from './more';

type Text = { title: string; h1: string; text: string; home: string };
export const NOT_FOUND: Record<Lang, Text> = {
  fr: { title: 'Page introuvable | SeaTemp', h1: 'Cette page n\'existe pas', text: 'L\'adresse a peut-être changé, ou la ville n\'est plus suivie. La recherche en haut de page retrouve une ville en trois lettres.', home: 'Voir la carte du jour' },
  en: { title: 'Page not found | SeaTemp', h1: 'This page does not exist', text: 'The address may have changed, or the town is no longer tracked. The search at the top of the page finds a town in three letters.', home: 'See today\'s map' },
  de: { title: 'Seite nicht gefunden | SeaTemp', h1: 'Diese Seite gibt es nicht', text: 'Die Adresse hat sich vielleicht geändert, oder der Ort wird nicht mehr erfasst. Die Suche oben auf der Seite findet einen Ort mit drei Buchstaben.', home: 'Zur Karte von heute' },
  it: { title: 'Pagina non trovata | SeaTemp', h1: 'Questa pagina non esiste', text: 'L\'indirizzo potrebbe essere cambiato, o la località non è più seguita. La ricerca in alto trova una località con tre lettere.', home: 'Vai alla mappa di oggi' },
  ...Object.fromEntries(MORE_LANGS.map((l) => [l, more[l].notFound])) as Record<MoreLang, Text>,
};
