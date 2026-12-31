// Cloudflare Pages Function for "/" (sent to the visitor's language, _lib/home.ts) and every page under /<lang>/: it takes
// the page out of its pack (_lib/pack.ts). It does no computing beyond that: the free plan allows 10 ms per request.
// Everything else is a plain file, or a 404 page, left to Cloudflare. _routes.json (written by scripts/pack-pages.ts) lists
// what comes through here.
import { homeRedirect } from './_lib/home';
import { packOf, unpack } from './_lib/pack';

type Ctx = { request: Request; env: { ASSETS: { fetch(url: URL | string): Promise<Response> } }; next(): Promise<Response> };
const PAGE = /^\/[a-z]{2}\/[^.]+$/;

export const onRequest = async ({ request, env, next }: Ctx): Promise<Response> => {
  const url = new URL(request.url);
  if (url.pathname === '/' && request.method === 'GET') return homeRedirect(request);
  if ((request.method !== 'GET' && request.method !== 'HEAD') || !PAGE.test(url.pathname)) return next();
  const path = url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`;
  const file = await env.ASSETS.fetch(new URL(packOf(path), url));
  const page = file.ok ? unpack(await file.arrayBuffer(), path) : null;
  if (!page) return next();
  if (path !== url.pathname) return new Response(null, { status: 308, headers: { Location: path + url.search } });
  // Same policy as the files of the site: browsers keep the page but ask each time whether it changed.
  const headers = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate', 'Content-Encoding': 'gzip' };
  // `encodeBody: manual`: the bytes are already gzipped, Cloudflare must not compress them again.
  return new Response(page, { headers, encodeBody: 'manual' } as ResponseInit);
};
