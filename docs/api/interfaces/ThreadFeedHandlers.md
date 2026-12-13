[**@pgege/kaboo-runtime**](../README.md)

***

# Interface: ThreadFeedHandlers

Defined in: [src/feed.ts:37](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L37)

What a [ThreadFeed](ThreadFeed.md) calls when another instance publishes.

## Methods

### onAppend()

> **onAppend**(`threadId`): `void`

Defined in: [src/feed.ts:39](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L39)

New events were stored for a thread.

#### Parameters

##### threadId

`string`

#### Returns

`void`

***

### onResync()

> **onResync**(): `void`

Defined in: [src/feed.ts:43](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L43)

The feed reconnected and may have missed signals: re-read what matters.

#### Returns

`void`

***

### onRun()

> **onRun**(`signal`): `void`

Defined in: [src/feed.ts:41](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L41)

A run started, ended or was asked to stop.

#### Parameters

##### signal

[`RunSignal`](RunSignal.md)

#### Returns

`void`
