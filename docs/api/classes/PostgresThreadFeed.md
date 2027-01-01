[**@pgege/kaboo-runtime**](../README.md)

***

# Class: PostgresThreadFeed

Defined in: [src/stores/postgres-feed.ts:52](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-feed.ts#L52)

[ThreadFeed](../interfaces/ThreadFeed.md) over Postgres: claims live in `kaboo_thread_runs`, and
instances tell each other about appends and runs with `NOTIFY`. A
notification only says that something changed; the events themselves are
read from `kaboo_thread_events`, so a missed notification loses nothing that
a re-read does not recover.

Listening holds one connection open for the life of the feed. Connect it
directly or through a session-mode pooler: a transaction-mode pooler does
not deliver notifications.

## Example

```ts
import { createKabooRunner, PostgresThreadFeed, PostgresThreadStore } from "@pgege/kaboo-runtime";

const dsn = process.env.DATABASE_URL;
const runner = createKabooRunner(new PostgresThreadStore({ dsn }), {
  feed: new PostgresThreadFeed({ dsn }),
});
```

## Implements

- [`ThreadFeed`](../interfaces/ThreadFeed.md)

## Constructors

### Constructor

> **new PostgresThreadFeed**(`options`): `PostgresThreadFeed`

Defined in: [src/stores/postgres-feed.ts:65](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-feed.ts#L65)

#### Parameters

##### options

[`PostgresThreadFeedOptions`](../interfaces/PostgresThreadFeedOptions.md)

#### Returns

`PostgresThreadFeed`

## Methods

### claimRun()

> **claimRun**(`threadId`, `runId`, `instanceId`): `Promise`\<`boolean`\>

Defined in: [src/stores/postgres-feed.ts:197](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-feed.ts#L197)

Claim a thread for a run. Resolves `false` when another live claim holds
it; a lapsed claim is taken over.

#### Parameters

##### threadId

`string`

##### runId

`string`

##### instanceId

`string`

#### Returns

`Promise`\<`boolean`\>

#### Implementation of

[`ThreadFeed`](../interfaces/ThreadFeed.md).[`claimRun`](../interfaces/ThreadFeed.md#claimrun)

***

### close()

> **close**(): `Promise`\<`void`\>

Defined in: [src/stores/postgres-feed.ts:247](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-feed.ts#L247)

Stop listening and release the feed's connection.

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`ThreadFeed`](../interfaces/ThreadFeed.md).[`close`](../interfaces/ThreadFeed.md#close)

***

### heartbeat()

> **heartbeat**(`instanceId`, `threadIds`): `Promise`\<`void`\>

Defined in: [src/stores/postgres-feed.ts:219](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-feed.ts#L219)

Keep this instance's claims on these threads alive.

#### Parameters

##### instanceId

`string`

##### threadIds

`string`[]

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`ThreadFeed`](../interfaces/ThreadFeed.md).[`heartbeat`](../interfaces/ThreadFeed.md#heartbeat)

***

### listen()

> **listen**(`handlers`): `Promise`\<`void`\>

Defined in: [src/stores/postgres-feed.ts:119](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-feed.ts#L119)

Start receiving other instances' signals. Called once per runner.

#### Parameters

##### handlers

[`ThreadFeedHandlers`](../interfaces/ThreadFeedHandlers.md)

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`ThreadFeed`](../interfaces/ThreadFeed.md).[`listen`](../interfaces/ThreadFeed.md#listen)

***

### liveRun()

> **liveRun**(`threadId`): `Promise`\<[`LiveRun`](../interfaces/LiveRun.md) \| `null`\>

Defined in: [src/stores/postgres-feed.ts:228](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-feed.ts#L228)

The live claim on a thread, or `null` when it is not running anywhere.

#### Parameters

##### threadId

`string`

#### Returns

`Promise`\<[`LiveRun`](../interfaces/LiveRun.md) \| `null`\>

#### Implementation of

[`ThreadFeed`](../interfaces/ThreadFeed.md).[`liveRun`](../interfaces/ThreadFeed.md#liverun)

***

### publishAppend()

> **publishAppend**(`threadId`, `instanceId`): `Promise`\<`void`\>

Defined in: [src/stores/postgres-feed.ts:185](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-feed.ts#L185)

Announce that events were stored for a thread.

#### Parameters

##### threadId

`string`

##### instanceId

`string`

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`ThreadFeed`](../interfaces/ThreadFeed.md).[`publishAppend`](../interfaces/ThreadFeed.md#publishappend)

***

### publishInbox()

> **publishInbox**(`threadId`, `instanceId`): `Promise`\<`void`\>

Defined in: [src/stores/postgres-feed.ts:189](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-feed.ts#L189)

Announce that events were delivered to a thread's inbox.

#### Parameters

##### threadId

`string`

##### instanceId

`string`

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`ThreadFeed`](../interfaces/ThreadFeed.md).[`publishInbox`](../interfaces/ThreadFeed.md#publishinbox)

***

### publishRun()

> **publishRun**(`signal`): `Promise`\<`void`\>

Defined in: [src/stores/postgres-feed.ts:193](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-feed.ts#L193)

Announce a run starting, ending or being asked to stop.

#### Parameters

##### signal

[`RunSignal`](../interfaces/RunSignal.md)

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`ThreadFeed`](../interfaces/ThreadFeed.md).[`publishRun`](../interfaces/ThreadFeed.md#publishrun)

***

### readEventsAfter()

> **readEventsAfter**(`threadId`, `afterSeq`): `Promise`\<[`StoredEvent`](../interfaces/StoredEvent.md)[]\>

Defined in: [src/stores/postgres-feed.ts:238](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-feed.ts#L238)

The thread's stored events after `afterSeq`, in order.

#### Parameters

##### threadId

`string`

##### afterSeq

`number`

#### Returns

`Promise`\<[`StoredEvent`](../interfaces/StoredEvent.md)[]\>

#### Implementation of

[`ThreadFeed`](../interfaces/ThreadFeed.md).[`readEventsAfter`](../interfaces/ThreadFeed.md#readeventsafter)

***

### releaseRun()

> **releaseRun**(`threadId`, `runId`, `instanceId`): `Promise`\<`void`\>

Defined in: [src/stores/postgres-feed.ts:210](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-feed.ts#L210)

Give up a claim, if this instance still holds it for this run.

#### Parameters

##### threadId

`string`

##### runId

`string`

##### instanceId

`string`

#### Returns

`Promise`\<`void`\>

#### Implementation of

[`ThreadFeed`](../interfaces/ThreadFeed.md).[`releaseRun`](../interfaces/ThreadFeed.md#releaserun)
