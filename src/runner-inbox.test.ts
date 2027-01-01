import { describe, it, expect, vi } from "vitest";
import { firstValueFrom, toArray } from "rxjs";
import { EventType, type BaseEvent, type Message, type RunAgentInput } from "@ag-ui/client";
import { EVENTS_DELIVERED_EVENT, KabooAgentRunner, MESSAGE_META_EVENT, type KabooRunnerOptions } from "./runner";
import { InMemoryThreadStore } from "./stores/memory";
import { InMemoryThreadInbox } from "./stores/memory-inbox";
import type { KabooEvent } from "./inbox";

/** An agent that answers every run with one line, and can be told to end waiting on the person. */
class TestAgent {
  agentId = "merchant";
  threadId = "";
  messages: Message[] = [];
  state: Record<string, unknown> = {};
  inputs: RunAgentInput[] = [];
  constructor(private readonly ending: () => Record<string, unknown> = () => ({ type: "success" })) {}
  setMessages(messages: Message[]) {
    this.messages = messages;
  }
  setState(state: Record<string, unknown>) {
    this.state = state;
  }
  async runAgent(input: RunAgentInput, subscriber?: { onEvent?: (p: { event: BaseEvent }) => void }) {
    this.inputs.push(input);
    const id = `a-${input.runId}`;
    const send = (event: Record<string, unknown>) => subscriber?.onEvent?.({ event: event as unknown as BaseEvent });
    send({ type: EventType.RUN_STARTED, threadId: input.threadId, runId: input.runId });
    send({ type: EventType.TEXT_MESSAGE_START, messageId: id, role: "assistant" });
    send({ type: EventType.TEXT_MESSAGE_CONTENT, messageId: id, delta: "ok" });
    send({ type: EventType.TEXT_MESSAGE_END, messageId: id });
    send({ type: EventType.RUN_FINISHED, threadId: input.threadId, runId: input.runId, outcome: this.ending() });
    this.messages = [...(input.messages ?? []), { id, role: "assistant", content: "ok" } as Message];
    return {};
  }
  abortRun() {}
}

const event = (id: string, title = `Task ${id} finished`): KabooEvent => ({ id, kind: "task.finished", title, body: `details of ${id}`, status: "passed" });

function setup(options: Partial<KabooRunnerOptions> = {}, maxInARow = 3) {
  const store = new InMemoryThreadStore();
  const inbox = new InMemoryThreadInbox();
  const automaticAgents: TestAgent[] = [];
  const ends: string[] = [];
  const starts: Array<{ runId: string; automatic: boolean }> = [];
  const runner = new KabooAgentRunner(store, {
    inbox,
    automatic: {
      agent: () => {
        const agent = new TestAgent();
        automaticAgents.push(agent);
        return agent as never;
      },
      maxInARow,
    },
    onRunEnd: (end) => void ends.push(end.runId),
    onRunStarted: (start) => void starts.push({ runId: start.runId, automatic: start.automatic }),
    ...options,
  });
  /** A run from the browser: a new message from the person, or (with `resume`) only an answer to what's open. */
  const personRun = async (threadId: string, text: string, agent = new TestAgent(), extra: Partial<RunAgentInput> = {}) => {
    const stored = (await store.readMessages(threadId)) ?? [];
    const messages = extra.resume ? stored : [...stored, { id: `u-${text}`, role: "user", content: text } as Message];
    agent.setMessages(messages);
    const input = { threadId, runId: `r-${text}`, messages, state: {}, tools: [{ name: "ask_user", description: "Ask", parameters: {} }], context: [{ description: "page", value: "/designs" }], forwardedProps: {}, ...extra } as RunAgentInput;
    const events = await firstValueFrom(runner.run({ threadId, agent: agent as never, input }).pipe(toArray()));
    return { agent, events };
  };
  return { store, inbox, runner, automaticAgents, ends, starts, personRun };
}

describe("runs started by events", () => {
  it("an event for a free thread starts one run that opens with it, marked as events; a repeat adds nothing", async () => {
    const { runner, store, automaticAgents, starts, personRun } = setup();
    await personRun("t1", "make the hero bigger");
    expect(await runner.deliver("t1", event("7", "Checks passed for draft 3"))).toBe(true);
    await vi.waitFor(() => expect(automaticAgents[0]?.inputs).toHaveLength(1));
    expect(await runner.deliver("t1", event("7"))).toBe(false);
    const input = automaticAgents[0].inputs[0];
    const opening = input.messages.at(-1)!;
    expect(opening.id).toMatch(/^event:/);
    expect(opening.role).toBe("user");
    expect(String(opening.content)).toContain("from the system, not from the person");
    expect(String(opening.content)).toContain("Checks passed for draft 3");
    // The browser's tools and context from the person's last run come along.
    expect(input.tools.map((tool) => tool.name)).toEqual(["ask_user"]);
    expect(input.context).toEqual([{ description: "page", value: "/designs" }]);
    await vi.waitFor(async () => {
      const stored = await store.readEvents("t1");
      const metas = stored.filter((e) => e.type === EventType.CUSTOM && (e as { name?: string }).name === MESSAGE_META_EVENT) as unknown as Array<{ value: { role: string; events?: KabooEvent[] } }>;
      expect(metas.find((meta) => meta.value.role === "event")?.value.events?.map((e) => e.id)).toEqual(["7"]);
    });
    expect(starts.map((start) => start.automatic)).toEqual([false, true]);
    expect(automaticAgents).toHaveLength(1);
  });

  it("events that arrive during a run wait for it, then start one run together", async () => {
    const { runner, inbox, automaticAgents, personRun } = setup();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    let entered = false;
    class SlowAgent extends TestAgent {
      async runAgent(input: RunAgentInput, subscriber?: { onEvent?: (p: { event: BaseEvent }) => void }) {
        entered = true;
        await gate;
        return super.runAgent(input, subscriber);
      }
    }
    void inbox;
    const running = personRun("t1", "three options", new SlowAgent());
    // The person's run has started (and taken what was waiting then); these arrive while it runs.
    await vi.waitFor(() => expect(entered).toBe(true));
    await runner.deliver("t1", event("7"));
    await runner.deliver("t1", event("8"));
    expect(automaticAgents).toHaveLength(0);
    release();
    await running;
    await vi.waitFor(() => expect(automaticAgents[0]?.inputs).toHaveLength(1));
    const opening = String(automaticAgents[0].inputs[0].messages.at(-1)!.content);
    expect(opening).toContain("Task 7 finished");
    expect(opening).toContain("Task 8 finished");
    expect(automaticAgents).toHaveLength(1);
  });

  it("while the last run waits on the person, events wait; answering lets them start the next run", async () => {
    const { runner, automaticAgents, personRun } = setup();
    await personRun("t1", "publish it", new TestAgent(() => ({ type: "interrupt", interrupts: [{ id: "i1", reason: "approval" }] })));
    await runner.deliver("t1", event("7"));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(automaticAgents).toHaveLength(0);
    await personRun("t1", "answer", new TestAgent(), { resume: [{ interruptId: "i1", status: "resolved", payload: { approved: true } }] } as never);
    await vi.waitFor(() => expect(automaticAgents[0]?.inputs).toHaveLength(1));
    expect(String(automaticAgents[0].inputs[0].messages.at(-1)!.content)).toContain("Task 7 finished");
  });

  it("a question left unanswered (a browser tool) also holds events", async () => {
    const { runner, automaticAgents, personRun } = setup();
    await personRun("t1", "ask me", new TestAgent(() => ({ type: "success", pendingToolCallIds: ["q1"] })));
    await runner.deliver("t1", event("7"));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(automaticAgents).toHaveLength(0);
  });

  it("a person's message takes waiting events with it, as context, so no run follows", async () => {
    const { runner, store, automaticAgents, personRun } = setup({}, 0);
    await personRun("t1", "hello");
    await runner.deliver("t1", event("7", "Checks passed for draft 3"));
    const { agent } = await personRun("t1", "how is it looking");
    const context = agent.inputs[0].context;
    expect(context.at(-1)?.description).toContain("Background results");
    expect(context.at(-1)?.value).toContain("Checks passed for draft 3");
    const stored = await store.readEvents("t1");
    const delivered = stored.find((e) => e.type === EventType.CUSTOM && (e as { name?: string }).name === EVENTS_DELIVERED_EVENT) as { value: { messageId: string; events: KabooEvent[] } } | undefined;
    expect(delivered?.value).toMatchObject({ messageId: "u-how is it looking", events: [{ id: "7" }] });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(automaticAgents).toHaveLength(0);
  });

  it("after the limit of runs in a row, events wait for the person", async () => {
    const { runner, inbox, automaticAgents, personRun } = setup({}, 2);
    await personRun("t1", "go");
    for (const id of ["1", "2"]) {
      await runner.deliver("t1", event(id));
      await vi.waitFor(async () => expect((await inbox.state("t1")).automaticInARow).toBe(Number(id)));
      await vi.waitFor(() => expect(automaticAgents[Number(id) - 1]?.inputs).toHaveLength(1));
    }
    await new Promise((resolve) => setTimeout(resolve, 20));
    await runner.deliver("t1", event("3"));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(automaticAgents).toHaveLength(2);
    const { agent } = await personRun("t1", "what happened");
    expect(agent.inputs[0].context.at(-1)?.value).toContain("Task 3 finished");
    expect((await inbox.state("t1")).automaticInARow).toBe(0);
  });

  it("an event-started run that can't start holds its events for the person, without trying again", async () => {
    let enrichCalls = 0;
    const { runner, inbox, personRun } = setup({
      enrich: async (context) => {
        enrichCalls++;
        if (context.automatic) throw new Error("No session to continue");
        return {};
      },
    });
    await personRun("t1", "go");
    await runner.deliver("t1", event("7"));
    await vi.waitFor(async () => expect(await inbox.pendingThreads()).toEqual([]));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(enrichCalls).toBe(2);
    const { agent } = await personRun("t1", "hi again");
    expect(agent.inputs[0].context.at(-1)?.value).toContain("Task 7 finished");
  });

  it("events for a thread that never had a conversation don't start one; the person's first message takes them", async () => {
    const { runner, inbox, automaticAgents, personRun } = setup();
    await runner.deliver("fresh", event("9", "Something finished"));
    await vi.waitFor(async () => expect(await inbox.pendingThreads()).toEqual([]));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(automaticAgents).toHaveLength(0);
    const { agent } = await personRun("fresh", "hello");
    expect(agent.inputs[0].context.at(-1)?.value).toContain("Something finished");
  });

  it("the host's enrichment adds context to every run, and knows which runs events started", async () => {
    const seen: Array<{ automatic?: boolean; events?: string[] }> = [];
    const { runner, automaticAgents, personRun } = setup({
      enrich: async (context) => {
        seen.push({ automatic: context.automatic, events: context.events?.map((e) => e.id) });
        return { context: [{ description: "Background tasks running", value: "task 8" }] };
      },
    });
    const { agent } = await personRun("t1", "go");
    expect(agent.inputs[0].context.at(-1)).toEqual({ description: "Background tasks running", value: "task 8" });
    await runner.deliver("t1", event("7"));
    await vi.waitFor(() => expect(automaticAgents[0]?.inputs).toHaveLength(1));
    expect(automaticAgents[0].inputs[0].context.at(-1)).toEqual({ description: "Background tasks running", value: "task 8" });
    expect(seen).toEqual([{ automatic: undefined, events: undefined }, { automatic: true, events: ["7"] }]);
  });
});
