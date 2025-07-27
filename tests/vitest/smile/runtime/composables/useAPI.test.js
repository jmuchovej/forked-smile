import { createTestingPinia } from "@pinia/testing";
import { mount, flushPromises } from "@vue/test-utils";
import { vi, describe, beforeEach, afterEach, it, expect } from "vitest";
/* eslint-disable no-undef */
// general testing functions
import { defineComponent, h } from "vue";
import { createRouter, createWebHashHistory } from "vue-router";

import { setTestRouter } from "#app";

// import shared mocks
import "../../../setup/mocks"; // Import shared mocks
// import the composable
import useAPI from "../../../../../modules/smile/runtime/composables/useAPI";
import { setupBrowserEnvironment } from "../../../setup/mocks";

// Create a test component that uses the composable
const TestComponent = defineComponent({
  setup() {
    const api = useAPI();
    return { api };
  },
  render() {
    return h("div");
  },
});

// Create mock route components
const MockComponent = defineComponent({
  render() {
    return h("div", "Mock Page");
  },
});

// Define test routes
const routes = [
  {
    path: "/",
    name: "welcome_anonymous",
    component: MockComponent,
    meta: { next: "landing", allowAlways: true },
  },
  {
    path: "/landing",
    name: "landing",
    component: MockComponent,
    meta: { prev: "welcome_anonymous", next: "test", sequential: true },
  },
  {
    path: "/test",
    name: "test",
    component: MockComponent,
    meta: { prev: "landing", sequential: true },
  },
];

describe("useAPI composable", () => {
  let router;
  let wrapper;
  let api;

  beforeAll(() => {
    setupBrowserEnvironment();
  });

  beforeEach(() => {
    // Reset mock state
    vi.clearAllMocks();

    // Create a fresh router for each test
    router = createRouter({
      history: createWebHashHistory(),
      routes,
    });
    setTestRouter(router);

    // Create a fresh pinia for each test with initial state

    // Create pinia instance
    const pinia = createTestingPinia({
      stubActions: false,
      createSpy: vi.fn,
    });

    // Mount the test component
    wrapper = mount(TestComponent, {
      global: {
        plugins: [router, pinia],
        stubs: {
          RouterLink: true,
        },
      },
    });

    // Get API and create spies
    api = wrapper.vm.api;

    // Create spies for all methods
    vi.spyOn(api.log, "debug");
    vi.spyOn(api.log, "log");
    vi.spyOn(api.log, "warn");
    vi.spyOn(api.log, "error");
    vi.spyOn(api.log, "success");
    vi.spyOn(api.log, "clearPageHistory");
    vi.spyOn(api.log, "addToHistory");
    vi.spyOn(api.store, "resetApp");
    vi.spyOn(api.store, "resetLocal");
    vi.spyOn(window.localStorage, "removeItem");
  });

  afterEach(() => {
    wrapper.unmount();
  });

  it("should provide the expected properties and methods", () => {
    // Check store access
    expect(api.store).toBeDefined();
    expect(api.config).toBeDefined();
    expect(api.data).toBeDefined();
    expect(api.private).toBeDefined();
    // expect(api.store.browserPersisted).toBeDefined()
    // expect(api.store.browserEphemeral).toBeDefined()
    // expect(api.store.dev).toBeDefined()

    // Check router related methods
    expect(api.route).toBeDefined();
    expect(api.router).toBeDefined();
    expect(api.goNextView).toBeInstanceOf(Function);
    expect(api.goPrevView).toBeInstanceOf(Function);
    expect(api.goToView).toBeInstanceOf(Function);
    expect(api.hasNextView).toBeInstanceOf(Function);
    expect(api.hasPrevView).toBeInstanceOf(Function);

    // Check randomization utilities
    expect(api.faker).toBeDefined();
    expect(api.randomInt).toBeInstanceOf(Function);
    expect(api.shuffle).toBeInstanceOf(Function);
    expect(api.sampleWithReplacement).toBeInstanceOf(Function);
    expect(api.sampleWithoutReplacement).toBeInstanceOf(Function);

    // Check URL helpers
    expect(api.urls).toBeDefined();
    expect(api.getPublicUrl).toBeInstanceOf(Function);
    // The Vite asset-directory helpers are gone; public files go through getPublicUrl
    expect(api.getCoreStaticUrl).toBeUndefined();
    expect(api.getStaticUrl).toBeUndefined();

    // Check app state management
    expect(api.resetApp).toBeInstanceOf(Function);
    expect(api.isResetApp).toBeInstanceOf(Function);
    expect(api.resetStore).toBeInstanceOf(Function);
    expect(api.resetLocalState).toBeInstanceOf(Function);

    // Check app component management
    expect(api.setAppComponent).toBeInstanceOf(Function);
    expect(api.getAppComponent).toBeInstanceOf(Function);

    // Check config management
    expect(api.setRuntimeConfig).toBeInstanceOf(Function);
    expect(api.getConfig).toBeInstanceOf(Function);

    // Check user state management
    expect(api.setKnown).toBeInstanceOf(Function);
    expect(api.setDone).toBeInstanceOf(Function);
    expect(api.setConsented).toBeInstanceOf(Function);
    expect(api.setWithdrawn).toBeInstanceOf(Function);
    expect(api.recordForm).toBeInstanceOf(Function);
    expect(api.recordProperty).toBeInstanceOf(Function);

    // Check browser checks
    expect(api.isBrowserTooSmall).toBeInstanceOf(Function);
    expect(api.verifyVisibility).toBeInstanceOf(Function);
    expect(api.getVerifiedVisibility).toBeInstanceOf(Function);

    // Check development tools
    expect(api.setAutofill).toBeInstanceOf(Function);
    expect(api.removeAutofill).toBeInstanceOf(Function);

    // Check completion and recruitment
    expect(api.setCompletionCode).toBeInstanceOf(Function);
    expect(api.getRecruitmentService).toBeInstanceOf(Function);

    expect(api.hasAutofill).toBeInstanceOf(Function);
    expect(api.autofill).toBeInstanceOf(Function);
    expect(api.currentRouteName).toBeInstanceOf(Function);
    expect(api.getConditionByName).toBeInstanceOf(Function);
    expect(api.getBrowserFingerprint).toBeInstanceOf(Function);

    // Check event and trial management
    expect(api.recordWindowEvent).toBeInstanceOf(Function);

    // Check data and save methods
    expect(api.saveData).toBeInstanceOf(Function);
    expect(api.recordData).toBeInstanceOf(Function);

    // Check randomization and conditions
    expect(api.randomSeed).toBeInstanceOf(Function);
    expect(api.randomAssignCondition).toBeInstanceOf(Function);

    // Check asset preloading
    expect(api.preloadImages).toBeInstanceOf(Function);
    expect(api.preloadVideos).toBeInstanceOf(Function);

    // Check consent management
    expect(api.completeConsent).toBeInstanceOf(Function);
  });

  it("should handle timeline methods correctly", async () => {
    // Navigate to the landing page
    await api.goToView("landing");
    await flushPromises();
    expect(router.currentRoute.value.name).toBe("landing");

    // The neighbours come from the scanned timeline fixture
    expect(api.nextView()).toMatchObject({ name: "test" });
    expect(api.prevView()).toMatchObject({ name: "welcome_anonymous" });

    // goNextView runs the callback, then steps to the next entry
    const beforeNext = vi.fn();
    await expect(api.goNextView(beforeNext)).resolves.toBe(true);
    await flushPromises();
    expect(beforeNext).toHaveBeenCalled();
    expect(router.currentRoute.value.name).toBe("test");

    // At the end there is no next entry and goNextView refuses to move
    expect(api.nextView()).toBeNull();
    await expect(api.goNextView()).resolves.toBe(false);
    expect(router.currentRoute.value.name).toBe("test");

    // goPrevView steps back
    await expect(api.goPrevView()).resolves.toBe(true);
    await flushPromises();
    expect(router.currentRoute.value.name).toBe("landing");
  });

  it("should check if next and previous views are available", async () => {
    // Navigate to the landing page
    await api.goToView("landing");
    await flushPromises();

    // Check if next and previous views are available
    expect(api.hasNextView()).toBe(true);
    expect(api.hasPrevView()).toBe(true);

    // Navigate to the test page
    await api.goToView("test");
    await flushPromises();

    // Check if only previous view is available
    expect(api.hasNextView()).toBe(false);
    expect(api.hasPrevView()).toBe(true);

    // Back at the start only the next view is available
    await api.goToView("welcome_anonymous");
    await flushPromises();
    expect(api.hasNextView()).toBe(true);
    expect(api.hasPrevView()).toBe(false);
  });

  it("should get URL helpers correctly", () => {
    // The test runtime config sets the app's base URL to /test/
    expect(api.getPublicUrl("test.png")).toBe("/test/test.png");
  });

  it("should preload the given image and video URLs", () => {
    const images = api.preloadImages(["a.png"]);
    expect(images).toHaveLength(1);
    expect(images[0]).toBeInstanceOf(HTMLImageElement);
    expect(images[0].src).toMatch(/a\.png$/);

    const videos = api.preloadVideos(["b.mp4", "c.mp4"]);
    expect(videos).toHaveLength(2);
    expect(videos[0]).toBeInstanceOf(HTMLVideoElement);
    expect(videos[1].src).toMatch(/c\.mp4$/);

    // The directory-scanning preloaders are gone
    expect(api.preloadAllImages).toBeUndefined();
    expect(api.preloadAllVideos).toBeUndefined();
  });

  it("should reset app state correctly", () => {
    // Test resetApp
    api.resetApp();
    expect(api.store.resetApp).toHaveBeenCalled();

    // Test resetStore
    api.resetStore();
    expect(api.store.resetLocal).toHaveBeenCalled();

    // Test resetLocalState
    api.resetLocalState();
    expect(window.localStorage.removeItem).toHaveBeenCalledWith(api.config.localStorageKey);
    expect(api.store.resetLocal).toHaveBeenCalled();
  });

  it("should manage app components correctly", () => {
    const Banner = { name: "Banner" };
    api.setAppComponent("banner", Banner);
    expect(api.getAppComponent("banner")).toEqual(Banner);
    expect(api.store.browserEphemeral.appComponents.banner).toEqual(Banner);

    // Components are registered, never written into the settings
    expect(api.config.global_app_components).toBeUndefined();
    expect(api.getAppComponent("missing")).toBeUndefined();
    expect(api.logStore.error).toHaveBeenCalled();
  });

  it("should manage runtime config correctly", () => {
    // Overrides live in the runtime section; the resolved settings stay read-only
    api.setRuntimeConfig("autoSave", false);
    api.setRuntimeConfig("payrate", "$15/hour");
    expect(api.getConfig("autoSave")).toBe(false);
    expect(api.getConfig("payrate")).toBe("$15/hour");
    expect(api.config.runtime).toBeUndefined();
    expect(api.store.browserEphemeral.runtimeConfig).toEqual({
      autoSave: false,
      payrate: "$15/hour",
    });

    // Top-level settings are read from the resolved settings
    expect(api.getConfig("mode")).toBe("development");

    // The recorded configuration snapshot carries the runtime section and no credentials
    expect(api.data.smileConfig.runtime).toEqual({ autoSave: false, payrate: "$15/hour" });
    expect(api.data.smileConfig.firebase).toBeUndefined();
    expect(api.data.smileConfig.mode).toBe("development");

    // Unknown keys are null and logged
    expect(api.getConfig("missing")).toBeNull();
    expect(api.logStore.error).toHaveBeenCalled();
  });

  it("should handle logging correctly", () => {
    // Test log methods
    api.log.debug("test debug");
    expect(api.log.debug).toHaveBeenCalledWith("test debug");

    api.log.log("test log");
    expect(api.log.log).toHaveBeenCalledWith("test log");

    api.log.warn("test warn");
    expect(api.log.warn).toHaveBeenCalledWith("test warn");

    api.log.error("test error");
    expect(api.log.error).toHaveBeenCalledWith("test error");

    api.log.success("test success");
    expect(api.log.success).toHaveBeenCalledWith("test success");

    api.log.clearPageHistory();
    expect(api.log.clearPageHistory).toHaveBeenCalled();

    api.log.addToHistory("test history");
    expect(api.log.addToHistory).toHaveBeenCalledWith("test history");
  });
});
