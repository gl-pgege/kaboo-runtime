[**@pgege/kaboo-runtime**](../README.md)

***

# Interface: ThreadFeed

Defined in: [src/feed.ts:61](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L61)

Lets several runner instances share one store, so that the instance a
client reaches does not have to be the one running the agent.

Each running thread is claimed by one instance, which keeps the claim alive
with heartbeats. Every instance can then tell whether a thread is running
anywhere, follow a run another instance holds by reading the log as it is
announced, and ask that instance to stop it. A claim whose heartbeats stop
(its instance crashed) lapses, and the thread can run again.

`kaboo-runtime` ships [PostgresThreadFeed](../classes/PostgresThreadFeed.md), which pairs with
`PostgresThreadStore`.

## Methods

### claimRun()

> **claimRun**(`threadId`, `runId`, `instanceId`): `Promise`\<`boolean`\>

Defined in: [src/feed.ts:74](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L74)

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

***

### close()

> **close**(): `Promise`\<`void`\>

Defined in: [src/feed.ts:84](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L84)

Stop listening and release the feed's connection.

#### Returns

`Promise`\<`void`\>

***

### heartbeat()

> **heartbeat**(`instanceId`, `threadIds`): `Promise`\<`void`\>

Defined in: [src/feed.ts:78](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L78)

Keep this instance's claims on these threads alive.

#### Parameters

##### instanceId

`string`

##### threadIds

`string`[]

#### Returns

`Promise`\<`void`\>

***

### listen()

> **listen**(`handlers`): `Promise`\<`void`\>

Defined in: [src/feed.ts:63](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L63)

Start receiving other instances' signals. Called once per runner.

#### Parameters

##### handlers

[`ThreadFeedHandlers`](ThreadFeedHandlers.md)

#### Returns

`Promise`\<`void`\>

***

### liveRun()

> **liveRun**(`threadId`): `Promise`\<[`LiveRun`](LiveRun.md) \| `null`\>

Defined in: [src/feed.ts:80](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L80)

The live claim on a thread, or `null` when it is not running anywhere.

#### Parameters

##### threadId

`string`

#### Returns

`Promise`\<[`LiveRun`](LiveRun.md) \| `null`\>

***

### publishAppend()

> **publishAppend**(`threadId`, `instanceId`): `Promise`\<`void`\>

Defined in: [src/feed.ts:65](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L65)

Announce that events were stored for a thread.

#### Parameters

##### threadId

`string`

##### instanceId

`string`

#### Returns

`Promise`\<`void`\>

***

### publishInbox()?

> `optional` **publishInbox**(`threadId`, `instanceId`): `Promise`\<`void`\>

Defined in: [src/feed.ts:69](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L69)

Announce that events were delivered to a thread's inbox.

#### Parameters

##### threadId

`string`

##### instanceId

`string`

#### Returns

`Promise`\<`void`\>

***

### publishRun()

> **publishRun**(`signal`): `Promise`\<`void`\>

Defined in: [src/feed.ts:67](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L67)

Announce a run starting, ending or being asked to stop.

#### Parameters

##### signal

[`RunSignal`](RunSignal.md)

#### Returns

`Promise`\<`void`\>

***

### readEventsAfter()

> **readEventsAfter**(`threadId`, `afterSeq`): `Promise`\<[`StoredEvent`](StoredEvent.md)[]\>

Defined in: [src/feed.ts:82](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L82)

The thread's stored events after `afterSeq`, in order.

#### Parameters

##### threadId

`string`

##### afterSeq

`number`

#### Returns

`Promise`\<[`StoredEvent`](StoredEvent.md)[]\>

***

### releaseRun()

> **releaseRun**(`threadId`, `runId`, `instanceId`): `Promise`\<`void`\>

Defined in: [src/feed.ts:76](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L76)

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
