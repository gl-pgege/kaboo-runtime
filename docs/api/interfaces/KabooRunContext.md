[**@pgege/kaboo-runtime**](../README.md)

***

# Interface: KabooRunContext

Defined in: [src/approvals.ts:111](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L111)

Everything a run's hooks know about the run.

## Properties

### agentId

> **agentId**: `string`

Defined in: [src/approvals.ts:115](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L115)

The CopilotKit agent running.

***

### automatic?

> `optional` **automatic?**: `boolean`

Defined in: [src/approvals.ts:121](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L121)

The run was started by events, not by a client: there is no browser request behind it.

***

### events?

> `optional` **events?**: [`KabooEvent`](KabooEvent.md)[]

Defined in: [src/approvals.ts:123](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L123)

Events this run delivers: the ones that started it, or those a person's message takes with it.

***

### input

> **input**: `RunAgentInput`

Defined in: [src/approvals.ts:119](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L119)

The run's input as the client sent it (for a run started by events, as the runner built it).

***

### ownerId

> **ownerId**: `string` \| `null`

Defined in: [src/approvals.ts:117](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L117)

The thread's owner (from `accessPolicy.ownerOf`), or `null` when unknown.

***

### threadId

> **threadId**: `string`

Defined in: [src/approvals.ts:113](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L113)

The conversation.
