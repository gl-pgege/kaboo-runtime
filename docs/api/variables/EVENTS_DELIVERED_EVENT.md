[**@pgege/kaboo-runtime**](../README.md)

***

# Variable: EVENTS\_DELIVERED\_EVENT

> `const` **EVENTS\_DELIVERED\_EVENT**: `"kaboo.events_delivered"` = `"kaboo.events_delivered"`

Defined in: [src/runner.ts:47](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L47)

Name of the `CUSTOM` event a person's run stores when it takes events waiting in the inbox with it, carrying
`{ messageId, events }`: the chat shows them with the person's message, and the agent got them as context.
