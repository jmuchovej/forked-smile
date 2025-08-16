import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reactive } from "vue";

import StateTreeViewer from "../../../../../modules/smile/runtime/dev/developer/StateTreeViewer.vue";
import type { VisualizedStep } from "../../../../../modules/smile/runtime/stepper/Stepper";

const trial = (path: string, index: number, isFirstLeaf = false): VisualizedStep => ({
  data: { word: path },
  path,
  index,
  isLeaf: true,
  isFirstLeaf,
  rows: [],
});

// The panel reads the view API through Nuxt's auto-import, which the root
// Vitest run has no build for; a global stand-in holds a two-trial stepper.
const makeApi = () =>
  reactive({
    path: ["trials", 0],
    pathString: "trials/0",
    stepIndex: 0,
    nSteps: 2,
    blockIndex: 0,
    blockLength: 2,
    persist: { seed: 1 },
    stepData: { word: "trials/0" },
    steps: {
      visualize: (): VisualizedStep => ({
        data: {},
        path: "",
        index: 0,
        isLeaf: false,
        isFirstLeaf: false,
        rows: [trial("trials/0", 0, true), trial("trials/1", 1)],
      }),
    },
    hasSteps: () => true,
    goToStep: vi.fn(),
    goNextStep: vi.fn(),
    goPrevStep: vi.fn(),
    goFirstStep: vi.fn(),
    clear: vi.fn(),
    clearPersist: vi.fn(),
    log: { warn: vi.fn(), error: vi.fn() },
  });

type Api = ReturnType<typeof makeApi>;

let api: Api;

const mountPanel = () =>
  mount(StateTreeViewer, {
    global: {
      stubs: {
        UIcon: { props: ["name"], template: "<i :data-icon='name' />" },
        // Attributes and the click listener fall through to the button root.
        UButton: { props: ["icon"], template: "<button :data-icon='icon'><slot /></button>" },
        UButtonGroup: { template: "<div><slot /></div>" },
        UBadge: { template: "<span><slot /></span>" },
        UTooltip: { template: "<div><slot /></div>" },
      },
    },
  });

describe("StateTreeViewer", () => {
  beforeEach(() => {
    api = makeApi();
    vi.stubGlobal("useViewAPI", () => api);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("lists both trials, marks the current one and shows the step counter", () => {
    const wrapper = mountPanel();

    const rows = wrapper.findAll("[data-smile=tree-node]");
    expect(rows).toHaveLength(2);
    expect(rows[0]!.text()).toContain("trials/0");
    expect(rows[1]!.text()).toContain("trials/1");
    expect(rows[0]!.classes()).toContain("node-selected");
    expect(rows[1]!.classes()).not.toContain("node-selected");

    expect(wrapper.text()).toContain("0/2 (0/2)");
    expect(wrapper.text()).toContain("trials/0");
  });

  it("steps to a clicked node", async () => {
    const wrapper = mountPanel();

    await wrapper.findAll("[data-smile=tree-node]")[1]!.trigger("click");

    expect(api.goToStep).toHaveBeenCalledWith("trials/1");
  });

  it("drives the stepper from the controls", async () => {
    const wrapper = mountPanel();

    await wrapper.find("[data-smile=next-step]").trigger("click");
    await wrapper.find("[data-smile=prev-step]").trigger("click");
    await wrapper.find("[data-smile=first-step]").trigger("click");
    await wrapper.find("[data-smile=clear-steps]").trigger("click");
    await wrapper.find("[data-smile=clear-persist]").trigger("click");

    expect(api.goNextStep).toHaveBeenCalledTimes(1);
    expect(api.goPrevStep).toHaveBeenCalledTimes(1);
    expect(api.goFirstStep).toHaveBeenCalledTimes(1);
    expect(api.clear).toHaveBeenCalledTimes(1);
    expect(api.clearPersist).toHaveBeenCalledTimes(1);
  });

  it("shows the persisted and step data", () => {
    const wrapper = mountPanel();

    const viewers = wrapper.findAll("[data-smile=data-viewer]");
    expect(viewers.length).toBeGreaterThanOrEqual(2);
    expect(viewers[0]!.text()).toContain("seed:");
    expect(wrapper.text()).toContain('"trials/0"');
  });
});
