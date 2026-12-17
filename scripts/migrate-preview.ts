/**
 * Runs before every Vercel build (see "build" in package.json). On preview
 * builds it applies pending migrations to the preview database, whose
 * connection string only Vercel can read. Everywhere else it does nothing:
 * production migrations stay a deliberate `pnpm migrate`.
 */
import { PRODUCTION_PROJECT_REF } from '../src/lib/supabase/project';
import { appliedVersions, applyOnce, clientFor, readMigrations } from './lib/migrations';

async function main() {
  if (process.env.VERCEL_ENV !== 'preview') return;

  // An empty variable counts as unset.
  const url = [process.env.STORAGE_POSTGRES_URL_NON_POOLING, process.env.STORAGE_POSTGRES_URL].find(
    Boolean,
  );
  if (!url) {
    console.log('[migrate-preview] no preview database connected; skipping');
    return;
  }
  const host = new URL(url.replace(/^postgres:\/\//, 'postgresql://')).hostname;
  if (url.includes(PRODUCTION_PROJECT_REF)) {
    throw new Error(
      '[migrate-preview] the preview database is the production project; refusing to migrate',
    );
  }

  const client = clientFor(url);
  await client.connect();
  try {
    const applied = await appliedVersions(client);
    const pending = readMigrations().filter((m) => !applied.has(m.version));
    console.log(`[migrate-preview] ${host}: ${pending.length} pending`);
    for (const m of pending) {
      if (await applyOnce(client, m))
        console.log(`[migrate-preview] applied ${m.version}_${m.name}`);
    }
  } finally {
    await client.end();
  }
}

main().catch((e: unknown) => {
  console.error((e as Error).message);
  process.exit(1);
});
