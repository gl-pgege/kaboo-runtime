[**@pgege/kaboo-runtime**](../README.md)

***

# Interface: ThreadInbox

Defined in: [src/inbox.ts:38](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/inbox.ts#L38)

Each thread's events, waiting to be delivered to the agent. Taking events is atomic, so of several runner instances
exactly one delivers each event, and an event taken for a run that didn't start goes back.

`kaboo-runtime` ships [PostgresThreadInbox](../classes/PostgresThreadInbox.md) (it pairs with `PostgresThreadStore` and `PostgresThreadFeed`)
and [InMemoryThreadInbox](../classes/InMemoryThreadInbox.md) for one process.

## Methods

### add()

> **add**(`threadId`, `event`): `Promise`\<`boolean`\>

Defined in: [src/inbox.ts:40](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/inbox.ts#L40)

Add an event for a thread; `false` when an event with its id was already added.

#### Parameters

##### threadId

`string`

##### event

[`KabooEvent`](KabooEvent.md)

#### Returns

`Promise`\<`boolean`\>

***

### automaticStarted()

> **automaticStarted**(`threadId`): `Promise`\<`void`\>

Defined in: [src/inbox.ts:52](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/inbox.ts#L52)

An event-started run began.

#### Parameters

##### threadId

`string`

#### Returns

`Promise`\<`void`\>

***

### pendingThreads()

> **pendingThreads**(): `Promise`\<`string`[]\>

Defined in: [src/inbox.ts:46](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/inbox.ts#L46)

Threads with pending events (after a restart, or a lost notification).

#### Returns

`Promise`\<`string`[]\>

***

### personSpoke()

> **personSpoke**(`threadId`): `Promise`\<`void`\>

Defined in: [src/inbox.ts:54](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/inbox.ts#L54)

The person wrote (or answered): event-started runs count from zero again.

#### Parameters

##### threadId

`string`

#### Returns

`Promise`\<`void`\>

***

### runEnded()

> **runEnded**(`threadId`, `end`): `Promise`\<`void`\>

Defined in: [src/inbox.ts:50](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/inbox.ts#L50)

Record how a run ended: whether it waits on the person.

#### Parameters

##### threadId

`string`

##### end

###### waiting

`boolean`

#### Returns

`Promise`\<`void`\>

***

### settle()

> **settle**(`runId`, `to`): `Promise`\<`void`\>

Defined in: [src/inbox.ts:44](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/inbox.ts#L44)

What became of a run's events: delivered, back to pending (the run never started), or held for the person.

#### Parameters

##### runId

`string`

##### to

`"pending"` \| `"delivered"` \| `"held"`

#### Returns

`Promise`\<`void`\>

***

### state()

> **state**(`threadId`): `Promise`\<[`InboxThreadState`](InboxThreadState.md)\>

Defined in: [src/inbox.ts:48](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/inbox.ts#L48)

Where the thread stands: waiting on the person, and runs started by events since they last wrote.

#### Parameters

##### threadId

`string`

#### Returns

`Promise`\<[`InboxThreadState`](InboxThreadState.md)\>

***

### take()

> **take**(`threadId`, `runId`, `from`): `Promise`\<[`KabooEvent`](KabooEvent.md)[]\>

Defined in: [src/inbox.ts:42](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/inbox.ts#L42)

Take the thread's events in these states for a run, oldest first, so no other run takes them.

#### Parameters

##### threadId

`string`

##### runId

`string`

##### from

(`"pending"` \| `"held"`)[]

#### Returns

`Promise`\<[`KabooEvent`](KabooEvent.md)[]\>
