import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { EventType, type BaseEvent, type Message, type RunAgentInput } from "@ag-ui/client";
import { PostgresThreadInbox } from "./postgres-inbox";
import { PostgresThreadFeed } from "./postgres-feed";
import { PostgresThreadStore } from "./postgres";
import { KabooAgentRunner } from "../runner";
import type { KabooEvent } from "../inbox";

describe("PostgresThreadInbox (no DB required)", () => {
  it("throws when neither dsn nor pool is provided", () => {
    expect(() => new PostgresThreadInbox({})).toThrow(/dsn.*pool/i);
  });
});

const dsn = process.env.DATABASE_URL;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(check: () => boolean | Promise<boolean>, ms = 5_000): Promise<void> {
  const deadline = Date.now() + ms;
  while (!(await check())) {
    if (Date.now() > deadline) throw new Error("timed out");
    await wait(10);
  }
}
// Event ids are unique across the database, so each run of these tests makes its own.
const run = Date.now();
const event = (id: string): KabooEvent => ({ id: `${id}-${run}`, kind: "task.finished", title: `Task ${id} finished`, status: "passed" });

class CountingAgent {
  agentId = "merchant";
  threadId = "";
  messages: Message[] = [];
  state: Record<string, unknown> = {};
  constructor(private readonly ran: string[]) {}
  setMessages(messages: Message[]) {
    this.messages = messages;
  }
  setState(state: Record<string, unknown>) {
    this.state = state;
  }
  async runAgent(input: RunAgentInput, subscriber?: { onEvent?: (p: { event: BaseEvent }) => void }) {
    this.ran.push(String(input.messages.at(-1)?.content ?? ""));
    const send = (event: Record<string, unknown>) => subscriber?.onEvent?.({ event: event as unknown as BaseEvent });
    send({ type: EventType.RUN_STARTED, threadId: input.threadId, runId: input.runId });
    await wait(50);
    send({ type: EventType.RUN_FINISHED, threadId: input.threadId, runId: input.runId, outcome: { type: "success" } });
    this.messages = input.messages;
    return {};
  }
  abortRun() {}
}

describe.skipIf(!dsn)("PostgresThreadInbox (DATABASE_URL)", () => {
  const thread = `inbox-${Date.now()}`;
  let inbox: PostgresThreadInbox;

  beforeAll(async () => {
    inbox = new PostgresThreadInbox({ dsn: dsn! });
    await inbox.migrate();
  });

  it("adds an event once, takes it once, and settles it", async () => {
    expect(await inbox.add(thread, event("a"))).toBe(true);
    expect(await inbox.add(thread, event("a"))).toBe(false);
    await inbox.add(thread, event("b"));
    const [first, second] = await Promise.all([inbox.take(thread, "run-1", ["pending"]), inbox.take(thread, "run-2", ["pending"])]);
    expect([...first, ...second].map((e) => e.id).sort()).toEqual([`a-${run}`, `b-${run}`]);
    expect(first.length === 0 || second.length === 0).toBe(true);
    const runId = first.length ? "run-1" : "run-2";
    await inbox.settle(runId, "held");
    expect(await inbox.pendingThreads()).not.toContain(thread);
    expect((await inbox.take(thread, "run-3", ["pending"])).length).toBe(0);
    expect((await inbox.take(thread, "run-3", ["held"])).map((e) => e.id)).toEqual([`a-${run}`, `b-${run}`]);
    await inbox.settle("run-3", "delivered");
    expect((await inbox.take(thread, "run-4", ["pending", "held"])).length).toBe(0);
  });

  it("keeps each thread's state", async () => {
    await inbox.runEnded(thread, { waiting: true });
    await inbox.automaticStarted(thread);
    await inbox.automaticStarted(thread);
    expect(await inbox.state(thread)).toEqual({ waiting: true, automaticInARow: 2 });
    await inbox.personSpoke(thread);
    await inbox.runEnded(thread, { waiting: false });
    expect(await inbox.state(thread)).toEqual({ waiting: false, automaticInARow: 0 });
  });

  describe("with two runner instances sharing a feed", () => {
    const channel = `kaboo_inbox_${Date.now()}`;
    const tid = `shared-${Date.now()}`;
    const ran: string[] = [];
    const runners: KabooAgentRunner[] = [];

    beforeAll(async () => {
      const store = new PostgresThreadStore({ dsn: dsn! });
      for (let i = 0; i < 2; i++) {
        runners.push(
          new KabooAgentRunner(store, {
            feed: new PostgresThreadFeed({ dsn: dsn!, channel }),
            inbox: new PostgresThreadInbox({ dsn: dsn! }),
            automatic: { agent: () => new CountingAgent(ran) as never },
          }),
        );
      }
      // The threads are conversations already (events never start one), and both instances listen before anything is
      // delivered.
      for (const thread of [tid, `${tid}-elsewhere`]) await store.saveMessages(thread, [{ id: `u-${thread}`, role: "user", content: "hello" } as Message]);
      for (const runner of runners) await runner.runAllWaiting();
      await wait(100);
    });

    afterAll(async () => {
      for (const runner of runners) await runner.close();
    });

    it("a delivery from another service (the inbox and a notice, no runner) starts a run on instances that served nothing yet", async () => {
      const producerInbox = new PostgresThreadInbox({ dsn: dsn! });
      const producerFeed = new PostgresThreadFeed({ dsn: dsn!, channel });
      const thread = `${tid}-elsewhere`;
      await producerInbox.add(thread, event("w1"));
      await producerFeed.publishInbox(thread, "worker");
      await until(() => ran.some((content) => content.includes("Task w1 finished")));
      expect(ran.filter((content) => content.includes("Task w1 finished"))).toHaveLength(1);
      await producerFeed.close();
    });

    it("an event delivered on one instance starts exactly one run, and a burst becomes few runs with every event once", async () => {
      await runners[0].deliver(tid, event("x1"));
      await until(() => ran.length === 1);
      await Promise.all([runners[1].deliver(tid, event("x2")), runners[0].deliver(tid, event("x3")), runners[1].deliver(tid, event("x4"))]);
      await until(() => ran.join("\n").includes("x2") && ran.join("\n").includes("x3") && ran.join("\n").includes("x4"));
      await wait(300);
      const mentions = (id: string) => ran.filter((content) => content.includes(`Task ${id} finished`)).length;
      expect(["x1", "x2", "x3", "x4"].map(mentions)).toEqual([1, 1, 1, 1]);
      expect(ran.length).toBeLessThanOrEqual(3);
    });
  });
});
