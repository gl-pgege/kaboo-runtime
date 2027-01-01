import type { InboxStatus, InboxThreadState, KabooEvent, ThreadInbox } from "../inbox";

interface Entry {
  threadId: string;
  event: KabooEvent;
  status: InboxStatus;
  runId: string | null;
  seq: number;
}

/** A {@link ThreadInbox} for one process (tests, a single instance): nothing survives a restart. */
export class InMemoryThreadInbox implements ThreadInbox {
  private readonly entries = new Map<string, Entry>();
  private readonly threads = new Map<string, InboxThreadState>();
  private seq = 0;

  async add(threadId: string, event: KabooEvent): Promise<boolean> {
    if (this.entries.has(event.id)) return false;
    this.entries.set(event.id, { threadId, event, status: "pending", runId: null, seq: ++this.seq });
    return true;
  }

  async take(threadId: string, runId: string, from: Array<"pending" | "held">): Promise<KabooEvent[]> {
    const taken = [...this.entries.values()]
      .filter((entry) => entry.threadId === threadId && (from as InboxStatus[]).includes(entry.status))
      .sort((a, b) => a.seq - b.seq);
    for (const entry of taken) {
      entry.status = "taken";
      entry.runId = runId;
    }
    return taken.map((entry) => entry.event);
  }

  async settle(runId: string, to: "delivered" | "pending" | "held"): Promise<void> {
    for (const entry of this.entries.values()) {
      if (entry.status !== "taken" || entry.runId !== runId) continue;
      entry.status = to;
      if (to !== "delivered") entry.runId = null;
    }
  }

  async pendingThreads(): Promise<string[]> {
    return [...new Set([...this.entries.values()].filter((entry) => entry.status === "pending").map((entry) => entry.threadId))];
  }

  async state(threadId: string): Promise<InboxThreadState> {
    return { ...(this.threads.get(threadId) ?? { waiting: false, automaticInARow: 0 }) };
  }

  async runEnded(threadId: string, end: { waiting: boolean }): Promise<void> {
    this.threads.set(threadId, { ...(await this.state(threadId)), waiting: end.waiting });
  }

  async automaticStarted(threadId: string): Promise<void> {
    const state = await this.state(threadId);
    this.threads.set(threadId, { ...state, automaticInARow: state.automaticInARow + 1 });
  }

  async personSpoke(threadId: string): Promise<void> {
    this.threads.set(threadId, { ...(await this.state(threadId)), automaticInARow: 0 });
  }
}
