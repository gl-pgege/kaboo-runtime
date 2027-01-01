[**@pgege/kaboo-runtime**](../README.md)

***

# Interface: ToolGrant

Defined in: [src/approvals.ts:27](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L27)

A remembered approval: calls of `tool` about `subject` run without asking,
in one conversation (`threadId`) or in all of the owner's conversations with
the agent (`threadId: null`).

## Properties

### agentId

> **agentId**: `string`

Defined in: [src/approvals.ts:33](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L33)

The CopilotKit agent it applies to.

***

### createdAt

> **createdAt**: `number`

Defined in: [src/approvals.ts:43](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L43)

When it was granted, epoch milliseconds.

***

### id

> **id**: `string`

Defined in: [src/approvals.ts:29](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L29)

Store-assigned id, used to revoke the grant.

***

### label

> **label**: `string`

Defined in: [src/approvals.ts:41](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L41)

Human label for the subject.

***

### ownerId

> **ownerId**: `string`

Defined in: [src/approvals.ts:31](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L31)

The person who granted it.

***

### subject

> **subject**: `string`

Defined in: [src/approvals.ts:39](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L39)

The subject key the decision covers.

***

### threadId

> **threadId**: `string` \| `null`

Defined in: [src/approvals.ts:35](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L35)

The conversation it applies to, or `null` for every conversation ("always").

***

### tool

> **tool**: `string`

Defined in: [src/approvals.ts:37](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L37)

The gated tool's name, as the agent calls it.
