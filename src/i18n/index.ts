// One entry point for everything that depends on the language: interface text and grammar (t), data-driven prose.
import type { Lang } from './langs';
import { fr, type Dict } from './fr';
import { en } from './en';
import { de } from './de';
import { it } from './it';
import { prose as proseFr } from './prose/fr';
import { prose as proseEn } from './prose/en';
import { prose as proseDe } from './prose/de';
import { prose as proseIt } from './prose/it';
import type { Prose } from './prose/common';
import { MORE_LANGS, type MoreLang } from './more/defs';
import { more } from './more';

const DICTS: Record<Lang, Dict> = { fr, en, de, it, ...Object.fromEntries(MORE_LANGS.map((l) => [l, more[l].dict])) as Record<MoreLang, Dict> };
const PROSE: Record<Lang, Prose> = { fr: proseFr, en: proseEn, de: proseDe, it: proseIt, ...Object.fromEntries(MORE_LANGS.map((l) => [l, more[l].prose])) as Record<MoreLang, Prose> };

export const T = (lang: Lang): Dict => DICTS[lang];
export const proseOf = (lang: Lang): Prose => PROSE[lang];
export { LANGS, MENU_LANGS, LANG_META, DEFAULT_LANG, isLang, hasGuides, type Lang } from './langs';
export type { Dict };
