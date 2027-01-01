import type { Pool } from "pg";
import type { InboxThreadState, KabooEvent, ThreadInbox } from "../inbox";

/** Options for {@link PostgresThreadInbox}: a connection string, or a pool to share. */
export interface PostgresThreadInboxOptions {
  /** A Postgres connection string; the inbox makes its own pool. */
  dsn?: string;
  /** A pool to share (the thread store's, say). */
  pool?: Pool;
}

/**
 * {@link ThreadInbox} on Postgres, beside the thread store's tables. Events are taken with `FOR UPDATE SKIP LOCKED`,
 * so several runner instances never take the same one, and an event's id is its primary key, so a producer that
 * delivers again (after a crash, say) adds it once. Producers in other services may write here too: an insert into
 * `kaboo_thread_inbox` and a `pg_notify` on the feed's channel is a delivery (see {@link PostgresThreadInbox.add}).
 */
export class PostgresThreadInbox implements ThreadInbox {
  private pool: Pool | null;
  private readonly dsn?: string;
  private ready: Promise<void> | null = null;

  constructor(options: PostgresThreadInboxOptions) {
    this.pool = options.pool ?? null;
    this.dsn = options.dsn;
    if (!this.pool && !this.dsn) throw new Error("PostgresThreadInbox requires either `dsn` or `pool`");
  }

  private async getPool(): Promise<Pool> {
    if (this.pool) return this.pool;
    const pg = (await import("pg")) as unknown as { default?: { Pool: new (c: unknown) => Pool }; Pool?: new (c: unknown) => Pool };
    const PoolCtor = pg.Pool ?? pg.default?.Pool;
    if (!PoolCtor) throw new Error("Failed to load `pg`. Install it: npm i pg");
    this.pool = new PoolCtor({ connectionString: this.dsn });
    return this.pool;
  }

  /** Creates the tables (idempotent). Called before first use; hosts that migrate ahead of time may call it. */
  async migrate(): Promise<void> {
    await this.ensureReady();
  }

  private async ensureReady(): Promise<Pool> {
    const pool = await this.getPool();
    if (!this.ready) {
      this.ready = pool
        .query(
          `CREATE TABLE IF NOT EXISTS kaboo_thread_inbox (
             id text PRIMARY KEY,
             thread_id text NOT NULL,
             event jsonb NOT NULL,
             status text NOT NULL DEFAULT 'pending',
             run_id text,
             seq bigserial,
             created_at timestamptz NOT NULL DEFAULT now(),
             settled_at timestamptz
           );
           CREATE INDEX IF NOT EXISTS kaboo_thread_inbox_open ON kaboo_thread_inbox (thread_id, seq) WHERE status IN ('pending', 'held', 'taken');
           CREATE INDEX IF NOT EXISTS kaboo_thread_inbox_run ON kaboo_thread_inbox (run_id) WHERE status = 'taken';
           CREATE TABLE IF NOT EXISTS kaboo_thread_inbox_state (
             thread_id text PRIMARY KEY,
             waiting boolean NOT NULL DEFAULT false,
             automatic_in_a_row integer NOT NULL DEFAULT 0
           );`,
        )
        .then(() => undefined);
      this.ready.catch(() => {
        this.ready = null;
      });
    }
    await this.ready;
    return pool;
  }

  async add(threadId: string, event: KabooEvent): Promise<boolean> {
    const pool = await this.ensureReady();
    const { rowCount } = await pool.query(
      `INSERT INTO kaboo_thread_inbox (id, thread_id, event) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING`,
      [event.id, threadId, JSON.stringify(event)],
    );
    return (rowCount ?? 0) > 0;
  }

  async take(threadId: string, runId: string, from: Array<"pending" | "held">): Promise<KabooEvent[]> {
    if (from.length === 0) return [];
    const pool = await this.ensureReady();
    const { rows } = await pool.query<{ event: KabooEvent }>(
      `UPDATE kaboo_thread_inbox SET status = 'taken', run_id = $2
       WHERE id IN (
         SELECT id FROM kaboo_thread_inbox WHERE thread_id = $1 AND status = ANY($3::text[])
         ORDER BY seq FOR UPDATE SKIP LOCKED
       )
       RETURNING event, seq`,
      [threadId, runId, from],
    );
    return (rows as Array<{ event: KabooEvent; seq: string }>).sort((a, b) => Number(a.seq) - Number(b.seq)).map((row) => row.event);
  }

  async settle(runId: string, to: "delivered" | "pending" | "held"): Promise<void> {
    const pool = await this.ensureReady();
    await pool.query(
      `UPDATE kaboo_thread_inbox SET status = $2, run_id = CASE WHEN $2 = 'delivered' THEN run_id END, settled_at = now()
       WHERE run_id = $1 AND status = 'taken'`,
      [runId, to],
    );
  }

  async pendingThreads(): Promise<string[]> {
    const pool = await this.ensureReady();
    const { rows } = await pool.query<{ thread_id: string }>(`SELECT DISTINCT thread_id FROM kaboo_thread_inbox WHERE status = 'pending'`);
    return rows.map((row) => row.thread_id);
  }

  async state(threadId: string): Promise<InboxThreadState> {
    const pool = await this.ensureReady();
    const { rows } = await pool.query<{ waiting: boolean; automatic_in_a_row: number }>(
      `SELECT waiting, automatic_in_a_row FROM kaboo_thread_inbox_state WHERE thread_id = $1`,
      [threadId],
    );
    return { waiting: rows[0]?.waiting ?? false, automaticInARow: rows[0]?.automatic_in_a_row ?? 0 };
  }

  async runEnded(threadId: string, end: { waiting: boolean }): Promise<void> {
    const pool = await this.ensureReady();
    await pool.query(
      `INSERT INTO kaboo_thread_inbox_state (thread_id, waiting) VALUES ($1, $2)
       ON CONFLICT (thread_id) DO UPDATE SET waiting = EXCLUDED.waiting`,
      [threadId, end.waiting],
    );
  }

  async automaticStarted(threadId: string): Promise<void> {
    const pool = await this.ensureReady();
    await pool.query(
      `INSERT INTO kaboo_thread_inbox_state (thread_id, automatic_in_a_row) VALUES ($1, 1)
       ON CONFLICT (thread_id) DO UPDATE SET automatic_in_a_row = kaboo_thread_inbox_state.automatic_in_a_row + 1`,
      [threadId],
    );
  }

  async personSpoke(threadId: string): Promise<void> {
    const pool = await this.ensureReady();
    await pool.query(
      `INSERT INTO kaboo_thread_inbox_state (thread_id, automatic_in_a_row) VALUES ($1, 0)
       ON CONFLICT (thread_id) DO UPDATE SET automatic_in_a_row = 0`,
      [threadId],
    );
  }
}
