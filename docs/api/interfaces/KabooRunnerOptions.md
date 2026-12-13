[**@pgege/kaboo-runtime**](../README.md)

***

# Interface: KabooRunnerOptions

Defined in: [src/runner.ts:311](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L311)

Options for [KabooAgentRunner](../classes/KabooAgentRunner.md) / [createKabooRunner](../functions/createKabooRunner.md).

## Properties

### accessPolicy?

> `optional` **accessPolicy?**: [`KabooAccessPolicy`](KabooAccessPolicy.md)

Defined in: [src/runner.ts:315](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L315)

Ownership hooks — see [KabooAccessPolicy](KabooAccessPolicy.md).

***

### approvals?

> `optional` **approvals?**: [`KabooApprovalOptions`](KabooApprovalOptions.md)

Defined in: [src/runner.ts:323](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L323)

Remembered tool approvals — see [KabooApprovalOptions](KabooApprovalOptions.md).

***

### compactDelayMs?

> `optional` **compactDelayMs?**: `number`

Defined in: [src/runner.ts:362](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L362)

How long after a run ends, in milliseconds, its events are compacted. With
a [feed](#feed) this defaults to 15 seconds, so
an instance following the run reads its last events before compaction
rewrites them; without one, compaction starts at once.

***

### enrich?

> `optional` **enrich?**: (`context`) => [`KabooEnrichment`](KabooEnrichment.md) \| `Promise`\<[`KabooEnrichment`](KabooEnrichment.md)\>

Defined in: [src/runner.ts:321](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L321)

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

Defined in: [src/runner.ts:348](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L348)

Share runs with other instances of the runner that use the same store, so
the host can run several of them behind a load balancer: any instance can
stream, report and stop a run another instance holds, and two instances
never run one thread at once. Without it, a run is visible only on the
instance running it. See [ThreadFeed](ThreadFeed.md).

***

### heartbeatMs?

> `optional` **heartbeatMs?**: `number`

Defined in: [src/runner.ts:355](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L355)

How often, in milliseconds, this instance renews its claims on the threads
it is running. Defaults to 5 seconds. Only used with a [feed](#feed).

***

### instanceId?

> `optional` **instanceId?**: `string`

Defined in: [src/runner.ts:350](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L350)

This instance's id in the feed. Defaults to a random id per runner.

***

### maxCachedThreads?

> `optional` **maxCachedThreads?**: `number`

Defined in: [src/runner.ts:340](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L340)

How many idle threads keep their messages and state in memory; the least
recently used beyond it are dropped and read from the store again when a
run or connect needs them. Unlimited by default.

***

### onRunEnd?

> `optional` **onRunEnd?**: (`end`) => `void` \| `Promise`\<`void`\>

Defined in: [src/runner.ts:334](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L334)

Called once a run has ended, however it ended, when the agent is done
rather than when the client's stream closes. Errors are reported to
[KabooRunnerOptions.onStoreError](#onstoreerror) and never reach the run.

#### Parameters

##### end

[`KabooRunEnd`](KabooRunEnd.md)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onStoreError?

> `optional` **onStoreError?**: (`error`, `context`) => `void`

Defined in: [src/runner.ts:313](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L313)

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

Defined in: [src/runner.ts:328](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L328)

Which state keys the server owns. Defaults to [DEFAULT\_STATE\_KEYS](../variables/DEFAULT_STATE_KEYS.md):
kaboo-workflows' sessions hidden, its workspace visible.
