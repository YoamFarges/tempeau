// Names of the beach pages, in every language: a sentence says "at the beach of…" for them and "in…" for a town.
// Filled by data.ts when it names the places; kept apart so that the grammar files don't import the data.
const names = new Set<string>();
export const addBeachName = (name: string) => names.add(name);
export const isBeachName = (name: string) => names.has(name);
