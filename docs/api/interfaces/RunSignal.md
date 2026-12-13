[**@pgege/kaboo-runtime**](../README.md)

***

# Interface: RunSignal

Defined in: [src/feed.ts:7](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L7)

A run starting, ending or being asked to stop, as one runner instance tells
the others through a [ThreadFeed](ThreadFeed.md).

## Properties

### agentId?

> `optional` **agentId?**: `string`

Defined in: [src/feed.ts:17](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L17)

The agent running, on `start`.

***

### instanceId

> **instanceId**: `string`

Defined in: [src/feed.ts:15](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L15)

The instance that sent the signal.

***

### kind

> **kind**: `"start"` \| `"end"` \| `"stop"`

Defined in: [src/feed.ts:9](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L9)

`start` and `end` bound a run; `stop` asks the instance running it to stop it.

***

### runId

> **runId**: `string`

Defined in: [src/feed.ts:13](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L13)

The run's id.

***

### threadId

> **threadId**: `string`

Defined in: [src/feed.ts:11](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/feed.ts#L11)

The thread the run belongs to.
