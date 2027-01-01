import type { BaseEvent } from "@ag-ui/client";

/**
 * A run starting, ending or being asked to stop, as one runner instance tells
 * the others through a {@link ThreadFeed}.
 */
export interface RunSignal {
  /** `start` and `end` bound a run; `stop` asks the instance running it to stop it. */
  kind: "start" | "end" | "stop";
  /** The thread the run belongs to. */
  threadId: string;
  /** The run's id. */
  runId: string;
  /** The instance that sent the signal. */
  instanceId: string;
  /** The agent running, on `start`. */
  agentId?: string;
}

/** One stored event with its position in the thread's log. */
export interface StoredEvent {
  /** Position in the log; grows with every append. */
  seq: number;
  /** The event, as stored. */
  event: BaseEvent;
}

/** The instance currently holding a thread's run. */
export interface LiveRun {
  /** The run's id. */
  runId: string;
  /** The instance running it. */
  instanceId: string;
}

/** What a {@link ThreadFeed} calls when another instance publishes. */
export interface ThreadFeedHandlers {
  /** New events were stored for a thread. */
  onAppend(threadId: string): void;
  /** A run started, ended or was asked to stop. */
  onRun(signal: RunSignal): void;
  /** Events were delivered to a thread's inbox: an instance that finds the thread free starts its next run. */
  onInbox?(threadId: string): void;
  /** The feed reconnected and may have missed signals: re-read what matters. */
  onResync(): void;
}

/**
 * Lets several runner instances share one store, so that the instance a
 * client reaches does not have to be the one running the agent.
 *
 * Each running thread is claimed by one instance, which keeps the claim alive
 * with heartbeats. Every instance can then tell whether a thread is running
 * anywhere, follow a run another instance holds by reading the log as it is
 * announced, and ask that instance to stop it. A claim whose heartbeats stop
 * (its instance crashed) lapses, and the thread can run again.
 *
 * `kaboo-runtime` ships {@link PostgresThreadFeed}, which pairs with
 * `PostgresThreadStore`.
 */
export interface ThreadFeed {
  /** Start receiving other instances' signals. Called once per runner. */
  listen(handlers: ThreadFeedHandlers): Promise<void>;
  /** Announce that events were stored for a thread. */
  publishAppend(threadId: string, instanceId: string): Promise<void>;
  /** Announce a run starting, ending or being asked to stop. */
  publishRun(signal: RunSignal): Promise<void>;
  /** Announce that events were delivered to a thread's inbox. */
  publishInbox?(threadId: string, instanceId: string): Promise<void>;
  /**
   * Claim a thread for a run. Resolves `false` when another live claim holds
   * it; a lapsed claim is taken over.
   */
  claimRun(threadId: string, runId: string, instanceId: string): Promise<boolean>;
  /** Give up a claim, if this instance still holds it for this run. */
  releaseRun(threadId: string, runId: string, instanceId: string): Promise<void>;
  /** Keep this instance's claims on these threads alive. */
  heartbeat(instanceId: string, threadIds: string[]): Promise<void>;
  /** The live claim on a thread, or `null` when it is not running anywhere. */
  liveRun(threadId: string): Promise<LiveRun | null>;
  /** The thread's stored events after `afterSeq`, in order. */
  readEventsAfter(threadId: string, afterSeq: number): Promise<StoredEvent[]>;
  /** Stop listening and release the feed's connection. */
  close(): Promise<void>;
}
