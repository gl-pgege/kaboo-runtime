import type { Client, Notification, Pool, PoolClient } from "pg";
import type { BaseEvent } from "@ag-ui/client";
import type { LiveRun, RunSignal, StoredEvent, ThreadFeed, ThreadFeedHandlers } from "../feed";

/**
 * Options for {@link PostgresThreadFeed}. Give the same database as the
 * `PostgresThreadStore`: the feed reads that store's event table.
 */
export interface PostgresThreadFeedOptions {
  /** Pool for the feed's queries and announcements. */
  pool?: Pool;
  /**
   * Connection string. The feed listens on a connection of its own, opened
   * from this when given; otherwise it holds one of the pool's connections.
   * Required when no `pool` is given.
   */
  dsn?: string;
  /** The `LISTEN`/`NOTIFY` channel. Defaults to `kaboo_runtime`. */
  channel?: string;
  /**
   * How long a claim lives without a heartbeat before it lapses, in
   * milliseconds. Defaults to 20 seconds; keep it several heartbeats long.
   */
  staleAfterMs?: number;
}

type Listener = Client | PoolClient;

const MAX_BACKOFF_MS = 30_000;

/**
 * {@link ThreadFeed} over Postgres: claims live in `kaboo_thread_runs`, and
 * instances tell each other about appends and runs with `NOTIFY`. A
 * notification only says that something changed; the events themselves are
 * read from `kaboo_thread_events`, so a missed notification loses nothing that
 * a re-read does not recover.
 *
 * Listening holds one connection open for the life of the feed. Connect it
 * directly or through a session-mode pooler: a transaction-mode pooler does
 * not deliver notifications.
 *
 * @example
 * ```ts
 * import { createKabooRunner, PostgresThreadFeed, PostgresThreadStore } from "@pgege/kaboo-runtime";
 *
 * const dsn = process.env.DATABASE_URL;
 * const runner = createKabooRunner(new PostgresThreadStore({ dsn }), {
 *   feed: new PostgresThreadFeed({ dsn }),
 * });
 * ```
 */
export class PostgresThreadFeed implements ThreadFeed {
  private pool: Pool | null;
  private readonly ownsPool: boolean;
  private readonly dsn?: string;
  private readonly channel: string;
  private readonly staleAfterSeconds: number;
  private ready: Promise<void> | null = null;
  private listener: Listener | null = null;
  private handlers: ThreadFeedHandlers | null = null;
  private closed = false;
  private backoff = 1_000;
  private retry: ReturnType<typeof setTimeout> | null = null;

  constructor(options: PostgresThreadFeedOptions) {
    this.pool = options.pool ?? null;
    this.ownsPool = !options.pool;
    this.dsn = options.dsn;
    this.channel = options.channel ?? "kaboo_runtime";
    this.staleAfterSeconds = (options.staleAfterMs ?? 20_000) / 1000;
    if (!this.pool && !this.dsn) {
      throw new Error("PostgresThreadFeed requires either `dsn` or `pool`");
    }
    if (!/^[a-z_][a-z0-9_]*$/.test(this.channel)) {
      throw new Error("PostgresThreadFeed `channel` must be a lowercase SQL identifier");
    }
  }

  private async pg(): Promise<{ Pool: new (c: unknown) => Pool; Client: new (c: unknown) => Client }> {
    const pg = (await import("pg")) as unknown as {
      default?: { Pool: new (c: unknown) => Pool; Client: new (c: unknown) => Client };
      Pool?: new (c: unknown) => Pool;
      Client?: new (c: unknown) => Client;
    };
    const Pool = pg.Pool ?? pg.default?.Pool;
    const Client = pg.Client ?? pg.default?.Client;
    if (!Pool || !Client) throw new Error("Failed to load `pg`. Install it: npm i pg");
    return { Pool, Client };
  }

  private async getPool(): Promise<Pool> {
    if (this.pool) return this.pool;
    const { Pool } = await this.pg();
    this.pool = new Pool({ connectionString: this.dsn });
    return this.pool;
  }

  private async ensureReady(): Promise<Pool> {
    const pool = await this.getPool();
    if (!this.ready) {
      this.ready = pool
        .query(
          `CREATE TABLE IF NOT EXISTS kaboo_thread_runs (
             thread_id text PRIMARY KEY,
             run_id text NOT NULL,
             instance_id text NOT NULL,
             heartbeat_at timestamptz NOT NULL DEFAULT now()
           )`,
        )
        .then(() => undefined);
      this.ready.catch(() => {
        this.ready = null;
      });
    }
    await this.ready;
    return pool;
  }

  async listen(handlers: ThreadFeedHandlers): Promise<void> {
    this.handlers = handlers;
    await this.ensureReady();
    await this.connectListener(false);
  }

  private async connectListener(resync: boolean): Promise<void> {
    if (this.closed) return;
    let listener: Listener;
    if (this.dsn) {
      const { Client } = await this.pg();
      const client = new Client({ connectionString: this.dsn });
      await client.connect();
      listener = client;
    } else {
      listener = await (await this.getPool()).connect();
    }
    listener.on("notification", (message: Notification) => this.dispatch(message));
    listener.on("error", () => this.reconnect(listener));
    listener.on("end", () => this.reconnect(listener));
    await listener.query(`LISTEN ${this.channel}`);
    this.listener = listener;
    this.backoff = 1_000;
    if (resync) this.handlers?.onResync();
  }

  private reconnect(dead: Listener): void {
    if (this.closed || this.listener !== dead) return;
    this.listener = null;
    release(dead);
    const attempt = () => {
      this.retry = null;
      this.connectListener(true).catch(() => {
        this.backoff = Math.min(this.backoff * 2, MAX_BACKOFF_MS);
        this.retry = setTimeout(attempt, this.backoff);
        this.retry.unref?.();
      });
    };
    this.retry = setTimeout(attempt, this.backoff);
    this.retry.unref?.();
  }

  private dispatch(message: Notification): void {
    if (message.channel !== this.channel || !message.payload || !this.handlers) return;
    let payload: { k?: string; t?: string; r?: string; i?: string; a?: string };
    try {
      payload = JSON.parse(message.payload);
    } catch {
      return;
    }
    const { k, t, r, i, a } = payload;
    if (typeof t !== "string") return;
    if (k === "append") {
      this.handlers.onAppend(t);
    } else if (k === "inbox") {
      this.handlers.onInbox?.(t);
    } else if ((k === "start" || k === "end" || k === "stop") && typeof r === "string" && typeof i === "string") {
      this.handlers.onRun({ kind: k, threadId: t, runId: r, instanceId: i, ...(a ? { agentId: a } : {}) });
    }
  }

  private async notify(payload: Record<string, string | undefined>): Promise<void> {
    const pool = await this.ensureReady();
    await pool.query("SELECT pg_notify($1, $2)", [this.channel, JSON.stringify(payload)]);
  }

  async publishAppend(threadId: string, instanceId: string): Promise<void> {
    await this.notify({ k: "append", t: threadId, i: instanceId });
  }

  async publishInbox(threadId: string, instanceId: string): Promise<void> {
    await this.notify({ k: "inbox", t: threadId, i: instanceId });
  }

  async publishRun(signal: RunSignal): Promise<void> {
    await this.notify({ k: signal.kind, t: signal.threadId, r: signal.runId, i: signal.instanceId, a: signal.agentId });
  }

  async claimRun(threadId: string, runId: string, instanceId: string): Promise<boolean> {
    const pool = await this.ensureReady();
    const { rowCount } = await pool.query(
      `INSERT INTO kaboo_thread_runs (thread_id, run_id, instance_id, heartbeat_at)
       VALUES ($1, $2, $3, now())
       ON CONFLICT (thread_id) DO UPDATE SET
         run_id = EXCLUDED.run_id, instance_id = EXCLUDED.instance_id, heartbeat_at = now()
       WHERE kaboo_thread_runs.heartbeat_at < now() - make_interval(secs => $4)`,
      [threadId, runId, instanceId, this.staleAfterSeconds],
    );
    return (rowCount ?? 0) > 0;
  }

  async releaseRun(threadId: string, runId: string, instanceId: string): Promise<void> {
    const pool = await this.ensureReady();
    await pool.query(`DELETE FROM kaboo_thread_runs WHERE thread_id = $1 AND run_id = $2 AND instance_id = $3`, [
      threadId,
      runId,
      instanceId,
    ]);
  }

  async heartbeat(instanceId: string, threadIds: string[]): Promise<void> {
    if (threadIds.length === 0) return;
    const pool = await this.ensureReady();
    await pool.query(
      `UPDATE kaboo_thread_runs SET heartbeat_at = now() WHERE instance_id = $1 AND thread_id = ANY($2::text[])`,
      [instanceId, threadIds],
    );
  }

  async liveRun(threadId: string): Promise<LiveRun | null> {
    const pool = await this.ensureReady();
    const { rows } = await pool.query<{ run_id: string; instance_id: string }>(
      `SELECT run_id, instance_id FROM kaboo_thread_runs
       WHERE thread_id = $1 AND heartbeat_at >= now() - make_interval(secs => $2)`,
      [threadId, this.staleAfterSeconds],
    );
    return rows[0] ? { runId: rows[0].run_id, instanceId: rows[0].instance_id } : null;
  }

  async readEventsAfter(threadId: string, afterSeq: number): Promise<StoredEvent[]> {
    const pool = await this.ensureReady();
    const { rows } = await pool.query<{ seq: string; event: BaseEvent }>(
      `SELECT seq, event FROM kaboo_thread_events WHERE thread_id = $1 AND seq > $2 ORDER BY seq ASC`,
      [threadId, afterSeq],
    );
    return rows.map((row) => ({ seq: Number(row.seq), event: row.event }));
  }

  async close(): Promise<void> {
    this.closed = true;
    if (this.retry) clearTimeout(this.retry);
    const listener = this.listener;
    this.listener = null;
    if (listener) {
      await listener.query(`UNLISTEN ${this.channel}`).catch(() => {});
      release(listener);
    }
    if (this.ownsPool && this.pool) await this.pool.end().catch(() => {});
  }
}

function release(listener: Listener): void {
  listener.removeAllListeners("notification");
  if ("release" in listener && typeof listener.release === "function") {
    try {
      listener.release(true);
    } catch {
      // Already released.
    }
  } else {
    void (listener as Client).end().catch(() => {});
  }
}
