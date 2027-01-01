[**@pgege/kaboo-runtime**](../README.md)

***

# Class: InMemoryThreadInbox

Defined in: [src/stores/memory-inbox.ts:12](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/memory-inbox.ts#L12)

A [ThreadInbox](../interfaces/ThreadInbox.md) for one process (tests, a single instance): nothing survives a restart.

## Implements

- [`ThreadInbox`](../interfaces/ThreadInbox.md)

## Constructors

### Constructor

> **new InMemoryThreadInbox**(): `InMemoryThreadInbox`

#### Returns

`InMemoryThreadInbox`

## Methods

### add()

> **add**(`threadId`, `event`): `Promise`\<`boolean`\>

Defined in: [src/stores/memory-inbox.ts:17](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/memory-inbox.ts#L17)

Add an event for a thread; `false` when an event with its id was already added.

#### Parameters

##### threadId

`string`

##### event

[`KabooEvent`](../interfaces/KabooEvent.md)

#### Returns

`Promise`\<`boolean`\>

#### Implementation of

[`ThreadInbox`](../interfaces/ThreadInbox.md).[`add`](../interfaces/ThreadInbox.md#add)

***

### automaticStarted()

> **automaticStarted**(`threadId`): `Promise`\<`void`\>

Defined in: [src/stores/memory-inbox.ts:54](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/memory-inbox.ts#L54)

An event-started run began.

#### Parameters

##### threadId

`string`

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`ThreadInbox`](../interfaces/ThreadInbox.md).[`automaticStarted`](../interfaces/ThreadInbox.md#automaticstarted)

***

### pendingThreads()

> **pendingThreads**(): `Promise`\<`string`[]\>

Defined in: [src/stores/memory-inbox.ts:42](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/memory-inbox.ts#L42)

Threads with pending events (after a restart, or a lost notification).

#### Returns

`Promise`\<`string`[]\>

#### Implementation of

[`ThreadInbox`](../interfaces/ThreadInbox.md).[`pendingThreads`](../interfaces/ThreadInbox.md#pendingthreads)

***

### personSpoke()

> **personSpoke**(`threadId`): `Promise`\<`void`\>

Defined in: [src/stores/memory-inbox.ts:59](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/memory-inbox.ts#L59)

The person wrote (or answered): event-started runs count from zero again.

#### Parameters

##### threadId

`string`

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`ThreadInbox`](../interfaces/ThreadInbox.md).[`personSpoke`](../interfaces/ThreadInbox.md#personspoke)

***

### runEnded()

> **runEnded**(`threadId`, `end`): `Promise`\<`void`\>

Defined in: [src/stores/memory-inbox.ts:50](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/memory-inbox.ts#L50)

Record how a run ended: whether it waits on the person.

#### Parameters

##### threadId

`string`

##### end

###### waiting

`boolean`

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`ThreadInbox`](../interfaces/ThreadInbox.md).[`runEnded`](../interfaces/ThreadInbox.md#runended)

***

### settle()

> **settle**(`runId`, `to`): `Promise`\<`void`\>

Defined in: [src/stores/memory-inbox.ts:34](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/memory-inbox.ts#L34)

What became of a run's events: delivered, back to pending (the run never started), or held for the person.

#### Parameters

##### runId

`string`

##### to

`"pending"` \| `"delivered"` \| `"held"`

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`ThreadInbox`](../interfaces/ThreadInbox.md).[`settle`](../interfaces/ThreadInbox.md#settle)

***

### state()

> **state**(`threadId`): `Promise`\<[`InboxThreadState`](../interfaces/InboxThreadState.md)\>

Defined in: [src/stores/memory-inbox.ts:46](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/memory-inbox.ts#L46)

Where the thread stands: waiting on the person, and runs started by events since they last wrote.

#### Parameters

##### threadId

`string`

#### Returns

`Promise`\<[`InboxThreadState`](../interfaces/InboxThreadState.md)\>

#### Implementation of

[`ThreadInbox`](../interfaces/ThreadInbox.md).[`state`](../interfaces/ThreadInbox.md#state)

***

### take()

> **take**(`threadId`, `runId`, `from`): `Promise`\<[`KabooEvent`](../interfaces/KabooEvent.md)[]\>

Defined in: [src/stores/memory-inbox.ts:23](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/memory-inbox.ts#L23)

Take the thread's events in these states for a run, oldest first, so no other run takes them.

#### Parameters

##### threadId

`string`

##### runId

`string`

##### from

(`"pending"` \| `"held"`)[]

#### Returns

`Promise`\<[`KabooEvent`](../interfaces/KabooEvent.md)[]\>

#### Implementation of

[`ThreadInbox`](../interfaces/ThreadInbox.md).[`take`](../interfaces/ThreadInbox.md#take)
