/**
 * Stand-in for Nuxt's `#app` under the root Vitest run, which has no Nuxt
 * build. Nuxt's `useRoute` and `useRouter` are thin wrappers over
 * vue-router's, so the real ones are re-exported; navigation and the runtime
 * config are backed by values a test registers.
 */
import { useRoute, useRouter } from "vue-router";

export { useRoute, useRouter };

let testRouter = null;

/** Registers the router `navigateTo` pushes on. */
export function setTestRouter(router) {
  testRouter = router;
}

export async function navigateTo(to) {
  if (!testRouter) {
    throw new Error("navigateTo: register a router with setTestRouter(router) first");
  }
  return testRouter.push(to);
}

const defaultRuntimeConfig = () => ({ app: { baseURL: "/test/" }, public: { smile: {} } });
let runtimeConfig = defaultRuntimeConfig();

/** Replaces what `useRuntimeConfig()` returns; call with no argument to restore the default. */
export function setTestRuntimeConfig(config = defaultRuntimeConfig()) {
  runtimeConfig = config;
}

export function useRuntimeConfig() {
  return runtimeConfig;
}

export function defineNuxtPlugin(plugin) {
  return plugin;
}
