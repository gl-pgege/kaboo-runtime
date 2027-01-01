/**
 * `@pgege/kaboo-runtime/inbox`: what a service that only delivers events to threads needs (a worker whose background
 * task finished, say), without the runner, CopilotKit or AG-UI. Add an event to a thread's inbox and announce it on the
 * feed's channel; the runners listening start the thread's next run.
 *
 * @example
 * ```ts
 * import { PostgresThreadFeed, PostgresThreadInbox } from "@pgege/kaboo-runtime/inbox";
 *
 * const inbox = new PostgresThreadInbox({ pool });
 * const feed = new PostgresThreadFeed({ pool });
 * await inbox.add(threadId, { id: `task:${task.id}`, kind: "task.finished", title: "Checks passed" });
 * await feed.publishInbox(threadId, "worker");
 * ```
 */
export type { InboxStatus, InboxThreadState, KabooEvent, ThreadInbox } from "./inbox";
export { InMemoryThreadInbox } from "./stores/memory-inbox";
export { PostgresThreadInbox } from "./stores/postgres-inbox";
export type { PostgresThreadInboxOptions } from "./stores/postgres-inbox";
export { PostgresThreadFeed } from "./stores/postgres-feed";
export type { PostgresThreadFeedOptions } from "./stores/postgres-feed";
export type { LiveRun, RunSignal, StoredEvent, ThreadFeed, ThreadFeedHandlers } from "./feed";
