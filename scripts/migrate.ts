/**
 * Apply pending supabase/migrations to DATABASE_URL (from .env.local).
 *
 *   npx tsx scripts/migrate.ts --dry-run    # list pending, change nothing
 *   npx tsx scripts/migrate.ts --baseline   # first run on a database created before
 *                                           # migrations: mark the baseline applied, then apply the rest
 *   npx tsx scripts/migrate.ts              # apply pending
 *
 * History goes in supabase_migrations.schema_migrations, the Supabase CLI's table.
 */
import { config } from "dotenv";
import { appliedVersions, apply, clientFor, markApplied, readMigrations } from "./lib/migrations";

config({ path: ".env.local", quiet: true });

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Missing DATABASE_URL in .env.local (Supabase → Connect → Session pooler URI).");
  process.exit(1);
}

const dryRun = process.argv.includes("--dry-run");
const baseline = process.argv.includes("--baseline");

async function main() {
  const client = clientFor(url!);
  await client.connect();
  try {
    const migrations = readMigrations();
    // A dry run only reads: it never creates the history table.
    const applied = await appliedVersions(client, { create: !dryRun });

    if (baseline) {
      if (applied.size > 0) throw new Error("--baseline is only for a database with no migration history.");
      if (!dryRun) await markApplied(client, migrations[0]);
      applied.add(migrations[0].version);
      console.log(`baseline ${migrations[0].version}_${migrations[0].name} marked applied`);
    }

    const pending = migrations.filter((m) => !applied.has(m.version));
    if (pending.length === 0) return console.log("Up to date.");
    for (const m of pending) {
      if (dryRun) {
        console.log(`pending ${m.version}_${m.name}`);
        continue;
      }
      await apply(client, m);
      console.log(`applied ${m.version}_${m.name}`);
    }
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});
