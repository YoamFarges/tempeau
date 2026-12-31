// Names and URL words of the languages described by one text file each (es.ts, pl.ts…), read from the first lines of the
// file (_name, _seas, _paths…). No data import here: places.ts and data.ts are built on top of this.
// Countries and months come from the browser standard (Intl), so there is no list to keep up to date.
import type { Sea } from '../../lib/geo';
import es from './es'; import pt from './pt'; import nl from './nl'; import pl from './pl'; import cs from './cs';
import sk from './sk'; import hu from './hu'; import ro from './ro'; import hr from './hr'; import bg from './bg';
import el from './el'; import sv from './sv'; import da from './da'; import no from './no'; import fi from './fi';

export const MORE = { es, pt, nl, pl, cs, sk, hu, ro, hr, bg, el, sv, da, no, fi };
export type MoreLang = keyof typeof MORE;
export const MORE_LANGS = Object.keys(MORE) as MoreLang[];

const SEAS: Sea[] = ['manche', 'atlantique', 'mer-du-nord', 'mer-baltique', 'mer-de-norvege', 'mer-d-irlande', 'mediterranee', 'adriatique', 'mer-egee', 'mer-ionienne', 'mer-tyrrhenienne', 'mer-noire'];
const SECTIONS = ['seas', 'months', 'countries', 'guides', 'bulletin', 'legal', 'privacy', 'credits'] as const;
export const COUNTRY_CODES: Record<string, string> = {
  france: 'FR', espagne: 'ES', portugal: 'PT', italie: 'IT', grece: 'GR', croatie: 'HR', montenegro: 'ME', albanie: 'AL',
  slovenie: 'SI', malte: 'MT', chypre: 'CY', monaco: 'MC', 'royaume-uni': 'GB', irlande: 'IE', belgique: 'BE', 'pays-bas': 'NL',
  allemagne: 'DE', danemark: 'DK', norvege: 'NO', suede: 'SE', finlande: 'FI', estonie: 'EE', lettonie: 'LV', lituanie: 'LT',
  pologne: 'PL', islande: 'IS', 'iles-feroe': 'FO', bulgarie: 'BG', roumanie: 'RO',
};

/** "jan", "feb"… for table heads. Three letters would give June and July the same label in Czech and Greek. */
const SHORT: Record<string, string> = { červen: 'čvn', červenec: 'čvc', Ιούνιος: 'Ιουν', Ιούλιος: 'Ιουλ' };
export const shortMonth = (m: string) => SHORT[m] ?? m.slice(0, 3);

export type LangDef = {
  name: string; intl: string;
  /** Country (French key) shown first to these readers. */
  own: string;
  months: string[];
  /** "in January", for each month. */
  inMonths: string[];
  countries: Record<string, string>;
  seas: Record<Sea, { name: string; short: string }>;
  /** Form used in a sentence for the countries, regions and seas that need more than the default ("en los Países Bajos"). */
  forms: Record<string, string>;
  paths: Record<(typeof SECTIONS)[number], string>;
  /** Every other line: the texts. */
  text: Map<string, string>;
};

function read(code: MoreLang): LangDef {
  const text = new Map<string, string>(), head: Record<string, string> = {};
  for (const line of MORE[code].split('\n').filter((l) => l.trim())) {
    const i = line.indexOf('='), k = line.slice(0, i).trim(), v = line.slice(i + 1).trim();
    if (k.startsWith('_')) head[k.slice(1)] = v;
    else if (text.has(k)) throw new Error(`Language ${code}: "${k}" is there twice`);
    else text.set(k, v);
  }
  const { name, intl, own, im, seas, forms = '', paths } = head;
  // Browsers give Greek months in the genitive ("31 Δεκεμβρίου"); on its own a month is in the nominative.
  const months = code === 'el' ? 'Ιανουάριος Φεβρουάριος Μάρτιος Απρίλιος Μάιος Ιούνιος Ιούλιος Αύγουστος Σεπτέμβριος Οκτώβριος Νοέμβριος Δεκέμβριος'.split(' ')
    : Array.from({ length: 12 }, (_, m) => new Intl.DateTimeFormat(intl, { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, m, 15))));
  const list = (s: string) => s.split('|').map((v) => v.trim()).filter(Boolean);
  const inMonths = im.includes('{m}') ? months.map((m) => im.replace('{m}', m)) : list(im);
  const words = paths.split(/\s+/), seaNames = list(seas);
  if (inMonths.length !== 12 || words.length !== SECTIONS.length || seaNames.length !== SEAS.length) throw new Error(`Language ${code}: _im, _paths or _seas has the wrong number of items`);
  const countryNames = new Intl.DisplayNames([intl], { type: 'region' });
  return {
    name, intl, own, months, inMonths, text,
    countries: Object.fromEntries(Object.entries(COUNTRY_CODES).map(([k, cc]) => [k, countryNames.of(cc)!])),
    seas: Object.fromEntries(SEAS.map((s, i) => { const [n, short = n] = seaNames[i].split('/'); return [s, { name: n, short }]; })) as LangDef['seas'],
    forms: Object.fromEntries(list(forms).map((f) => [f.slice(0, f.indexOf(':')).trim(), f.slice(f.indexOf(':') + 1).trim()])),
    paths: Object.fromEntries(SECTIONS.map((s, i) => [s, words[i]])) as LangDef['paths'],
  };
}
export const DEFS = Object.fromEntries(MORE_LANGS.map((l) => [l, read(l)])) as Record<MoreLang, LangDef>;

// A text missing in one language, or a typo in its key, stops the build. Spanish is the reference.
for (const l of MORE_LANGS) {
  const a = [...DEFS.es.text.keys()], b = DEFS[l].text;
  const bad = [...a.filter((k) => !b.has(k)).map((k) => `-${k}`), ...[...b.keys()].filter((k) => !DEFS.es.text.has(k)).map((k) => `+${k}`)];
  if (bad.length) throw new Error(`Language ${l}: keys differ from es.ts: ${bad.join(', ')}`);
}
/** Sea forms for a sentence: the languages without articles use the bare name. */
export const seaFormsOf = (l: MoreLang) => {
  const d = DEFS[l], inTpl = d.text.get('in')!;
  return Object.fromEntries(SEAS.map((s) => {
    const { name, short } = d.seas[s], form = d.forms[short] ?? d.forms[name] ?? inTpl.replace('{p}', name);
    return [s, { name, short, the: form, of: form, in: form }];
  })) as Record<Sea, { name: string; short: string; the: string; of: string; in: string }>;
};
