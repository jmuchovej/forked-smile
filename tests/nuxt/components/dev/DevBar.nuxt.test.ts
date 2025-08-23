import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computed, nextTick, ref } from "vue";

import DevBar from "../../../../modules/smile/runtime/dev/developer/DevBar.vue";

// The bar's children have their own tests and are stubbed; the shortcuts run
// through the real Nuxt UI binding against stand-in composables.
const { api, timeline, panels } = vi.hoisted(() => ({
  api: {
    store: { browserPersisted: { knownUser: false } },
    resetLocalState: vi.fn(),
    connectDB: vi.fn(async () => undefined),
  },
  timeline: {
    hasPrev: { value: true },
    hasNext: { value: true },
    goPrev: vi.fn(async () => true),
    goNext: vi.fn(async () => true),
    current: { value: null },
  },
  panels: { layout: { value: "none" }, cycle: vi.fn(() => "sidebar") },
}));

mockNuxtImport("useAPI", () => () => api);
mockNuxtImport("useTimeline", () => () => timeline);
vi.mock("../../../../modules/smile/runtime/dev/developer/useDevPanels", () => ({
  useDevPanels: () => panels,
}));

const CHILD_STUBS = {
  ResetButton: true,
  DatabaseButton: true,
  StepperControls: true,
  ViewNavButtons: true,
  PanelsButton: true,
};

// Each bar binds its shortcuts to the window, so every mount is unmounted
// after its test or the next test would see the handlers twice.
let mounted: Awaited<ReturnType<typeof mountSuspended>> | null = null;
const mountBar = async () => {
  mounted = await mountSuspended(DevBar, { global: { stubs: CHILD_STUBS } });
  return mounted;
};

const press = (target: EventTarget, init: KeyboardEventInit) => {
  target.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init }));
};

describe("DevBar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useToast().clear();
    timeline.hasPrev = computed(() => true) as never;
    timeline.hasNext = computed(() => true) as never;
    timeline.current = ref(null) as never;
    api.store.browserPersisted.knownUser = false;
  });

  afterEach(() => {
    mounted?.unmount();
    mounted = null;
    document.body.innerHTML = "";
  });

  it("carries the mode badge, the docs link and every control", async () => {
    const wrapper = await mountBar();

    expect(wrapper.find("[data-smile=mode]").text()).toContain("DEVELOPER MODE");
    expect(wrapper.find("[data-smile=docs]").attributes("href")).toBe(
      "https://smile.gureckislab.org",
    );
    for (const name of Object.keys(CHILD_STUBS)) {
      expect(wrapper.findComponent({ name }).exists(), name).toBe(true);
    }
  });

  it("steps the timeline on the arrow keys and cycles the panels with a notice on Ctrl+1", async () => {
    await mountBar();

    press(document.body, { key: "ArrowDown" });
    await nextTick();
    expect(timeline.goNext).toHaveBeenCalledTimes(1);

    press(document.body, { key: "ArrowUp" });
    await nextTick();
    expect(timeline.goPrev).toHaveBeenCalledTimes(1);

    press(document.body, { key: "1", ctrlKey: true });
    await nextTick();
    expect(panels.cycle).toHaveBeenCalledTimes(1);
    const toasts = useToast().toasts.value;
    expect(toasts).toHaveLength(1);
    expect(toasts[0]!.title).toBe("Ctrl + 1");
    expect(toasts[0]!.description).toBe("Showing Sidebar");
  });

  it("leaves key presses inside a text input alone", async () => {
    await mountBar();
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();

    press(input, { key: "ArrowDown" });
    await nextTick();

    expect(timeline.goNext).not.toHaveBeenCalled();
    expect(useToast().toasts.value).toHaveLength(0);
  });

  it("connects an unknown participant on Ctrl+4 and says so", async () => {
    await mountBar();

    press(document.body, { key: "4", ctrlKey: true });
    await nextTick();
    await nextTick();

    expect(api.connectDB).toHaveBeenCalledTimes(1);
    const descriptions = useToast().toasts.value.map(
      (toast: { description?: string }) => toast.description,
    );
    expect(descriptions).toEqual(["Connected to Database"]);
  });
});
