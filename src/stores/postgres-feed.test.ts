import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { firstValueFrom, toArray } from "rxjs";
import { EventType, type BaseEvent, type Message, type RunAgentInput } from "@ag-ui/client";
import { PostgresThreadFeed } from "./postgres-feed";
import { PostgresThreadStore } from "./postgres";
import { KabooAgentRunner } from "../runner";
import type { RunSignal } from "../feed";

describe("PostgresThreadFeed (no DB required)", () => {
  it("throws when neither dsn nor pool is provided", () => {
    expect(() => new PostgresThreadFeed({})).toThrow(/dsn.*pool/i);
  });

  it("refuses a channel that is not a plain identifier", () => {
    expect(() => new PostgresThreadFeed({ dsn: "postgres://x", channel: "bad; DROP" })).toThrow(/identifier/);
  });
});

const dsn = process.env.DATABASE_URL;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function until(check: () => boolean, ms = 3_000): Promise<void> {
  const deadline = Date.now() + ms;
  while (!check()) {
    if (Date.now() > deadline) throw new Error("timed out");
    await wait(10);
  }
}

describe.skipIf(!dsn)("PostgresThreadFeed (DATABASE_URL)", () => {
  const channel = `kaboo_test_${Date.now()}`;
  const tid = `feed-${Date.now()}`;
  let one: PostgresThreadFeed;
  let two: PostgresThreadFeed;
  let store: PostgresThreadStore;
  const heard: { appends: string[]; runs: RunSignal[] } = { appends: [], runs: [] };

  beforeAll(async () => {
    store = new PostgresThreadStore({ dsn: dsn! });
    one = new PostgresThreadFeed({ dsn: dsn!, channel, staleAfterMs: 500 });
    two = new PostgresThreadFeed({ dsn: dsn!, channel, staleAfterMs: 500 });
    await one.listen({ onAppend() {}, onRun() {}, onResync() {} });
    await two.listen({
      onAppend: (threadId) => heard.appends.push(threadId),
      onRun: (signal) => heard.runs.push(signal),
      onResync() {},
    });
  });

  afterAll(async () => {
    await one.close();
    await two.close();
    await store.clear(tid);
  });

  it("delivers appends and run signals to the other instance", async () => {
    await one.publishAppend(tid, "one");
    await one.publishRun({ kind: "start", threadId: tid, runId: "r1", instanceId: "one", agentId: "kaboo" });
    await until(() => heard.appends.includes(tid) && heard.runs.length > 0);
    expect(heard.runs[0]).toEqual({ kind: "start", threadId: tid, runId: "r1", instanceId: "one", agentId: "kaboo" });
  });

  it("lets one instance claim a thread until it releases it or the claim lapses", async () => {
    expect(await one.claimRun(tid, "r1", "one")).toBe(true);
    expect(await two.claimRun(tid, "r2", "two")).toBe(false);
    expect(await two.liveRun(tid)).toEqual({ runId: "r1", instanceId: "one" });

    await two.releaseRun(tid, "r1", "two");
    expect(await two.liveRun(tid)).not.toBeNull();
    await one.releaseRun(tid, "r1", "one");
    expect(await two.liveRun(tid)).toBeNull();

    expect(await one.claimRun(tid, "r3", "one")).toBe(true);
    await wait(700);
    expect(await two.liveRun(tid)).toBeNull();
    expect(await two.claimRun(tid, "r4", "two")).toBe(true);
    await two.releaseRun(tid, "r4", "two");
  });

  it("keeps a claim alive with heartbeats", async () => {
    expect(await one.claimRun(tid, "r5", "one")).toBe(true);
    for (let i = 0; i < 4; i++) {
      await wait(200);
      await one.heartbeat("one", [tid]);
    }
    expect(await two.liveRun(tid)).toEqual({ runId: "r5", instanceId: "one" });
    await one.releaseRun(tid, "r5", "one");
  });

  it("reads the store's events after a position", async () => {
    const ev = (type: EventType) => ({ type }) as BaseEvent;
    await store.appendEvents(tid, "kaboo", [ev(EventType.RUN_STARTED), ev(EventType.RUN_FINISHED)]);
    const all = await one.readEventsAfter(tid, 0);
    expect(all.map((row) => row.event.type)).toEqual([EventType.RUN_STARTED, EventType.RUN_FINISHED]);
    expect(await one.readEventsAfter(tid, all[0].seq)).toEqual([all[1]]);
  });
});

/** Emits some text, then waits to be released. */
class GatedAgent {
  agentId = "kaboo";
  messages: Message[] = [];
  state: Record<string, unknown> = {};
  private release!: () => void;
  private readonly gate = new Promise<void>((resolve) => (this.release = resolve));
  started = false;
  setState(state: Record<string, unknown>) {
    this.state = state;
  }
  async runAgent(input: RunAgentInput, subscriber?: { onEvent?: (p: { event: BaseEvent }) => void }) {
    const emit = (event: Record<string, unknown>) => subscriber?.onEvent?.({ event: event as unknown as BaseEvent });
    emit({ type: EventType.RUN_STARTED, threadId: input.threadId, runId: input.runId });
    emit({ type: EventType.TEXT_MESSAGE_START, messageId: "m1", role: "assistant" });
    emit({ type: EventType.TEXT_MESSAGE_CONTENT, messageId: "m1", delta: "Hello" });
    this.started = true;
    await this.gate;
    emit({ type: EventType.TEXT_MESSAGE_CONTENT, messageId: "m1", delta: " there" });
    emit({ type: EventType.TEXT_MESSAGE_END, messageId: "m1" });
    emit({ type: EventType.RUN_FINISHED, threadId: input.threadId, runId: input.runId });
    return {};
  }
  finish() {
    this.release();
  }
  abortRun() {
    this.release();
  }
}

describe.skipIf(!dsn)("Two runners over Postgres (DATABASE_URL)", () => {
  it("streams a run from the instance that is not running it", async () => {
    const channel = `kaboo_test_runs_${Date.now()}`;
    const threadId = `runs-${Date.now()}`;
    const store = new PostgresThreadStore({ dsn: dsn! });
    const options = { compactDelayMs: 0, heartbeatMs: 100 };
    const a = new KabooAgentRunner(store, {
      ...options,
      instanceId: "a",
      feed: new PostgresThreadFeed({ dsn: dsn!, channel }),
    });
    const b = new KabooAgentRunner(store, {
      ...options,
      instanceId: "b",
      feed: new PostgresThreadFeed({ dsn: dsn!, channel }),
    });
    try {
      const agent = new GatedAgent();
      const input = { threadId, runId: "r1", messages: [], state: {}, tools: [], context: [], forwardedProps: {} };
      const owned = firstValueFrom(a.run({ threadId, agent: agent as never, input: input as RunAgentInput }).pipe(toArray()));
      await until(() => agent.started);
      await wait(100);

      expect(await b.isRunning({ threadId })).toBe(true);
      const followed = firstValueFrom(b.connect({ threadId }).pipe(toArray()));
      await wait(100);
      agent.finish();

      const [, theirs] = await Promise.all([owned, followed]);
      const said = theirs
        .filter((e) => e.type === EventType.TEXT_MESSAGE_CONTENT)
        .map((e) => (e as { delta?: string }).delta)
        .join("");
      expect(said).toBe("Hello there");
      expect(theirs.at(-1)?.type).toBe(EventType.RUN_FINISHED);
      expect(await b.isRunning({ threadId })).toBe(false);
    } finally {
      await a.close();
      await b.close();
      await store.clear(threadId);
    }
  });
});
