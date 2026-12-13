[**@pgege/kaboo-runtime**](../README.md)

***

# Interface: PostgresThreadFeedOptions

Defined in: [src/stores/postgres-feed.ts:9](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-feed.ts#L9)

Options for [PostgresThreadFeed](../classes/PostgresThreadFeed.md). Give the same database as the
`PostgresThreadStore`: the feed reads that store's event table.

## Properties

### channel?

> `optional` **channel?**: `string`

Defined in: [src/stores/postgres-feed.ts:19](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-feed.ts#L19)

The `LISTEN`/`NOTIFY` channel. Defaults to `kaboo_runtime`.

***

### dsn?

> `optional` **dsn?**: `string`

Defined in: [src/stores/postgres-feed.ts:17](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-feed.ts#L17)

Connection string. The feed listens on a connection of its own, opened
from this when given; otherwise it holds one of the pool's connections.
Required when no `pool` is given.

***

### pool?

> `optional` **pool?**: `Pool`

Defined in: [src/stores/postgres-feed.ts:11](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-feed.ts#L11)

Pool for the feed's queries and announcements.

***

### staleAfterMs?

> `optional` **staleAfterMs?**: `number`

Defined in: [src/stores/postgres-feed.ts:24](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/stores/postgres-feed.ts#L24)

How long a claim lives without a heartbeat before it lapses, in
milliseconds. Defaults to 20 seconds; keep it several heartbeats long.
