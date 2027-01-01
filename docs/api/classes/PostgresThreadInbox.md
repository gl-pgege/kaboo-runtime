[**@pgege/kaboo-runtime**](../README.md)

***

# Class: PostgresThreadInbox

Defined in: [src/stores/postgres-inbox.ts:18](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-inbox.ts#L18)

[ThreadInbox](../interfaces/ThreadInbox.md) on Postgres, beside the thread store's tables. Events are taken with `FOR UPDATE SKIP LOCKED`,
so several runner instances never take the same one, and an event's id is its primary key, so a producer that
delivers again (after a crash, say) adds it once. Producers in other services may write here too: an insert into
`kaboo_thread_inbox` and a `pg_notify` on the feed's channel is a delivery (see [PostgresThreadInbox.add](#add)).

## Implements

- [`ThreadInbox`](../interfaces/ThreadInbox.md)

## Constructors

### Constructor

> **new PostgresThreadInbox**(`options`): `PostgresThreadInbox`

Defined in: [src/stores/postgres-inbox.ts:23](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-inbox.ts#L23)

#### Parameters

##### options

[`PostgresThreadInboxOptions`](../interfaces/PostgresThreadInboxOptions.md)

#### Returns

`PostgresThreadInbox`

## Methods

### add()

> **add**(`threadId`, `event`): `Promise`\<`boolean`\>

Defined in: [src/stores/postgres-inbox.ts:75](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-inbox.ts#L75)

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

Defined in: [src/stores/postgres-inbox.ts:132](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-inbox.ts#L132)

An event-started run began.

#### Parameters

##### threadId

`string`

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`ThreadInbox`](../interfaces/ThreadInbox.md).[`automaticStarted`](../interfaces/ThreadInbox.md#automaticstarted)

***

### migrate()

> **migrate**(): `Promise`\<`void`\>

Defined in: [src/stores/postgres-inbox.ts:39](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-inbox.ts#L39)

Creates the tables (idempotent). Called before first use; hosts that migrate ahead of time may call it.

#### Returns

`Promise`\<`void`\>

***

### pendingThreads()

> **pendingThreads**(): `Promise`\<`string`[]\>

Defined in: [src/stores/postgres-inbox.ts:108](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-inbox.ts#L108)

Threads with pending events (after a restart, or a lost notification).

#### Returns

`Promise`\<`string`[]\>

#### Implementation of

[`ThreadInbox`](../interfaces/ThreadInbox.md).[`pendingThreads`](../interfaces/ThreadInbox.md#pendingthreads)

***

### personSpoke()

> **personSpoke**(`threadId`): `Promise`\<`void`\>

Defined in: [src/stores/postgres-inbox.ts:141](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-inbox.ts#L141)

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

Defined in: [src/stores/postgres-inbox.ts:123](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-inbox.ts#L123)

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

Defined in: [src/stores/postgres-inbox.ts:99](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-inbox.ts#L99)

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

Defined in: [src/stores/postgres-inbox.ts:114](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-inbox.ts#L114)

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

Defined in: [src/stores/postgres-inbox.ts:84](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-inbox.ts#L84)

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
