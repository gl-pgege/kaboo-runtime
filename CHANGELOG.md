# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.12.3]

### Changed

- **Events never start a conversation.** Events delivered to a thread that has no conversation yet (no messages)
  are held for the person's first message instead of starting a run with no history, tools or context: a producer
  delivering for a chat the runner never served (a test harness, another product's client) no longer sets the agent
  off on an empty thread.

## [0.12.2]

### Fixed

- `runAllWaiting()` starts listening to the feed. Listening started lazily, on an instance's first run, connect or
  delivery, so a freshly started instance didn't hear deliveries made by other services (a worker writing the inbox)
  until a person used a chat on it; those events waited in the inbox. Call `runAllWaiting()` once the runner is up.

## [0.12.1]

### Added

- **`@pgege/kaboo-runtime/inbox`**, an entry for services that only deliver events (a worker whose background task
  finished): `PostgresThreadInbox`, `InMemoryThreadInbox`, `PostgresThreadFeed` and their types, without the runner,
  so they don't need CopilotKit or AG-UI installed. The main entry was the only one, and loading it pulls in the
  runner's peers.

## [0.12.0]

### Added

- **Runs started by events.** With the new `inbox` option (`PostgresThreadInbox`, or `InMemoryThreadInbox` for one
  process) and `automatic: { agent, maxInARow?, message? }`, `runner.deliver(threadId, event)` delivers a
  `KabooEvent` (a background task finishing, say). Once the thread is free, a run starts that opens with a user-role
  message listing every event waiting (`eventsMessage`: "from the system, not from the person"; id `event:…`,
  `message_meta.role: "event"` with the events). The rules:
  - nothing starts while a run is live on any instance, or while the last run waits on the person (an interrupt, or
    an unanswered browser tool call such as a question): events wait until they answer;
  - events that arrive during a run start one run together after it;
  - at most `maxInARow` runs started by events (default 3) per message or answer from the person, then events wait;
  - a person's message takes every waiting event with it, as a context entry, and stores `kaboo.events_delivered`
    (`EVENTS_DELIVERED_EVENT`) for the chat to show, so nothing is handled twice;
  - an event-started run that fails before the agent answers (the host's `enrich` throws, say) holds its events for
    the person's next message instead of trying again;
  - each event is delivered once: taken atomically (`FOR UPDATE SKIP LOCKED`), keyed by its id, and put back if its
    run never started.
  Nothing polls: `deliver` notifies through the feed (`publishInbox`), a run's end starts the next, and the feed's
  resync (and `runAllWaiting()`, called at start-up) catches events whose notice was missed.
- **`onRunStarted`**, called once a run has claimed its thread (`automatic` says which kind), so a host can bring
  an idle open chat along to stream it.
- **`enrich` knows runs started by events** (`context.automatic`, `context.events`) and may add `context` entries
  for the agent (`KabooEnrichment.context`).

### Changed

- `RUN_STARTED.input` keeps the browser's `tools` (it kept `context` already), so a run started by events offers the
  agent the same tools as the person's last run.

## [0.11.1]

### Changed

- Published by GitHub Actions with npm provenance (Trusted Publishing) instead of from a laptop: each release links to the commit and the run that built it. No code changes.

## [0.11.0]

### Changed

- **`onRunEnd` is awaited before the client's stream closes.** What the hook
  records is in place by the time the client sees the run end, so a client
  that looks again then finds it, with no wait or retry. A failing hook is
  still reported to `onStoreError` and the stream still closes. Keep the hook
  short: the client waits on it.

## [0.10.0]

### Added

- **Several instances can share runs.** Pass a `feed` (`PostgresThreadFeed`, or
  your own `ThreadFeed`) and any instance behind a load balancer can stream,
  report and stop a run another instance holds. A thread runs on one instance
  at a time: the instance claims it and renews the claim with heartbeats, and
  a claim whose instance died lapses. When a run ends, the other instances
  read the thread's messages and state again. See "Several instances" in
  [Thread stores](docs/thread-stores.md).
- **`close()`** stops listening to the feed and renewing claims, for shutdown.
- **`heartbeatMs`**, **`instanceId`** and **`compactDelayMs`** runner options.

### Fixed

- **A run on another instance is no longer sealed as crashed.** Without a
  feed, nothing changes: a runner still only knows the runs it holds.

## [0.9.1]

### Fixed

- **A failed tool result replays as failed.** A tool message whose result event
  said `status: "error"` is saved with that `error`, so a reconnecting client
  shows the call as failed instead of as a success.
- **A call the run never answered is a failure.** The result the finalizer
  writes for an open call, when a run is stopped, errors or was cut off by a
  crash, carries `status: "error"` and "The run ended before this call
  finished."

## [0.9.0]

### Added

- **`onRunEnd`** is called once a run has ended, with its `outcome`
  (`finished`, `failed` or `stopped`), when the agent is done rather than when
  the client's stream closes.
- **`drain(timeoutMs)`** waits for the runs in flight, so a host shutting down
  does not cut them off.
- **`maxCachedThreads`** keeps the messages and state of only the most recently
  used idle threads in memory; `hydrate` loads that many, and a run or connect
  reads any other thread again. Unlimited by default.
- `mergeDeltas`, `foldReasoning` and `compactForReplay` are exported.

### Changed

- **A connect replays what the client still needs:** the last messages
  snapshot, the last state snapshot and the deltas after it, deltas joined, and
  no activity events from runtimes before 0.8, which nothing renders. Runs that
  were never compacted (a crash, an interrupted run) replay compacted too.
- **Fewer, larger writes.** The deltas of each flushed batch are joined, and a
  batch is one `INSERT`; a compacted run is rewritten with one `INSERT`.
- **Reasoning deltas are folded** when a run is compacted, which
  `compactEvents` leaves as streamed.
- **A state delta copies only the keys it changes,** not the whole state with
  every agent's transcript.

## [0.8.0]

See [Upgrading](docs/upgrading.md#08).

### Changed

- **`enrich` returns `{ forwardedProps?, state? }`** instead of the run's
  `forwardedProps`, so a host can also vouch for server-owned state.
- **State keys have owners.** `kaboo_sessions` never reaches the browser and
  `kaboo_workspace` reaches it read-only; a browser's copy of either is ignored.
  `stateKeys` changes the split. `deriveState` applies `STATE_DELTA`s after the
  last `STATE_SNAPSHOT`.
- **Finished runs are compacted** with AG-UI's `compactEvents`. `ThreadStore`
  gains `compactRun`.

### Added

- **`KabooHttpAgent`**, which reports a kaboo-workflows service's AG-UI
  `AgentCapabilities` to CopilotKit.
- **MCP Apps support.** Proxied MCP Apps requests pass through unrecorded, and a
  run whose MCP App tool was answered in-run goes on with the agent in the same
  run.
- **`RUN_STARTED.input`** carries the messages the run added and any resume
  answers, for replay.
- **`compactRunEvents`, `finishedRunBounds`, `applyStateDelta`,
  `DEFAULT_STATE_KEYS`, `StateOwnership`, `replayableLog`, `RUN_ERROR_EVENT` and
  the `ThreadState` type** are exported.

### Removed

- **`pruneSupersededActivitySnapshots`**: kaboo-workflows no longer sends
  activity snapshots.

### Fixed

- **The CommonJS build has its own type declarations**, so `require` consumers
  type-check.

## [0.7.1]

See [Upgrading](docs/upgrading.md#071).

### Fixed

- **A run that fails before the agent starts opens with `RUN_STARTED`.** When
  `onDecision` or `enrich` threw, the runner sent and stored a bare `RUN_ERROR`
  with no `RUN_STARTED` or `runId`, so a browser that had just answered an
  approval kept its interrupt state sealed until a reload. The run now opens
  with `RUN_STARTED` and closes with `RUN_ERROR` carrying the thrown message.
- **A resume that fails before the agent starts isn't stored.** The thread
  still ends on the interrupts it answered, which stay open, so a reconnect
  shows them again instead of a run without them.
- **Grants are saved only after `onDecision` accepts the decisions.** A refused
  "Allow for this chat" or "Always allow" no longer leaves a grant behind.
- **The runner builds against an app whose `@ag-ui/client` isn't CopilotKit's
  copy.** CopilotKit 1.79 pins `@ag-ui/client` 1.0.2, so an app on 1.0.3 has
  two copies, and the runner's own agent type no longer matched the agent
  CopilotKit hands it. The runner now types the agent as CopilotKit gives it.

## [0.7.0]

See [Upgrading](docs/upgrading.md#07).

### Changed

- **The AG-UI 1.0 generation:** `@copilotkit/runtime` 1.78 or later and
  `@ag-ui/client` 1.x (peers `>=1.78.0 <2` and `>=1.0.2 <2`). kaboo-runtime 0.6
  stays the release for CopilotKit 1.62 to 1.71.1.
- **Node 20 or later,** which CopilotKit 1.78 requires.

### Fixed

- **`stop` with a `runId` stops only that run.** CopilotKit 1.78 names the run
  being stopped, and a stop for a run that already finished no longer aborts
  the thread's next one.

## [0.6.1]

### Fixed

- **The peer ranges stop at the CopilotKit versions kaboo-runtime 0.6 is tested
  with,** 1.62 to 1.71.1 (AG-UI 0.0.57 to 0.0.59). CopilotKit 1.71.2 and later
  pull in AG-UI 1.0 pieces: from 1.71.2 its `@ag-ui/mcp-apps-middleware` range
  resolves to a release that needs `@ag-ui/client` 1.0, and 1.76 moves to
  `@ag-ui/client` 1.0 itself. Those need the next minor release.

## [0.6.0]

See [Upgrading](docs/upgrading.md#06) for the code before and after.

### Added

- **`enrich`** sets the run's `forwardedProps` on the server (run tokens,
  sessions, the caller's identity) and replaces hand-written runner wrappers.
- **Remembered approvals (opt-in).** With `approvals.grants` (a `GrantStore`:
  `InMemoryGrantStore`, `PostgresGrantStore` or your own) and an owner from
  `accessPolicy.ownerOf`, "Allow for this chat" and "Always allow" answers from
  kaboo-workflows 0.27 are saved and handed to every run as
  `forwardedProps.kaboo_grants`. `runner.listGrants` and `runner.revokeGrant`
  back a settings page.
- **`approvals.onDecision`** receives the person's decisions, matched against
  what the agent is waiting on, before the run continues; if it throws, the
  run ends with an error and the request stays pending.
- **Tools that enforce their own approvals.** A decision on a request a tool
  raised itself carries the tool's `request` id, read from the stored request,
  never from the client. It goes to `onDecision` for the tool's service and is
  never saved as a grant.

### Changed

- **Breaking: stored state wins for `kaboo_session` and `kaboo_history`.** The
  runner always takes them from the thread store (or drops them), never from
  the browser, and always replaces a client-sent `kaboo_grants`.
- **Breaking: replay no longer stops at an aborted run.** A stored `RUN_ERROR`
  is replayed as `RUN_FINISHED` after closing what it left open, terminal events
  outside any run are dropped, and recovered messages go inside the last run.
  Hosts that patched `connect()` to do this can delete the patch.

## [0.5.2]

### Fixed

- **Conversations no longer appear empty after a run that failed at startup.**
  A run that errors before its agent emits anything (bad config, unreachable
  backend) leaves only `RUN_STARTED` / `RUN_ERROR` in the event log, so a
  replay rendered the conversation without the user's message — even though
  the derived message snapshot (persisted even on failure) still had it.
  `connect` now reconciles the replayed log against the message snapshot and
  closes the stream with a `MESSAGES_SNAPSHOT` when messages would otherwise
  be lost. No-op for healthy logs.

## [0.5.1]

### Fixed

- **Reconnecting to a long conversation no longer replays hundreds of MB.**
  Stores now prune superseded `ACTIVITY_SNAPSHOT` events on append: each
  snapshot fully replaces the previous one for its message, so only the latest
  per message is kept. Long agent runs previously accumulated thousands of
  snapshots at hundreds of KB each, making `connect` replay (and the stored
  log) grow into the hundreds of MB per conversation. Replay output is
  visually identical. The shared helper is exported as
  `pruneSupersededActivitySnapshots` for custom stores.

## [0.5.0]

### Fixed

- **A single store-rejected event no longer loses the whole run's log.** When a
  write-behind batch fails, the runner now retries its events one at a time:
  events the store deterministically rejects ("poison" events) are dropped and
  reported via `onStoreError`, and the rest of the log keeps persisting. Before,
  every retry resent the poison in an ever-growing batch, so nothing after it
  was ever persisted and the retry buffer grew for the run's lifetime —
  long runs could OOM the host. A store that rejects *everything* is still
  treated as down: the batch stays buffered and flushes on recovery.
- **Postgres store sanitizes `jsonb`-hostile strings.** `jsonb` rejects strings
  containing `\u0000` or lone UTF-16 surrogates, which agent tool output (raw
  command output, binary-ish file content) can legitimately contain. The
  Postgres store now strips `\u0000` and repairs lone surrogates on
  `appendEvents` and `saveMessages`, turning a formerly poisonous event into a
  persistable one.

## [0.2.1]

### Added

- **"Server-side forwarded props" guide** — where to stamp the props only the
  server can vouch for (a run's workflow config, a scoped token, the tenant) by
  wrapping the runner, and why conversation state does not belong there.

### Fixed

- **Persisted state now reaches the agent.** The merge of a thread's stored state
  with the caller's was computed and then dropped, so `input.state` was whatever
  the caller sent. It is now set on the agent, making state replay the guarantee
  the docs describe: `kaboo_history` is seeded from the server, and a pending
  human-in-the-loop approval (`kaboo_session`, kaboo-workflows 0.14) survives a
  workflows restart instead of failing with `No agent session found for resume`.

## [0.2.0]

### Added

- **Thread ownership.** `StoredThread` gains `ownerId`; the Postgres store adds
  an additive `owner_id` column (`ADD COLUMN IF NOT EXISTS`, no migration step)
  written on upsert and preserved when later runs pass no owner.
- `ThreadStore.appendEvents` accepts an optional trailing `ownerId` and
  `listThreads({ ownerId })` scopes the list to one subject (both stores).
- `KabooRunnerOptions.accessPolicy` — `ownerOf(threadId)` resolves the owning
  subject (recorded on persist, surfaced as `createdById` in
  `runner.listThreads()` instead of the previous hard-coded `""`), and
  `allowClearAll: false` makes `clearThreads()` throw instead of wiping the
  store.
- New [Access control](https://gl-pgege.github.io/kaboo-runtime/access-control/)
  docs page covering the pattern and its honest limits (CopilotKit's list
  handler never passes the caller subject, so per-caller filtering stays in the
  host).

## [0.1.1]

### Fixed

- Corrected `homepage`, `bugs`, badge, and documentation URLs that were
  accidentally rewritten to include the package scope during the `@pgege`
  rename (e.g. `github.io/@pgege/kaboo-runtime` → `github.io/kaboo-runtime`).

## [0.1.0]

Initial release.

### Added

- `KabooAgentRunner` — a CopilotKit `AgentRunner` that persists the full AG-UI
  event log verbatim (no compaction) and replays it on reconnect, injecting each
  thread's persisted state (including kaboo-workflows' `kaboo_history`) into runs.
- `createKabooRunner(store, options?)` — factory for wiring the runner into
  `new CopilotRuntime({ agents, runner })`.
- `ThreadStore` — the pluggable persistence contract (7 methods).
- `InMemoryThreadStore` — process-lifetime store for local dev, tests, and demos.
- `PostgresThreadStore` — durable store backed by its own `kaboo_*` tables.
- `deriveState(events)` — derive the latest agent state from an event log.

[Unreleased]: https://github.com/gl-pgege/kaboo-runtime/compare/v0.1.1...HEAD
[0.1.1]: https://github.com/gl-pgege/kaboo-runtime/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/gl-pgege/kaboo-runtime/releases/tag/v0.1.0
