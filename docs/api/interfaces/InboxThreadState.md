[**@pgege/kaboo-runtime**](../README.md)

***

# Interface: InboxThreadState

Defined in: [src/inbox.ts:24](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/inbox.ts#L24)

A thread's place in the inbox's rules.

## Properties

### automaticInARow

> **automaticInARow**: `number`

Defined in: [src/inbox.ts:28](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/inbox.ts#L28)

Runs started by events since the person last wrote.

***

### waiting

> **waiting**: `boolean`

Defined in: [src/inbox.ts:26](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/inbox.ts#L26)

The last run ended waiting on the person (an approval, a question): nothing starts until they answer.
