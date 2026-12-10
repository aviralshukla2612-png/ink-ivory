#!/usr/bin/env node
/**
 * One-command ACID migration from local JSON store (data/ink-ivory-store.json + data/admin-revocations.json)
 * into PostgreSQL (yam_store_state + yam_admin_revocations).
 *
 * Usage:
 *   DATABASE_URL="postgresql://..." node scripts/migrate-json-to-postgres.mjs
 */
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const { Pool } = pg;

const databaseUrl = (process.env.DATABASE_URL || "").trim();
if (!databaseUrl || databaseUrl.includes("REPLACE_WITH")) {
  console.error("ERROR: Set a valid DATABASE_URL environment variable before migrating.");
  process.exit(1);
}

const dataDir = path.join(process.cwd(), "data");
const storePath = path.join(dataDir, "ink-ivory-store.json");
const revocationsPath = path.join(dataDir, "admin-revocations.json");

if (!fs.existsSync(storePath)) {
  console.error(`ERROR: Store file not found at ${storePath}`);
  process.exit(1);
}

const storeJson = JSON.parse(fs.readFileSync(storePath, "utf8"));
const revocationsJson = fs.existsSync(revocationsPath)
  ? JSON.parse(fs.readFileSync(revocationsPath, "utf8"))
  : { sessions: {}, usersRevokedBefore: {} };

const requiresSsl = /sslmode=(require|verify-ca|verify-full)/i.test(databaseUrl) || process.env.PGSSLMODE === "require";
const pool = new Pool({
  connectionString: databaseUrl,
  ...(requiresSsl ? { ssl: { rejectUnauthorized: process.env.PG_SSL_REJECT_UNAUTHORIZED !== "false" } } : {}),
});

const client = await pool.connect();
try {
  await client.query("BEGIN");

  await client.query(`
    CREATE TABLE IF NOT EXISTS yam_store_state (
      key TEXT PRIMARY KEY,
      payload JSONB NOT NULL,
      version INTEGER NOT NULL DEFAULT 1,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await client.query(`
    CREATE TABLE IF NOT EXISTS yam_admin_revocations (
      id TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      subject TEXT NOT NULL,
      timestamp_ms BIGINT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (kind, subject)
    );
  `);
  await client.query(`
    CREATE TABLE IF NOT EXISTS yam_totp_used_steps (
      user_id TEXT NOT NULL,
      step BIGINT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (user_id, step)
    );
  `);

  const upsertRes = await client.query(
    `INSERT INTO yam_store_state (key, payload, version, updated_at)
     VALUES ('primary_store_v1', $1::jsonb, 1, NOW())
     ON CONFLICT (key) DO UPDATE
     SET payload = EXCLUDED.payload,
         version = yam_store_state.version + 1,
         updated_at = NOW()
     RETURNING version`,
    [JSON.stringify(storeJson)]
  );

  let migratedRevocations = 0;
  const now = Date.now();
  for (const [sid, exp] of Object.entries(revocationsJson.sessions || {})) {
    if (typeof exp === "number" && exp > now) {
      await client.query(
        `INSERT INTO yam_admin_revocations (id, kind, subject, timestamp_ms, updated_at)
         VALUES ($1, 'SESSION', $2, $3, NOW())
         ON CONFLICT (kind, subject) DO UPDATE SET timestamp_ms = GREATEST(yam_admin_revocations.timestamp_ms, EXCLUDED.timestamp_ms), updated_at = NOW()`,
        [`sid:${sid}`, sid, exp]
      );
      migratedRevocations++;
    }
  }
  for (const [uid, ts] of Object.entries(revocationsJson.usersRevokedBefore || {})) {
    if (typeof ts === "number" && ts > 0) {
      await client.query(
        `INSERT INTO yam_admin_revocations (id, kind, subject, timestamp_ms, updated_at)
         VALUES ($1, 'USER_BEFORE', $2, $3, NOW())
         ON CONFLICT (kind, subject) DO UPDATE SET timestamp_ms = GREATEST(yam_admin_revocations.timestamp_ms, EXCLUDED.timestamp_ms), updated_at = NOW()`,
        [`uid:${uid}`, uid, ts]
      );
      migratedRevocations++;
    }
  }

  await client.query("COMMIT");

  console.log("Migration completed cleanly inside ACID transaction:");
  console.log(`  - Store snapshot version: ${upsertRes.rows[0]?.version}`);
  console.log(`  - Templates: ${(storeJson.templates || []).length}`);
  console.log(`  - Users/Staff: ${(storeJson.users || []).length}`);
  console.log(`  - Drafts: ${(storeJson.drafts || []).length}`);
  console.log(`  - Orders: ${(storeJson.orders || []).length}`);
  console.log(`  - Payments: ${(storeJson.payments || []).length}`);
  console.log(`  - Publications: ${(storeJson.publications || []).length}`);
  console.log(`  - Active revocations migrated: ${migratedRevocations}`);
} catch (err) {
  await client.query("ROLLBACK").catch(() => {});
  console.error("Migration failed and rolled back cleanly:", err);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
