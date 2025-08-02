import { fileURLToPath } from "node:url";

import { defineVitestProject } from "@nuxt/test-utils/config";
import { defineConfig } from "vitest/config";

const here = fileURLToPath(new URL("./", import.meta.url));
const rootDir = fileURLToPath(new URL("../../", import.meta.url));

// Tests that need the Nuxt app live in a separate Vitest configuration so
// the engine unit tests never pay for a Nuxt build. Two projects share it:
// the end-to-end files boot the app from Node, and the component tests run
// inside the Nuxt environment (auto-imports, global components, icons).
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "nuxt-e2e",
          root: here,
          // `.e2e.ts` rather than `.test.ts` keeps the root Vitest run, which
          // globs every `*.test.*` file, from picking these up without Nuxt.
          include: ["**/*.e2e.ts"],
          testTimeout: 180_000,
          hookTimeout: 240_000,
        },
      },
      await defineVitestProject({
        // The Nuxt environment is loaded through Vite from the pnpm store,
        // which sits outside the workspace root that Vite serves by default.
        server: { fs: { strict: false } },
        test: {
          name: "nuxt",
          root: here,
          environment: "nuxt",
          include: ["**/*.nuxt.test.ts"],
          environmentOptions: {
            nuxt: {
              rootDir,
              domEnvironment: "happy-dom",
            },
          },
        },
      }),
    ],
  },
});
