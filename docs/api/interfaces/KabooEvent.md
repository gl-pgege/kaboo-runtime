[**@pgege/kaboo-runtime**](../README.md)

***

# Interface: KabooEvent

Defined in: [src/inbox.ts:5](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/inbox.ts#L5)

Something that happened while no one was talking to the agent, delivered to a thread so the agent can act on it:
a background task finishing, say. The host decides what its events are; the runner delivers each once.

## Properties

### body?

> `optional` **body?**: `string`

Defined in: [src/inbox.ts:13](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/inbox.ts#L13)

What the agent needs to act on it (the failing check's message, the preview's address).

***

### data?

> `optional` **data?**: `Record`\<`string`, `unknown`\>

Defined in: [src/inbox.ts:17](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/inbox.ts#L17)

Anything else the host wants to show with it (a task number, a link).

***

### id

> **id**: `string`

Defined in: [src/inbox.ts:7](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/inbox.ts#L7)

Unique per event: delivering the same id twice adds it once.

***

### kind

> **kind**: `string`

Defined in: [src/inbox.ts:9](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/inbox.ts#L9)

What kind of thing happened, for the host's own use (`task.finished`).

***

### status?

> `optional` **status?**: `"passed"` \| `"failed"` \| `"couldnt"` \| `"stopped"`

Defined in: [src/inbox.ts:15](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/inbox.ts#L15)

How it went, for the chat's icon.

***

### title

> **title**: `string`

Defined in: [src/inbox.ts:11](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/inbox.ts#L11)

One line for the person and the agent ("Checks passed for draft 3").
