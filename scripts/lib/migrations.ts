import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { Client } from 'pg';

export const MIGRATIONS_DIR = join(process.cwd(), 'supabase/migrations');

export interface Migration {
  version: string;
  name: string;
  sql: string;
}

/** supabase/migrations/<version>_<name>.sql, oldest first. Same layout as the Supabase CLI. */
export function readMigrations(): Migration[] {
  return readdirSync(MIGRATIONS_DIR)
    .sort()
    .flatMap((f) => {
      const [, version, name] = /^(\d{14})_(.+)\.sql$/.exec(f) ?? [];
      if (!version || !name) return [];
      return [{ version, name, sql: readFileSync(join(MIGRATIONS_DIR, f), 'utf8') }];
    });
}

/** A pg client for a Supabase (or plain Postgres) connection string. */
export function clientFor(url: string): Client {
  const parsed = new URL(url.replace(/^postgres:\/\//, 'postgresql://'));
  const local = ['localhost', '127.0.0.1'].includes(parsed.hostname);
  // The Supabase pooler presents a certificate pg can't verify; strip its query flags.
  parsed.searchParams.delete('sslmode');
  parsed.searchParams.delete('supa');
  return new Client({
    connectionString: parsed.toString(),
    ssl: local ? false : { rejectUnauthorized: false },
  });
}

// The table the Supabase CLI uses, so `supabase migration list` agrees later.
const HISTORY = `
  create schema if not exists supabase_migrations;
  create table if not exists supabase_migrations.schema_migrations (
    version text primary key,
    statements text[],
    name text
  );`;

/** Versions already applied. Creates the history table only when `create` is true. */
export async function appliedVersions(
  client: Client,
  { create = true } = {},
): Promise<Set<string>> {
  if (create) {
    await client.query(HISTORY);
  } else {
    const { rows } = await client.query<{ t: string | null }>(
      "select to_regclass('supabase_migrations.schema_migrations') as t",
    );
    if (!rows[0]?.t) return new Set();
  }
  const { rows } = await client.query<{ version: string }>(
    'select version from supabase_migrations.schema_migrations',
  );
  return new Set(rows.map((r) => r.version));
}

/** Record a migration as applied without running it. */
export async function markApplied(client: Client, m: Migration) {
  await client.query(
    'insert into supabase_migrations.schema_migrations (version, name, statements) values ($1, $2, $3) on conflict do nothing',
    [m.version, m.name, [m.sql]],
  );
}

/** Run one migration and record it, in one transaction. */
export async function apply(client: Client, m: Migration) {
  await client.query('begin');
  try {
    await client.query(m.sql);
    await markApplied(client, m);
    await client.query('commit');
  } catch (e) {
    await client.query('rollback');
    throw new Error(`${m.version}_${m.name}: ${(e as Error).message}`);
  }
}

/**
 * Like `apply`, but safe when two builds migrate the same database at once: a
 * transaction lock serializes them and the loser skips what the winner applied.
 * Returns false when the migration was already applied.
 */
export async function applyOnce(client: Client, m: Migration): Promise<boolean> {
  await client.query('begin');
  try {
    await client.query("select pg_advisory_xact_lock(hashtext('capygames-migrations'))");
    const { rowCount } = await client.query(
      'select 1 from supabase_migrations.schema_migrations where version = $1',
      [m.version],
    );
    if (rowCount) {
      await client.query('rollback');
      return false;
    }
    await client.query(m.sql);
    await markApplied(client, m);
    await client.query('commit');
    return true;
  } catch (e) {
    await client.query('rollback');
    throw new Error(`${m.version}_${m.name}: ${(e as Error).message}`);
  }
}
