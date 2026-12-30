// Cloudflare Pages Function for "/" (sent to the visitor's language, _lib/home.ts) and the town pages
// (/fr/france/bretagne/saint-malo/): it takes the page out of its pack
// (_lib/pack.ts). It does no computing beyond that: the free plan allows 10 ms per request.
// Everything else is a plain file, or a 404 page, left to Cloudflare. public/_routes.json lists what comes through here.
import { homeRedirect } from './_lib/home';
import { packOf, type PackIndex } from './_lib/pack';

type Ctx = { request: Request; env: { ASSETS: { fetch(url: URL | string): Promise<Response> } }; next(): Promise<Response> };
const TOWN = /^\/(?:fr|en|de|it)\/[^/]+\/[^/]+\/[^/]+\/?$/;

export const onRequest = async ({ request, env, next }: Ctx): Promise<Response> => {
  const url = new URL(request.url);
  if (url.pathname === '/' && request.method === 'GET') return homeRedirect(request);
  if ((request.method !== 'GET' && request.method !== 'HEAD') || !TOWN.test(url.pathname)) return next();
  const path = url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`;
  const file = await env.ASSETS.fetch(new URL(packOf(path), url));
  if (!file.ok) return next();
  const pack = await file.arrayBuffer();
  const size = new DataView(pack).getUint32(0);
  const index: PackIndex = JSON.parse(new TextDecoder().decode(new Uint8Array(pack, 4, size)));
  const entry = Object.hasOwn(index, path) ? index[path] : null;
  if (!entry) return next();
  if (path !== url.pathname) return new Response(null, { status: 308, headers: { Location: path + url.search } });

  const [offset, length] = entry;
  // Same policy as the files of the site: browsers keep the page but ask each time whether it changed.
  const headers = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate', 'Content-Encoding': 'gzip' };
  // `encodeBody: manual`: the bytes are already gzipped, Cloudflare must not compress them again.
  return new Response(new Uint8Array(pack, 4 + size + offset, length), { headers, encodeBody: 'manual' } as ResponseInit);
};
