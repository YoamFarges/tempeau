// npm run build: the site in dist/client/, ready for `wrangler pages deploy`.
import { spawnSync } from 'node:child_process';

const env = { ...process.env, BUILD_TIME: process.env.BUILD_TIME ?? new Date().toISOString() };
for (const cmd of ['astro build', 'node scripts/place-404.mjs', 'tsx scripts/pack-towns.ts']) {
  const { status } = spawnSync(cmd, { stdio: 'inherit', shell: true, env });
  if (status !== 0) process.exit(status ?? 1);
}
