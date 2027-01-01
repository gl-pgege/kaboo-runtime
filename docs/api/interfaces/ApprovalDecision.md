[**@pgege/kaboo-runtime**](../README.md)

***

# Interface: ApprovalDecision

Defined in: [src/approvals.ts:80](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L80)

A person's answer to one approval request, matched against what the agent
actually asked (`kaboo_sessions.approvals`), never against client claims.

## Properties

### decision

> **decision**: `"approved"` \| `"denied"` \| `"skipped"` \| `"expired"`

Defined in: [src/approvals.ts:93](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L93)

`approved`, `denied` (with an optional `reason`), `skipped` (the Skip
button or dismissing a card), or `expired` (answered after the deadline).

***

### input

> **input**: `unknown`

Defined in: [src/approvals.ts:99](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L99)

The input the call runs with: the agent's, or the person's edit.

***

### interruptId

> **interruptId**: `string`

Defined in: [src/approvals.ts:82](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L82)

The AG-UI interrupt id answered.

***

### reason?

> `optional` **reason?**: `string`

Defined in: [src/approvals.ts:97](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L97)

The person's reason for a denial.

***

### request?

> `optional` **request?**: `string`

Defined in: [src/approvals.ts:107](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L107)

The tool's own request id, when the tool asked for this approval itself
(a `kaboo_approval` reply). Read from the request the agent published,
never from the client. Forward the decision to that tool's service in
[KabooApprovalOptions.onDecision](KabooApprovalOptions.md#ondecision); the runner never saves it as a
grant, because the service remembers it.

***

### scope

> **scope**: [`ApprovalScope`](../type-aliases/ApprovalScope.md)

Defined in: [src/approvals.ts:95](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L95)

For an approval, how far it reaches; `once` otherwise.

***

### subject

> **subject**: [`ApprovalSubject`](ApprovalSubject.md)

Defined in: [src/approvals.ts:88](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L88)

What a remembered decision covers.

***

### tool

> **tool**: `string`

Defined in: [src/approvals.ts:86](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L86)

The gated tool.

***

### toolCallId

> **toolCallId**: `string` \| `null`

Defined in: [src/approvals.ts:84](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/approvals.ts#L84)

The tool call the request was raised for, when known.
