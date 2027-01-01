[**@pgege/kaboo-runtime**](../README.md)

***

# Interface: MessageMeta

Defined in: [src/runner.ts:50](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L50)

Payload of a [MESSAGE\_META\_EVENT](../variables/MESSAGE_META_EVENT.md) `CUSTOM` event.

## Properties

### createdAt

> **createdAt**: `number`

Defined in: [src/runner.ts:61](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L61)

Wall-clock time the run accepted the message, epoch milliseconds.

***

### events?

> `optional` **events?**: [`KabooEvent`](KabooEvent.md)[]

Defined in: [src/runner.ts:59](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L59)

The events an `"event"` message delivers.

***

### messageId

> **messageId**: `string`

Defined in: [src/runner.ts:52](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L52)

Id of the input message this metadata describes.

***

### references?

> `optional` **references?**: `unknown`[]

Defined in: [src/runner.ts:66](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L66)

The `state.kaboo_references` the message was sent with, attached to the
newest user message of the run. Absent when none were staged.

***

### role

> **role**: `string`

Defined in: [src/runner.ts:57](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L57)

Role of that message: `"user"` for the person's, `"event"` for the message a run started by events opens with
(a user-role message to the agent, but not from the person).
