import { describe, it, expect, afterEach } from "vitest";
import { firstValueFrom, toArray, type Observable } from "rxjs";
import { EventType, type BaseEvent, type Message, type RunAgentInput } from "@ag-ui/client";
import { KabooAgentRunner } from "./runner";
import { InMemoryThreadStore } from "./stores/memory";
import type { LiveRun, RunSignal, StoredEvent, ThreadFeed, ThreadFeedHandlers } from "./feed";

/** An in-memory store that also numbers every appended event, as Postgres does. */
class SeqStore extends InMemoryThreadStore {
  private seq = 0;
  readonly rows = new Map<string, StoredEvent[]>();
  async appendEvents(threadId: string, agentId: string, events: BaseEvent[], ownerId?: string | null) {
    await super.appendEvents(threadId, agentId, events, ownerId);
    const rows = this.rows.get(threadId) ?? [];
    for (const event of events) rows.push({ seq: ++this.seq, event });
    this.rows.set(threadId, rows);
  }
}

/** The shared side of the test feed: claims and the bus every instance hears. */
class Hub {
  readonly claims = new Map<string, LiveRun & { alive: boolean }>();
  readonly listeners = new Set<ThreadFeedHandlers>();
  constructor(readonly store: SeqStore) {}
  feed(): ThreadFeed {
    const hub = this;
    let mine: ThreadFeedHandlers | null = null;
    // Delivered on a later tick, as a real NOTIFY is.
    const broadcast = (deliver: (h: ThreadFeedHandlers) => void) =>
      setTimeout(() => {
        for (const handlers of hub.listeners) deliver(handlers);
      }, 0);
    return {
      async listen(handlers) {
        mine = handlers;
        hub.listeners.add(handlers);
      },
      async publishAppend(threadId) {
        broadcast((h) => h.onAppend(threadId));
      },
      async publishRun(signal: RunSignal) {
        broadcast((h) => h.onRun(signal));
      },
      async claimRun(threadId, runId, instanceId) {
        const held = hub.claims.get(threadId);
        if (held?.alive) return false;
        hub.claims.set(threadId, { runId, instanceId, alive: true });
        return true;
      },
      async releaseRun(threadId, runId, instanceId) {
        const held = hub.claims.get(threadId);
        if (held && held.runId === runId && held.instanceId === instanceId) hub.claims.delete(threadId);
      },
      async heartbeat() {},
      async liveRun(threadId) {
        const held = hub.claims.get(threadId);
        return held?.alive ? { runId: held.runId, instanceId: held.instanceId } : null;
      },
      async readEventsAfter(threadId, afterSeq) {
        return (hub.store.rows.get(threadId) ?? []).filter((row) => row.seq > afterSeq);
      },
      async close() {
        if (mine) hub.listeners.delete(mine);
      },
    };
  }
}

function deferred<T = void>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

/** Emits RUN_STARTED and some text, then waits to be released (or aborted). */
class GatedAgent {
  agentId = "test";
  messages: Message[] = [];
  state: Record<string, unknown> = {};
  aborted = false;
  lastInput: RunAgentInput | null = null;
  readonly started = deferred();
  private readonly gate = deferred();
  constructor(private readonly finalState: Record<string, unknown> = {}) {}
  setState(state: Record<string, unknown>) {
    this.state = state;
  }
  async runAgent(input: RunAgentInput, subscriber?: { onEvent?: (p: { event: BaseEvent }) => void }) {
    this.lastInput = input;
    const emit = (event: Record<string, unknown>) => subscriber?.onEvent?.({ event: event as unknown as BaseEvent });
    emit({ type: EventType.RUN_STARTED, threadId: input.threadId, runId: input.runId });
    emit({ type: EventType.TEXT_MESSAGE_START, messageId: "m1", role: "assistant" });
    emit({ type: EventType.TEXT_MESSAGE_CONTENT, messageId: "m1", delta: "Working" });
    this.started.resolve();
    await this.gate.promise;
    if (this.aborted) return {};
    emit({ type: EventType.TEXT_MESSAGE_CONTENT, messageId: "m1", delta: " - done." });
    emit({ type: EventType.TEXT_MESSAGE_END, messageId: "m1" });
    emit({ type: EventType.STATE_SNAPSHOT, snapshot: this.finalState });
    emit({ type: EventType.RUN_FINISHED, threadId: input.threadId, runId: input.runId });
    return {};
  }
  release() {
    this.gate.resolve();
  }
  abortRun() {
    this.aborted = true;
    this.gate.resolve();
  }
}

const input = (runId: string, threadId = "t1"): RunAgentInput =>
  ({ threadId, runId, messages: [], state: {}, tools: [], context: [], forwardedProps: {} }) as RunAgentInput;

const runReq = (agent: GatedAgent, inp: RunAgentInput) => ({
  threadId: inp.threadId,
  agent: agent as unknown as never,
  input: inp,
});

const collect = (obs: Observable<BaseEvent>) => firstValueFrom(obs.pipe(toArray()));
const tick = (ms = 5) => new Promise((resolve) => setTimeout(resolve, ms));
const text = (events: BaseEvent[]) =>
  events
    .filter((e) => e.type === EventType.TEXT_MESSAGE_CONTENT)
    .map((e) => (e as { delta?: string }).delta)
    .join("");

describe("KabooAgentRunner with a feed (several instances)", () => {
  const runners: KabooAgentRunner[] = [];
  const pair = (hub: Hub) => {
    const options = { compactDelayMs: 0, heartbeatMs: 20 };
    const a = new KabooAgentRunner(hub.store, { ...options, feed: hub.feed(), instanceId: "A" });
    const b = new KabooAgentRunner(hub.store, { ...options, feed: hub.feed(), instanceId: "B" });
    runners.push(a, b);
    return { a, b };
  };
  afterEach(async () => {
    for (const runner of runners.splice(0)) await runner.close();
  });

  it("streams a run held by another instance live, to its end", async () => {
    const hub = new Hub(new SeqStore());
    const { a, b } = pair(hub);
    const agent = new GatedAgent();
    const owned = collect(a.run(runReq(agent, input("r1"))));
    await agent.started.promise;
    await tick();

    expect(await b.isRunning({ threadId: "t1" })).toBe(true);
    const followed = collect(b.connect({ threadId: "t1" }));
    await tick();
    agent.release();

    const [mine, theirs] = await Promise.all([owned, followed]);
    expect(text(theirs)).toBe(text(mine));
    expect(theirs.filter((e) => e.type === EventType.RUN_STARTED)).toHaveLength(1);
    expect(theirs.at(-1)?.type).toBe(EventType.RUN_FINISHED);
    expect(await b.isRunning({ threadId: "t1" })).toBe(false);
  });

  it("does not seal a run another instance is still running", async () => {
    const hub = new Hub(new SeqStore());
    const { a, b } = pair(hub);
    const agent = new GatedAgent();
    const owned = collect(a.run(runReq(agent, input("r1"))));
    await agent.started.promise;
    await tick();

    const followed = collect(b.connect({ threadId: "t1" }));
    await tick(20);
    expect((await hub.store.readEvents("t1")).some((e) => e.type === EventType.RUN_ERROR)).toBe(false);

    agent.release();
    await Promise.all([owned, followed]);
    expect((await hub.store.readEvents("t1")).some((e) => e.type === EventType.RUN_ERROR)).toBe(false);
  });

  it("refuses a second run of a thread another instance holds, and stores nothing of it", async () => {
    const hub = new Hub(new SeqStore());
    const { a, b } = pair(hub);
    const first = new GatedAgent();
    const owned = collect(a.run(runReq(first, input("r1"))));
    await first.started.promise;
    await tick();

    const refused = await collect(b.run(runReq(new GatedAgent(), input("r2"))));
    expect(refused.at(-1)?.type).toBe(EventType.RUN_ERROR);
    expect((refused.at(-1) as { message?: string }).message).toMatch(/already running/);

    first.release();
    await owned;
    const stored = await hub.store.readEvents("t1");
    expect(stored.some((e) => (e as { runId?: string }).runId === "r2")).toBe(false);
    expect(hub.claims.has("t1")).toBe(false);
  });

  it("stops a run from the instance that does not hold it", async () => {
    const hub = new Hub(new SeqStore());
    const { a, b } = pair(hub);
    const agent = new GatedAgent();
    const owned = collect(a.run(runReq(agent, input("r1"))));
    await agent.started.promise;
    await tick();

    expect(await b.stop({ threadId: "t1", runId: "r1" })).toBe(true);
    await owned;
    expect(agent.aborted).toBe(true);
    expect(await b.stop({ threadId: "t1" })).toBe(false);
  });

  it("reads the thread again after another instance ran it", async () => {
    const hub = new Hub(new SeqStore());
    const { a, b } = pair(hub);
    const before = new GatedAgent({ kaboo_workspace: { turn: 1 } });
    const firstRun = collect(b.run(runReq(before, input("r1"))));
    await before.started.promise;
    before.release();
    await firstRun;
    await tick();

    const elsewhere = new GatedAgent({ kaboo_workspace: { turn: 2 } });
    const secondRun = collect(a.run(runReq(elsewhere, input("r2"))));
    await elsewhere.started.promise;
    elsewhere.release();
    await secondRun;
    await tick(10);

    const next = new GatedAgent();
    const thirdRun = collect(b.run(runReq(next, input("r3"))));
    await next.started.promise;
    expect(next.state).toMatchObject({ kaboo_workspace: { turn: 2 } });
    next.release();
    await thirdRun;
  });

  it("closes a followed run whose instance disappeared without ending it", async () => {
    const hub = new Hub(new SeqStore());
    const { a, b } = pair(hub);
    const agent = new GatedAgent();
    void collect(a.run(runReq(agent, input("r1"))));
    await agent.started.promise;
    await tick();

    const followed = collect(b.connect({ threadId: "t1" }));
    await tick();
    // Instance A dies: its claim lapses and it never announces the end.
    hub.claims.get("t1")!.alive = false;

    const events = await followed;
    expect(events.at(-1)?.type).toBe(EventType.RUN_ERROR);
    expect(events.some((e) => e.type === EventType.TEXT_MESSAGE_END)).toBe(true);
  });
});
