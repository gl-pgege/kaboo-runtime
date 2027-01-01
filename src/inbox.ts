/**
 * Something that happened while no one was talking to the agent, delivered to a thread so the agent can act on it:
 * a background task finishing, say. The host decides what its events are; the runner delivers each once.
 */
export interface KabooEvent {
  /** Unique per event: delivering the same id twice adds it once. */
  id: string;
  /** What kind of thing happened, for the host's own use (`task.finished`). */
  kind: string;
  /** One line for the person and the agent ("Checks passed for draft 3"). */
  title: string;
  /** What the agent needs to act on it (the failing check's message, the preview's address). */
  body?: string;
  /** How it went, for the chat's icon. */
  status?: "passed" | "failed" | "couldnt" | "stopped";
  /** Anything else the host wants to show with it (a task number, a link). */
  data?: Record<string, unknown>;
}

/** Where an inbox entry stands. `held` entries wait for the person's next message. */
export type InboxStatus = "pending" | "taken" | "delivered" | "held";

/** A thread's place in the inbox's rules. */
export interface InboxThreadState {
  /** The last run ended waiting on the person (an approval, a question): nothing starts until they answer. */
  waiting: boolean;
  /** Runs started by events since the person last wrote. */
  automaticInARow: number;
}

/**
 * Each thread's events, waiting to be delivered to the agent. Taking events is atomic, so of several runner instances
 * exactly one delivers each event, and an event taken for a run that didn't start goes back.
 *
 * `kaboo-runtime` ships {@link PostgresThreadInbox} (it pairs with `PostgresThreadStore` and `PostgresThreadFeed`)
 * and {@link InMemoryThreadInbox} for one process.
 */
export interface ThreadInbox {
  /** Add an event for a thread; `false` when an event with its id was already added. */
  add(threadId: string, event: KabooEvent): Promise<boolean>;
  /** Take the thread's events in these states for a run, oldest first, so no other run takes them. */
  take(threadId: string, runId: string, from: Array<"pending" | "held">): Promise<KabooEvent[]>;
  /** What became of a run's events: delivered, back to pending (the run never started), or held for the person. */
  settle(runId: string, to: "delivered" | "pending" | "held"): Promise<void>;
  /** Threads with pending events (after a restart, or a lost notification). */
  pendingThreads(): Promise<string[]>;
  /** Where the thread stands: waiting on the person, and runs started by events since they last wrote. */
  state(threadId: string): Promise<InboxThreadState>;
  /** Record how a run ended: whether it waits on the person. */
  runEnded(threadId: string, end: { waiting: boolean }): Promise<void>;
  /** An event-started run began. */
  automaticStarted(threadId: string): Promise<void>;
  /** The person wrote (or answered): event-started runs count from zero again. */
  personSpoke(threadId: string): Promise<void>;
}
