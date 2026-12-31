// The languages described by one text file each, ready to use: interface, prose, weekly report, 404 and legal texts.
import { build, type Built } from './engine';
import { MORE_LANGS, type MoreLang } from './defs';

export const more = Object.fromEntries(MORE_LANGS.map((l) => [l, build(l)])) as Record<MoreLang, Built>;
export const isMore = (l: string): l is MoreLang => (MORE_LANGS as string[]).includes(l);
