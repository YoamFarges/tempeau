// Format of the packed pages, shared by scripts/pack-towns.ts (writes) and functions/[[path]].ts (reads).
// Cloudflare Pages stops at 20,000 files on the free plan, so town pages are stored several per file:
// /_towns/<n>.bin = 4 bytes (length of the index) + index as JSON { path: [offset, length] } + the gzipped pages.
/** Number of files. About 14 pages each with 14,000 pages; raise it when a file goes over 1 MB. */
export const PACKS = 1024;
export type PackIndex = Record<string, [offset: number, length: number]>;

/** The file holding a page (FNV-1a hash of its path). */
export function packOf(path: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < path.length; i++) h = Math.imul(h ^ path.charCodeAt(i), 0x01000193);
  return `/_towns/${(h >>> 0) % PACKS}.bin`;
}
