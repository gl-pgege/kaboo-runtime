[**@pgege/kaboo-runtime**](../README.md)

***

# Interface: KabooRunEnd

Defined in: [src/runner.ts:367](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L367)

How a run ended, for [KabooRunnerOptions.onRunEnd](KabooRunnerOptions.md#onrunend).

## Properties

### outcome

> **outcome**: `"finished"` \| `"failed"` \| `"stopped"`

Defined in: [src/runner.ts:373](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L373)

`finished`, `failed` (an error or a `RUN_ERROR`) or `stopped` (a stop request).

***

### runId

> **runId**: `string`

Defined in: [src/runner.ts:371](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L371)

The run's id, as the client sent it.

***

### threadId

> **threadId**: `string`

Defined in: [src/runner.ts:369](https://github.com/gl-pgege/kaboo-runtime/blob/main/src/runner.ts#L369)

The thread the run belonged to.
