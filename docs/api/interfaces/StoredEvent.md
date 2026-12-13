[**@pgege/kaboo-runtime**](../README.md)

***

# Interface: StoredEvent

Defined in: [src/feed.ts:21](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L21)

One stored event with its position in the thread's log.

## Properties

### event

> **event**: `BaseEvent`

Defined in: [src/feed.ts:25](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L25)

The event, as stored.

***

### seq

> **seq**: `number`

Defined in: [src/feed.ts:23](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L23)

Position in the log; grows with every append.
