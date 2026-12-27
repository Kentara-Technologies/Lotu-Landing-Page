import {readFile, readdir} from 'node:fs/promises'

// Supply the PGlite module path from a disposable tool installation.
export async function createDatabase(modulePath = process.env.LOTU_TEST_PGLITE, beforeMigration) {
  const {PGlite} = await import(modulePath)
  const db = await PGlite.create()
  await db.exec(
    'create role anon; create role authenticated; create role service_role bypassrls;'
    + 'create schema auth; create table auth.sessions (id uuid primary key, user_id uuid, not_after timestamptz);'
  )
  const migrations = new URL('../supabase/migrations/', import.meta.url)
  for (const name of (await readdir(migrations)).filter(file => file.endsWith('.sql')).sort()) {
    if (beforeMigration) await beforeMigration(name, db)
    await db.exec(await readFile(new URL(name, migrations), 'utf8'))
  }
  return db
}
