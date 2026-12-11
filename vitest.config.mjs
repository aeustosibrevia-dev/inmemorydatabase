import { defaultServerConditions } from "vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  ssr: {
    resolve: {
      // Workspace packages resolve to their `src`, never to a stale `dist`.
      conditions: ["@aeustosibrevia/source", ...defaultServerConditions],
    },
  },
});
