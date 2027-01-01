[**@pgege/kaboo-runtime**](../README.md)

***

# Interface: KabooRunnerOptions

Defined in: [src/runner.ts:369](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L369)

Options for [KabooAgentRunner](../classes/KabooAgentRunner.md) / [createKabooRunner](../functions/createKabooRunner.md).

## Properties

### accessPolicy?

> `optional` **accessPolicy?**: [`KabooAccessPolicy`](KabooAccessPolicy.md)

Defined in: [src/runner.ts:373](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L373)

Ownership hooks — see [KabooAccessPolicy](KabooAccessPolicy.md).

***

### approvals?

> `optional` **approvals?**: [`KabooApprovalOptions`](KabooApprovalOptions.md)

Defined in: [src/runner.ts:381](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L381)

Remembered tool approvals — see [KabooApprovalOptions](KabooApprovalOptions.md).

***

### automatic?

> `optional` **automatic?**: `object`

Defined in: [src/runner.ts:423](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L423)

How runs started by events are made. Needed with [KabooRunnerOptions.inbox](#inbox).

#### maxInARow?

> `optional` **maxInARow?**: `number`

Runs started by events in a row, since the person last wrote or answered, before events wait for the person
instead (they're delivered with the person's next message). Defaults to 3.

#### agent()

> **agent**(`threadId`, `agentId`): `AbstractAgent`

A fresh agent for the thread, as CopilotKit would hand one to `run` (clone the registered one).

##### Parameters

###### threadId

`string`

###### agentId

`string`

##### Returns

`AbstractAgent`

#### message()?

> `optional` **message**(`events`): `string`

The message the run opens with; by default [eventsMessage](../functions/eventsMessage.md).

##### Parameters

###### events

[`KabooEvent`](KabooEvent.md)[]

##### Returns

`string`

***

### compactDelayMs?

> `optional` **compactDelayMs?**: `number`

Defined in: [src/runner.ts:445](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L445)

How long after a run ends, in milliseconds, its events are compacted. With
a [feed](#feed) this defaults to 15 seconds, so
an instance following the run reads its last events before compaction
rewrites them; without one, compaction starts at once.

***

### enrich?

> `optional` **enrich?**: (`context`) => [`KabooEnrichment`](KabooEnrichment.md) \| `Promise`\<[`KabooEnrichment`](KabooEnrichment.md)\>

Defined in: [src/runner.ts:379](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L379)

Add what the host vouches for to a run — run-scoped credentials, the
tenant, a composed workflow, a server-owned state value. Awaited before
the run starts; if it throws, the run ends with an error.

#### Parameters

##### context

[`KabooRunContext`](KabooRunContext.md)

#### Returns

[`KabooEnrichment`](KabooEnrichment.md) \| `Promise`\<[`KabooEnrichment`](KabooEnrichment.md)\>

***

### feed?

> `optional` **feed?**: [`ThreadFeed`](ThreadFeed.md)

Defined in: [src/runner.ts:407](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L407)

Share runs with other instances of the runner that use the same store, so
the host can run several of them behind a load balancer: any instance can
stream, report and stop a run another instance holds, and two instances
never run one thread at once. Without it, a run is visible only on the
instance running it. See [ThreadFeed](ThreadFeed.md).

***

### heartbeatMs?

> `optional` **heartbeatMs?**: `number`

Defined in: [src/runner.ts:414](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L414)

How often, in milliseconds, this instance renews its claims on the threads
it is running. Defaults to 5 seconds. Only used with a [feed](#feed).

***

### inbox?

> `optional` **inbox?**: [`ThreadInbox`](ThreadInbox.md)

Defined in: [src/runner.ts:421](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L421)

Events for threads (a background task finishing, say) that start the agent's next run by themselves. With it,
[KabooAgentRunner.deliver](../classes/KabooAgentRunner.md#deliver) adds an event and, once the thread is free, a run starts that opens with a
message listing the events waiting (see [KabooRunnerOptions.automatic](#automatic)). Pair it with a
[feed](#feed) so any instance can start it.

***

### instanceId?

> `optional` **instanceId?**: `string`

Defined in: [src/runner.ts:409](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L409)

This instance's id in the feed. Defaults to a random id per runner.

***

### maxCachedThreads?

> `optional` **maxCachedThreads?**: `number`

Defined in: [src/runner.ts:399](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L399)

How many idle threads keep their messages and state in memory; the least
recently used beyond it are dropped and read from the store again when a
run or connect needs them. Unlimited by default.

***

### onRunEnd?

> `optional` **onRunEnd?**: (`end`) => `void` \| `Promise`\<`void`\>

Defined in: [src/runner.ts:393](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L393)

Called once a run has ended, however it ended, and awaited before the
client's stream closes: what it records is in place by the time the client
sees the run end. Keep it short, since the client waits on it. Errors are
reported to [KabooRunnerOptions.onStoreError](#onstoreerror) and never reach the run.

#### Parameters

##### end

[`KabooRunEnd`](KabooRunEnd.md)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onRunStarted?

> `optional` **onRunStarted?**: (`start`) => `void`

Defined in: [src/runner.ts:438](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L438)

A run began (after the thread was claimed), told so the host can bring an open chat along: a browser sitting
on an idle thread isn't streaming, and reconnecting shows the new run live.

#### Parameters

##### start

###### automatic

`boolean`

###### runId

`string`

###### threadId

`string`

#### Returns

`void`

***

### onStoreError?

> `optional` **onStoreError?**: (`error`, `context`) => `void`

Defined in: [src/runner.ts:371](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L371)

Called when a store write fails, so hosts can log/observe.

#### Parameters

##### error

`unknown`

##### context

###### op

`string`

###### threadId

`string`

#### Returns

`void`

***

### stateKeys?

> `optional` **stateKeys?**: [`KabooStateKeys`](KabooStateKeys.md)

Defined in: [src/runner.ts:386](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L386)

Which state keys the server owns. Defaults to [DEFAULT\_STATE\_KEYS](../variables/DEFAULT_STATE_KEYS.md):
kaboo-workflows' sessions hidden, its workspace visible.
