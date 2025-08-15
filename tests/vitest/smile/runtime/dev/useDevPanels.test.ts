import { createTestingPinia } from "@pinia/testing";
import { setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";

import { useDevPanels } from "../../../../../modules/smile/runtime/dev/developer/useDevPanels";
import useSmileStore from "../../../../../modules/smile/runtime/stores/smilestore";

// Fixed development settings, a silent log and no data service: the panel
// layout only touches the store's developer slice.
vi.mock("../../../../../modules/smile/runtime/composables/useSmileSettings", () => ({
  useSmileSettings: () => ({
    mode: "development",
    buildTime: "",
    activeExperiment: "stroop@pilot",
    experiment: null,
    availableExperiments: ["stroop@pilot"],
    project: {
      name: "devpanels",
      ref: "devpanels",
      maxWrites: 10,
      minWriteInterval: 0,
      anonymousMode: false,
    },
    firebase: {
      apiKey: "",
      authDomain: "",
      projectId: "",
      storageBucket: "",
      messagingSenderId: "",
      appId: "",
    },
    localStorageKey: "smilestore-devpanels",
    devLocalStorageKey: "smilestore-devpanels_dev",
  }),
}));
vi.mock("../../../../../modules/smile/runtime/stores/log", () => ({
  default: () => ({
    log: vi.fn(),
    debug: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    success: vi.fn(),
  }),
}));
vi.mock("../../../../../modules/smile/runtime/services/firestore", () => ({
  firestoreService: {},
}));

describe("useDevPanels", () => {
  beforeEach(async () => {
    // The developer slice is written to localStorage on the next tick; let a
    // previous test's writes land before clearing.
    await nextTick();
    localStorage.clear();
    setActivePinia(createTestingPinia({ stubActions: false, createSpy: vi.fn }));
  });

  it("cycles none, sidebar, console, both and back to none", () => {
    const panels = useDevPanels();
    expect(panels.layout.value).toBe("none");

    expect(panels.cycle()).toBe("sidebar");
    expect(panels.showSidebar.value).toBe(true);
    expect(panels.showConsole.value).toBe(false);

    expect(panels.cycle()).toBe("console");
    expect(panels.showSidebar.value).toBe(false);
    expect(panels.showConsole.value).toBe(true);

    expect(panels.cycle()).toBe("both");
    expect(panels.showSidebar.value).toBe(true);
    expect(panels.showConsole.value).toBe(true);

    expect(panels.cycle()).toBe("none");
    expect(panels.layout.value).toBe("none");
  });

  it("opens a given combination and keeps the layout in the store's developer slice", () => {
    const panels = useDevPanels();
    const store = useSmileStore();

    panels.open("both");
    panels.sidebarCollapsed.value = true;
    panels.consoleHeight.value = 240;

    expect(store.dev.showSideBar).toBe(true);
    expect(store.dev.showConsoleBar).toBe(true);
    expect(store.dev.sidebarCollapsed).toBe(true);
    expect(store.dev.consoleBarHeight).toBe(240);
  });

  it("survives a reset of the participant's local state", async () => {
    const panels = useDevPanels();
    const store = useSmileStore();
    panels.open("sidebar");
    await nextTick();

    store.resetLocal();

    expect(panels.layout.value).toBe("sidebar");
  });
});
