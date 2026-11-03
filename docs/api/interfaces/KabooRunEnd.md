[**@pgege/kaboo-runtime**](../README.md)

***

# Interface: KabooRunEnd

Defined in: [src/runner.ts:343](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L343)

How a run ended, for [KabooRunnerOptions.onRunEnd](KabooRunnerOptions.md#onrunend).

## Properties

### outcome

> **outcome**: `"finished"` \| `"failed"` \| `"stopped"`

Defined in: [src/runner.ts:349](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L349)

`finished`, `failed` (an error or a `RUN_ERROR`) or `stopped` (a stop request).

***

### runId

> **runId**: `string`

Defined in: [src/runner.ts:347](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L347)

The run's id, as the client sent it.

***

### threadId

> **threadId**: `string`

Defined in: [src/runner.ts:345](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L345)

The thread the run belonged to.
