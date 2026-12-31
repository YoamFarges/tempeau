// Addresses of all the pages of a language, for scripts/pack-pages.ts. Never published: only the server build answers it.
import type { APIRoute } from 'astro';
import { allPages } from '../../lib/routes';

export const prerender = false;
export const GET: APIRoute = async ({ params }) => Response.json((await allPages()).filter((p) => p.lang === params.lang).map((p) => p.url));
