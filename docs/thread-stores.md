# Thread stores

A `ThreadStore` is where a thread's full AG-UI event log lives. kaboo-runtime
ships two implementations and lets you write your own
([Custom store](custom-store.md)).

## The ThreadStore contract

Every store implements seven methods:

| Method | Purpose |
| --- | --- |
| `appendEvents(threadId, agentId, events, ownerId?)` | Append a completed run's events, in order. `ownerId` records the owning subject; nullish preserves an existing owner. |
| `readEvents(threadId)` | Read the full event log, verbatim and in order. |
| `readState(threadId)` | Latest state from the last `STATE_SNAPSHOT`, or `null`. |
| `saveMessages(threadId, messages)` | Persist the derived message snapshot. |
| `readMessages(threadId)` | Read the derived message snapshot. |
| `listThreads(filter?)` | Threads, most recently updated first; `{ ownerId }` scopes to one subject. |
| `clear(threadId?)` | Delete one thread, or all when omitted. |

Events are stored **verbatim** — there is no compaction — so `ACTIVITY_SNAPSHOT`
and `CUSTOM` events survive the round-trip and the full UI can be replayed.

`readState` is load-bearing rather than informational. It is replayed into the
next run ([Replay & state](replay-and-state.md)), and a pending human-in-the-loop
approval travels on it. A store that drops state snapshots does not just lose
context — it strands approvals across a restart.

## InMemoryThreadStore

Keeps everything in a `Map` for the life of the process. Ideal for local
development, tests, and the demo. Data is lost on restart.

```ts
import { createKabooRunner, InMemoryThreadStore } from "@pgege/kaboo-runtime";

const runner = createKabooRunner(new InMemoryThreadStore());
```

## PostgresThreadStore

Durable persistence in Postgres, using its own tables (independent of your
application schema). `pg` is an optional peer dependency — install it to use this
store.

```ts
import { createKabooRunner, PostgresThreadStore } from "@pgege/kaboo-runtime";

const runner = createKabooRunner(
  new PostgresThreadStore({ dsn: process.env.DATABASE_URL }),
);
```

### Postgres schema

The store creates these tables (and index) on first use — no migration step:

```sql
CREATE TABLE IF NOT EXISTS kaboo_threads (
  id text PRIMARY KEY,
  agent_id text NOT NULL,
  created_at bigint NOT NULL,
  updated_at bigint NOT NULL
);
ALTER TABLE kaboo_threads ADD COLUMN IF NOT EXISTS owner_id text;
CREATE TABLE IF NOT EXISTS kaboo_thread_events (
  seq bigserial PRIMARY KEY,
  thread_id text NOT NULL,
  event jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS kaboo_thread_events_thread_idx
  ON kaboo_thread_events (thread_id, seq);
CREATE TABLE IF NOT EXISTS kaboo_thread_messages (
  thread_id text PRIMARY KEY,
  messages jsonb NOT NULL,
  updated_at bigint NOT NULL
);
```

The `owner_id` column is added with `ADD COLUMN IF NOT EXISTS`, so upgrading an
existing deployment needs no migration step — threads persisted before the
upgrade simply have a `NULL` owner until their next run records one. See
[Access control](access-control.md) for how owners are recorded and used.

### `dsn` vs `pool`

Pass a `dsn` connection string and the store creates and owns its own `pg.Pool`.
To share an existing pool (e.g. your app already has one), pass `pool` instead:

```ts
import { Pool } from "pg";
import { PostgresThreadStore } from "@pgege/kaboo-runtime";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const store = new PostgresThreadStore({ pool });
```

Passing neither `dsn` nor `pool` throws.

## Choosing a store

- **Dev / tests / demo:** `InMemoryThreadStore`.
- **Production / durable:** `PostgresThreadStore`.
- **Anything else:** a [custom store](custom-store.md).

## Several instances

One runner keeps a thread's live run in its own memory, so on its own it only
works as a single process: a client whose `connect` reaches another instance
sees the stored log and nothing after it, and that instance would take the run
for one that crashed. Give every instance a `feed` to run several behind a
load balancer:

```ts
import { createKabooRunner, PostgresThreadFeed, PostgresThreadStore } from "@pgege/kaboo-runtime";

const dsn = process.env.DATABASE_URL;
const runner = createKabooRunner(new PostgresThreadStore({ dsn }), {
  feed: new PostgresThreadFeed({ dsn }),
});

// At shutdown, after the runs in flight have ended:
await runner.drain();
await runner.close();
```

With a feed:

- **A run belongs to one instance.** It claims the thread in `kaboo_thread_runs`
  and renews the claim every `heartbeatMs` (5 seconds). A second run of the
  thread, on any instance, ends at once with "already running". A claim that
  stops being renewed (its instance died) lapses after `staleAfterMs`
  (20 seconds) and the thread can run again.
- **Any instance can stream it.** `connect` on another instance replays the log
  and then reads each batch as the running instance announces it with
  `NOTIFY`, until the run's terminal event. If the run ends without one (its
  instance died), the stream is closed the way a dangling run is sealed.
- **Any instance can report and stop it.** `isRunning` checks the claim, and
  `stop` asks the instance holding it to stop it.
- **Caches stay current.** When a run ends, the other instances read that
  thread's messages and state again.
- **Compaction waits.** A finished run is compacted `compactDelayMs`
  (15 seconds) after it ends, so instances following it read its last events
  first.

`PostgresThreadFeed` creates its table on its first connection. A host whose
migrations must own the schema creates it first, with the same statement:

```sql
CREATE TABLE IF NOT EXISTS kaboo_thread_runs (
  thread_id text PRIMARY KEY,
  run_id text NOT NULL,
  instance_id text NOT NULL,
  heartbeat_at timestamptz NOT NULL DEFAULT now()
);
```

The feed listens on a connection of its own for as long as it runs. Connect it
directly or through a session-mode pooler: a transaction-mode pooler does not
deliver notifications. To share runs through something other than Postgres,
implement `ThreadFeed`.
