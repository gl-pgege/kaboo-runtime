[**@pgege/kaboo-runtime**](../README.md)

***

# Interface: PostgresThreadInboxOptions

Defined in: [src/stores/postgres-inbox.ts:5](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-inbox.ts#L5)

Options for [PostgresThreadInbox](../classes/PostgresThreadInbox.md): a connection string, or a pool to share.

## Properties

### dsn?

> `optional` **dsn?**: `string`

Defined in: [src/stores/postgres-inbox.ts:7](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-inbox.ts#L7)

A Postgres connection string; the inbox makes its own pool.

***

### pool?

> `optional` **pool?**: `Pool`

Defined in: [src/stores/postgres-inbox.ts:9](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-inbox.ts#L9)

A pool to share (the thread store's, say).
