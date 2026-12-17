import { neon } from '@neondatabase/serverless';

let schemaReadyPromise = null;

export function getSql() {
  const connStr = process.env.DATABASE_URL;
  if (!connStr) return null;
  return neon(connStr);
}

export async function ensureOperationalTables(sql) {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      await sql.query(`
        CREATE TABLE IF NOT EXISTS aocpa_members (
          id TEXT PRIMARY KEY,
          pass_id TEXT NOT NULL UNIQUE,
          name TEXT NOT NULL,
          mobile TEXT NOT NULL DEFAULT '',
          email TEXT NOT NULL DEFAULT '',
          category TEXT NOT NULL DEFAULT '',
          zone TEXT NOT NULL DEFAULT '',
          district TEXT NOT NULL DEFAULT '',
          supporting_banker TEXT NOT NULL DEFAULT '',
          registered_at TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      await sql.query(`
        CREATE TABLE IF NOT EXISTS admins (
          id TEXT PRIMARY KEY,
          admin_id TEXT NOT NULL UNIQUE,
          display_name TEXT NOT NULL DEFAULT '',
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'admin',
          permissions JSONB NOT NULL DEFAULT '{"local":true,"national":true,"aocpa":true,"requests":true,"export":true,"admins":false}'::jsonb,
          created_by TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          last_login_at TIMESTAMPTZ
        )
      `);
      await sql.query(`
        ALTER TABLE admins
        ADD COLUMN IF NOT EXISTS permissions JSONB NOT NULL DEFAULT '{"local":true,"national":true,"aocpa":true,"requests":true,"export":true,"admins":false}'::jsonb
      `);
      await sql.query(`
        CREATE UNIQUE INDEX IF NOT EXISTS idx_admins_lower_admin_id
        ON admins (LOWER(admin_id))
      `);
      await sql.query(`
        CREATE TABLE IF NOT EXISTS change_requests (
          id TEXT PRIMARY KEY,
          request_type TEXT NOT NULL,
          scope TEXT NOT NULL,
          target_member_id TEXT NOT NULL DEFAULT '',
          company_name TEXT NOT NULL,
          proprietor TEXT NOT NULL DEFAULT '',
          address TEXT NOT NULL DEFAULT '',
          cluster TEXT NOT NULL DEFAULT '',
          city TEXT NOT NULL DEFAULT '',
          state TEXT NOT NULL DEFAULT '',
          pin TEXT NOT NULL DEFAULT '',
          mobile TEXT NOT NULL DEFAULT '',
          email TEXT NOT NULL DEFAULT '',
          website TEXT NOT NULL DEFAULT '',
          activity TEXT NOT NULL DEFAULT '',
          association TEXT NOT NULL DEFAULT '',
          pass_id TEXT NOT NULL DEFAULT '',
          category TEXT NOT NULL DEFAULT '',
          zone TEXT NOT NULL DEFAULT '',
          district TEXT NOT NULL DEFAULT '',
          supporting_banker TEXT NOT NULL DEFAULT '',
          notes TEXT NOT NULL DEFAULT '',
          requester_name TEXT NOT NULL DEFAULT '',
          requester_contact TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'pending',
          admin_note TEXT NOT NULL DEFAULT '',
          reviewed_by TEXT NOT NULL DEFAULT '',
          reviewed_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      await sql.query(`ALTER TABLE change_requests ADD COLUMN IF NOT EXISTS pass_id TEXT NOT NULL DEFAULT ''`);
      await sql.query(`ALTER TABLE change_requests ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT ''`);
      await sql.query(`ALTER TABLE change_requests ADD COLUMN IF NOT EXISTS zone TEXT NOT NULL DEFAULT ''`);
      await sql.query(`ALTER TABLE change_requests ADD COLUMN IF NOT EXISTS district TEXT NOT NULL DEFAULT ''`);
      await sql.query(`ALTER TABLE change_requests ADD COLUMN IF NOT EXISTS supporting_banker TEXT NOT NULL DEFAULT ''`);
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}

export function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    const trimmed = req.body.trim();
    return trimmed ? JSON.parse(trimmed) : {};
  }
  return req.body;
}

export function cleanText(value, maxLen = 500) {
  return String(value ?? '')
    .trim()
    .slice(0, maxLen);
}
