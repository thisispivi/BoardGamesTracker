import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

/** Vitest configuration for unit and component tests. */
export default defineConfig({
  resolve: {
    alias: {
      "@package": fileURLToPath(new URL("./package.json", import.meta.url)),
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@messages": fileURLToPath(new URL("./messages", import.meta.url)),
    },
  },
  test: {
    maxWorkers: 4,
    unstubGlobals: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      /*
       * Scope is the files the suite actually imports, not all of `src`, so
       * this floor measures how well the tested modules are tested. It stops a
       * covered module from growing an untested branch; it says nothing about
       * a brand-new file that ships with no test at all, which review catches.
       * Raise these as coverage grows rather than leaving slack behind.
       */
      thresholds: {
        branches: 65,
        functions: 78,
        lines: 82,
        statements: 81,
      },
    },
    /*
     * Only components and hooks need a DOM; building jsdom for every server
     * and utility test was half of the suite's run time.
     */
    projects: [
      {
        extends: true,
        test: {
          name: "dom",
          environment: "jsdom",
          include: [
            "src/**/*.test.tsx",
            "src/hooks/**/*.test.ts",
            "messages/**/*.test.tsx",
          ],
          setupFiles: ["./src/test/setup.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["src/**/*.test.ts", "messages/**/*.test.ts"],
          exclude: ["src/hooks/**"],
        },
      },
    ],
    testTimeout: 10_000,
  },
});
