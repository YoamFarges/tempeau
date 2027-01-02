// Languages of the site. Every page lives under /<lang>/; "/" sends visitors to their language (functions/_lib/home.ts).
// The first four are written by hand (fr.ts, en.ts…, with guides); the others come from one text file each (more/es.ts…).
export const LANGS = ['fr', 'en', 'de', 'it', 'es', 'pt', 'nl', 'pl', 'cs', 'sk', 'hu', 'ro', 'hr', 'bg', 'el', 'sv', 'da', 'no', 'fi'] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = 'en'; // for visitors whose browser asks for none of them (and for crawlers)
/** Languages with articles in src/content/guides/. The others show no link to the guides. */
export const GUIDE_LANGS: readonly Lang[] = ['fr', 'en', 'de', 'it'];
export const hasGuides = (l: Lang) => GUIDE_LANGS.includes(l);

const meta = (name: string, intl: string, html = intl.slice(0, 2)) => ({ name, html, og: intl.replace('-', '_'), intl });
export const LANG_META: Record<Lang, { name: string; html: string; og: string; intl: string }> = {
  fr: meta('Français', 'fr-FR'), en: meta('English', 'en-GB'), de: meta('Deutsch', 'de-DE'), it: meta('Italiano', 'it-IT'),
  es: meta('Español', 'es-ES'), pt: meta('Português', 'pt-PT'), nl: meta('Nederlands', 'nl-NL'), pl: meta('Polski', 'pl-PL'),
  cs: meta('Čeština', 'cs-CZ'), sk: meta('Slovenčina', 'sk-SK'), hu: meta('Magyar', 'hu-HU'), ro: meta('Română', 'ro-RO'),
  hr: meta('Hrvatski', 'hr-HR'), bg: meta('Български', 'bg-BG'), el: meta('Ελληνικά', 'el-GR'), sv: meta('Svenska', 'sv-SE'),
  da: meta('Dansk', 'da-DK'), no: meta('Norsk', 'nb-NO'), fi: meta('Suomi', 'fi-FI'),
};

/** Order of the language lists people see: English, then by number of native speakers in Europe (roughly). */
export const MENU_LANGS: readonly Lang[] = ['en', 'de', 'fr', 'it', 'es', 'pl', 'nl', 'ro', 'el', 'pt', 'hu', 'cs', 'sv', 'bg', 'da', 'fi', 'sk', 'no', 'hr'];

export const isLang = (s: string | undefined): s is Lang => !!s && (LANGS as readonly string[]).includes(s);
