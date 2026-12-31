// Format of the packed pages, shared by scripts/pack-pages.ts (writes) and functions/[[path]].ts (reads).
// Cloudflare Pages stops at 20,000 files on the free plan, so the pages of each language are stored several per file:
// /_pages/<lang>-<n>.bin = 4 bytes (length of the index) + the index as JSON + pieces of compressed HTML.
// Two pages of a language share most of their HTML (styles, menus, footer): each piece is stored once per file, and a page
// is a list of pieces. The pieces are raw deflate blocks, so putting them end to end gives a valid gzip stream without
// compressing anything again.
/** Files per language: about 25 pages each. Raise it when a file goes over 1 MB. */
export const PACKS = 256;
export type PackIndex = {
  /** Pieces: [offset, length] in the file, after the index. */
  c: [number, number][];
  /** Pages: path → [CRC-32 and size of the whole HTML, then the pieces in order]. */
  p: Record<string, [crc: number, size: number, ...pieces: number[]]>;
};

/** The file holding a page (/fr/france/… → language "fr", then the FNV-1a hash of its path). */
export function packOf(path: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < path.length; i++) h = Math.imul(h ^ path.charCodeAt(i), 0x01000193);
  return `/_pages/${path.slice(1, 3)}-${(h >>> 0) % PACKS}.bin`;
}

/** The gzip file of a page, or null if the page is not in this pack. */
export function unpack(pack: ArrayBuffer, path: string): Uint8Array<ArrayBuffer> | null {
  const view = new DataView(pack), start = 4 + view.getUint32(0);
  const index: PackIndex = JSON.parse(new TextDecoder().decode(new Uint8Array(pack, 4, start - 4)));
  if (!Object.hasOwn(index.p, path)) return null;
  const [crc, size, ...pieces] = index.p[path];
  const out = new Uint8Array(10 + pieces.reduce((n, i) => n + index.c[i][1], 0) + 10);
  out.set([0x1f, 0x8b, 8, 0, 0, 0, 0, 0, 2, 255]); // gzip header, no date
  let at = 10;
  for (const i of pieces) {
    const [offset, length] = index.c[i];
    out.set(new Uint8Array(pack, start + offset, length), at);
    at += length;
  }
  out.set([3, 0], at); // empty last block
  const end = new DataView(out.buffer, at + 2);
  end.setUint32(0, crc, true);
  end.setUint32(4, size, true);
  return out;
}
