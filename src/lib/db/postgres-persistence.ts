import { Pool } from "pg";

const STORE_ROW_KEY = "primary_store_v1";

const globalForPg = globalThis as unknown as {
  __yamPgPool?: Pool | null;
  __yamPgSchemaReady?: Promise<void> | null;
  __yamPgWriteChain?: Promise<void>;
};

export function isPostgresPersistenceConfigured(): boolean {
  if (process.env.STORAGE_BACKEND === "file") return false;
  const url = (process.env.DATABASE_URL || "").trim();
  if (!url) return false;
  if (!/^postgres(?:ql)?:\/\//i.test(url)) return false;
  if (url.includes("REPLACE_WITH")) return false;
  return true;
}

function getPool(): Pool | null {
  if (!isPostgresPersistenceConfigured()) return null;
  if (!globalForPg.__yamPgPool) {
    const connectionString = (process.env.DATABASE_URL || "").trim();
    const requiresSsl =
      /sslmode=(require|verify-ca|verify-full)/i.test(connectionString) ||
      process.env.PGSSLMODE === "require";

    globalForPg.__yamPgPool = new Pool({
      connectionString,
      max: Number(process.env.PG_POOL_MAX || 10),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      ...(requiresSsl ? { ssl: { rejectUnauthorized: process.env.PG_SSL_REJECT_UNAUTHORIZED !== "false" } } : {}),
    });

    globalForPg.__yamPgPool.on("error", (err) => {
      console.error("[Postgres] Idle client error:", err?.message || err);
    });
  }
  return globalForPg.__yamPgPool;
}

async function ensureSchemaReady(pool: Pool): Promise<void> {
  if (!globalForPg.__yamPgSchemaReady) {
    globalForPg.__yamPgSchemaReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS yam_store_state (
          key TEXT PRIMARY KEY,
          payload JSONB NOT NULL,
          version INTEGER NOT NULL DEFAULT 1,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS yam_admin_revocations (
          id TEXT PRIMARY KEY,
          kind TEXT NOT NULL,
          subject TEXT NOT NULL,
          timestamp_ms BIGINT NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE (kind, subject)
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS yam_totp_used_steps (
          user_id TEXT NOT NULL,
          step BIGINT NOT NULL,
          expires_at TIMESTAMPTZ NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (user_id, step)
        );
      `);
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_yam_totp_used_steps_expires
        ON yam_totp_used_steps (expires_at);
      `);
    })().catch((err) => {
      globalForPg.__yamPgSchemaReady = null;
      throw err;
    });
  }
  return globalForPg.__yamPgSchemaReady;
}

export async function pingPostgres(): Promise<{ configured: boolean; ok: boolean; latencyMs: number }> {
  const pool = getPool();
  if (!pool) return { configured: false, ok: false, latencyMs: 0 };
  const start = Date.now();
  try {
    await pool.query("SELECT 1");
    return { configured: true, ok: true, latencyMs: Date.now() - start };
  } catch {
    return { configured: true, ok: false, latencyMs: Date.now() - start };
  }
}

export async function loadStoreSnapshotFromPostgres<T>(): Promise<{ payload: T; version: number } | null> {
  const pool = getPool();
  if (!pool) return null;
  try {
    await ensureSchemaReady(pool);
    const res = await pool.query<{ payload: T; version: number }>(
      "SELECT payload, version FROM yam_store_state WHERE key = $1",
      [STORE_ROW_KEY]
    );
    if (res.rows.length === 0) return null;
    return { payload: res.rows[0].payload, version: Number(res.rows[0].version || 1) };
  } catch (err: any) {
    console.error("[Postgres] Failed to load store snapshot:", err?.message || err);
    return null;
  }
}

/**
 * Seeds PostgreSQL ONLY when no snapshot row exists yet (`ON CONFLICT DO NOTHING`).
 * Prevents fresh Docker containers from ever overwriting live production data with default seed records.
 */
export async function seedStoreSnapshotToPostgresIfEmpty<T>(payload: T): Promise<boolean> {
  const pool = getPool();
  if (!pool) return false;
  try {
    await ensureSchemaReady(pool);
    const res = await pool.query(
      `INSERT INTO yam_store_state (key, payload, version, updated_at)
       VALUES ($1, $2::jsonb, 1, NOW())
       ON CONFLICT (key) DO NOTHING
       RETURNING version`,
      [STORE_ROW_KEY, JSON.stringify(payload)]
    );
    return Boolean(res.rowCount && res.rowCount > 0);
  } catch (err: any) {
    console.error("[Postgres] Safe seed failed:", err?.message || err);
    return false;
  }
}

/**
 * Persists the application store snapshot inside a row-locked ACID PostgreSQL transaction.
 * Writes are serialized through an in-process queue so concurrent mutations never reorder.
 */
export function enqueueStoreSnapshotToPostgres<T>(payload: T): Promise<void> {
  const pool = getPool();
  if (!pool) return Promise.resolve();

  const serializedJson = JSON.stringify(payload);
  const prev = globalForPg.__yamPgWriteChain || Promise.resolve();
  const next = prev
    .catch(() => {})
    .then(async () => {
      const client = await pool.connect();
      try {
        await ensureSchemaReady(pool);
        await client.query("BEGIN");
        await client.query("SELECT version FROM yam_store_state WHERE key = $1 FOR UPDATE", [STORE_ROW_KEY]);
        await client.query(
          `INSERT INTO yam_store_state (key, payload, version, updated_at)
           VALUES ($1, $2::jsonb, 1, NOW())
           ON CONFLICT (key) DO UPDATE
           SET payload = EXCLUDED.payload,
               version = yam_store_state.version + 1,
               updated_at = NOW()`,
          [STORE_ROW_KEY, serializedJson]
        );
        await client.query("COMMIT");
      } catch (err: any) {
        await client.query("ROLLBACK").catch(() => {});
        console.error("[Postgres] ACID snapshot write failed:", err?.message || err);
      } finally {
        client.release();
      }
    });

  globalForPg.__yamPgWriteChain = next;
  return next;
}

/**
 * Cross-process PostgreSQL advisory lock for payment verification, webhooks, and refunds.
 * When PostgreSQL is not configured, executes operation directly (local mutex still applies).
 */
export async function withPostgresAdvisoryLock<T>(lockKey: string, operation: () => Promise<T>): Promise<T> {
  const pool = getPool();
  if (!pool || !lockKey) {
    return operation();
  }

  let client;
  try {
    client = await pool.connect();
  } catch {
    return operation();
  }

  let acquired = false;
  try {
    const lockRes = await client.query<{ locked: boolean }>(
      "SELECT pg_try_advisory_lock(hashtext($1)) AS locked",
      [`yam_lock:${lockKey}`]
    );
    acquired = Boolean(lockRes.rows[0]?.locked);
    if (!acquired) {
      throw new Error(`Concurrent transaction processing in progress for ${lockKey}. Please retry.`);
    }
    return await operation();
  } finally {
    if (acquired) {
      await client
        .query("SELECT pg_advisory_unlock(hashtext($1))", [`yam_lock:${lockKey}`])
        .catch(() => {});
    }
    client.release();
  }
}

export async function mirrorRevocationsToPostgres(state: {
  sessions: Record<string, number>;
  usersRevokedBefore: Record<string, number>;
}): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  const client = await pool.connect().catch(() => null);
  if (!client) return;
  try {
    await ensureSchemaReady(pool);
    await client.query("BEGIN");
    const now = Date.now();
    await client.query("DELETE FROM yam_admin_revocations WHERE kind = 'SESSION' AND timestamp_ms <= $1", [now]);

    for (const [sid, exp] of Object.entries(state.sessions)) {
      if (exp > now) {
        await client.query(
          `INSERT INTO yam_admin_revocations (id, kind, subject, timestamp_ms, updated_at)
           VALUES ($1, 'SESSION', $2, $3, NOW())
           ON CONFLICT (kind, subject) DO UPDATE SET timestamp_ms = GREATEST(yam_admin_revocations.timestamp_ms, EXCLUDED.timestamp_ms), updated_at = NOW()`,
          [`sid:${sid}`, sid, exp]
        );
      }
    }

    for (const [uid, ts] of Object.entries(state.usersRevokedBefore)) {
      if (ts > 0) {
        await client.query(
          `INSERT INTO yam_admin_revocations (id, kind, subject, timestamp_ms, updated_at)
           VALUES ($1, 'USER_BEFORE', $2, $3, NOW())
           ON CONFLICT (kind, subject) DO UPDATE SET timestamp_ms = GREATEST(yam_admin_revocations.timestamp_ms, EXCLUDED.timestamp_ms), updated_at = NOW()`,
          [`uid:${uid}`, uid, ts]
        );
      }
    }

    await client.query("COMMIT");
  } catch {
    await client.query("ROLLBACK").catch(() => {});
  } finally {
    client.release();
  }
}

export async function loadRevocationsFromPostgres(): Promise<{
  sessions: Record<string, number>;
  usersRevokedBefore: Record<string, number>;
} | null> {
  const pool = getPool();
  if (!pool) return null;
  try {
    await ensureSchemaReady(pool);
    const res = await pool.query<{ kind: string; subject: string; timestamp_ms: string }>(
      "SELECT kind, subject, timestamp_ms FROM yam_admin_revocations"
    );
    const now = Date.now();
    const sessions: Record<string, number> = {};
    const usersRevokedBefore: Record<string, number> = {};
    for (const row of res.rows) {
      const ts = Number(row.timestamp_ms);
      if (row.kind === "SESSION" && ts > now) {
        sessions[row.subject] = ts;
      } else if (row.kind === "USER_BEFORE" && ts > 0) {
        usersRevokedBefore[row.subject] = ts;
      }
    }
    return { sessions, usersRevokedBefore };
  } catch {
    return null;
  }
}

/**
 * Atomic PostgreSQL TOTP step claim (ON CONFLICT DO NOTHING) providing restart-proof,
 * multi-container TOTP replay protection even when Redis is not configured.
 */
export async function claimTotpStepInPostgres(
  userId: string,
  step: number
): Promise<"claimed" | "replayed" | "unavailable"> {
  const pool = getPool();
  if (!pool) return "unavailable";
  try {
    await ensureSchemaReady(pool);
    await pool.query("DELETE FROM yam_totp_used_steps WHERE expires_at < NOW()").catch(() => {});
    const res = await pool.query(
      `INSERT INTO yam_totp_used_steps (user_id, step, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '120 seconds')
       ON CONFLICT (user_id, step) DO NOTHING
       RETURNING step`,
      [userId, step]
    );
    return res.rowCount && res.rowCount > 0 ? "claimed" : "replayed";
  } catch {
    return "unavailable";
  }
}
