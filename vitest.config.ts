import { fileURLToPath } from "node:url";

import vue from "@vitejs/plugin-vue";
import { configDefaults, defineConfig } from "vitest/config";

/**
 * The unit-test run: the framework's engine, stores, composables and the
 * developer components under happy-dom, with no Nuxt build. Component and
 * end-to-end tests that need the Nuxt app live under tests/nuxt/ and run
 * from tests/nuxt/vitest.config.ts.
 */
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      // Component stubs in the tests compile templates at runtime.
      vue: "vue/dist/vue.esm-bundler.js",
    },
  },
  test: {
    globals: true,
    environment: "happy-dom",
    include: ["tests/vitest/**/*.test.{js,ts}"],
    exclude: [...configDefaults.exclude, "tests/nuxt/**"],
    // The module's composables import Nuxt's virtual modules; the unit
    // tests resolve them to small stand-ins instead of booting a Nuxt build.
    alias: {
      "#app": fileURLToPath(new URL("./tests/vitest/setup/nuxt-app.js", import.meta.url)),
      "#build/smile/timeline": fileURLToPath(
        new URL("./tests/vitest/setup/timeline-fixture.js", import.meta.url),
      ),
    },
    coverage: {
      enabled: false,
      provider: "v8",
      reporter: ["text", "html"],
      include: ["modules/smile/**"],
    },
  },
});
