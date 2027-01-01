[**@pgege/kaboo-runtime**](../README.md)

***

# Interface: KabooRunEnd

Defined in: [src/runner.ts:449](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L449)

How a run ended, for [KabooRunnerOptions.onRunEnd](KabooRunnerOptions.md#onrunend).

## Properties

### outcome

> **outcome**: `"failed"` \| `"stopped"` \| `"finished"`

Defined in: [src/runner.ts:455](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L455)

`finished`, `failed` (an error or a `RUN_ERROR`) or `stopped` (a stop request).

***

### runId

> **runId**: `string`

Defined in: [src/runner.ts:453](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L453)

The run's id, as the client sent it.

***

### threadId

> **threadId**: `string`

Defined in: [src/runner.ts:451](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L451)

The thread the run belonged to.
