[**@pgege/kaboo-runtime**](../README.md)

***

# Interface: KabooEnrichment

Defined in: [src/runner.ts:459](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L459)

What [KabooRunnerOptions.enrich](KabooRunnerOptions.md#enrich) adds to a run.

## Properties

### context?

> `optional` **context?**: [`KabooContextEntry`](KabooContextEntry.md)[]

Defined in: [src/runner.ts:473](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L473)

Context the host adds for the agent this run (what's running in the background, say), after the client's.

***

### forwardedProps?

> `optional` **forwardedProps?**: `Record`\<`string`, `unknown`\>

Defined in: [src/runner.ts:466](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L466)

Replaces the client's `forwardedProps`, so a client cannot smuggle in what
only the host may set (start from `context.input.forwardedProps` to keep
client values). Omit to keep the client's. `kaboo_grants` is always set by
the runner.

***

### state?

> `optional` **state?**: `Record`\<`string`, `unknown`\>

Defined in: [src/runner.ts:471](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L471)

State values set for this run over the merged state, server-owned keys
included. This is the only way a server key changes outside the agent.
