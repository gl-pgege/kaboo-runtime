import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: {
      index: "src/index.ts",
      // For services that only deliver events: no runner, CopilotKit or AG-UI at runtime.
      inbox: "src/producers.ts",
    },
    format: ["esm", "cjs"],
    dts: true,
    sourcemap: true,
    clean: true,
    external: ["rxjs", "pg", /^@copilotkit\//, /^@ag-ui\//],
  },
]);
