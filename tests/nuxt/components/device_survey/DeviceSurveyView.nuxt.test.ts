import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";

import DeviceSurveyView from "../../../../modules/smile/runtime/components/device_survey/DeviceSurveyView.vue";

// The view API stand-in: a two-step position the view moves with next and
// prev, persisted variables backed by a reactive object, the captured
// autofill, and the recording and navigation members as spies.
const { api, shared, reset } = await vi.hoisted(async () => {
  const { reactive } = await import("vue");
  const persist = reactive<Record<string, unknown>>({});
  const state = reactive({ steps: [] as string[], index: 0 });
  const shared = { autofill: null as (() => void) | null };
  const api = reactive({
    steps: {
      append: (items: Array<{ id: string }>) => {
        state.steps = items.map((item) => item.id);
        return items;
      },
    },
    get pathString() {
      return state.steps[state.index] ?? "";
    },
    goNextStep: vi.fn(() => {
      state.index += 1;
    }),
    goPrevStep: vi.fn(() => {
      state.index -= 1;
    }),
    persist: Object.assign(persist, { isDefined: (key: string) => key in persist }),
    setAutofill: vi.fn((fn: () => void) => {
      shared.autofill = fn;
    }),
    recordForm: vi.fn(),
    goNextView: vi.fn(),
  });
  const reset = () => {
    for (const key of Object.keys(persist)) if (key !== "isDefined") delete persist[key];
    state.steps = [];
    state.index = 0;
    shared.autofill = null;
  };
  return { api, shared, reset };
});

mockNuxtImport("useViewAPI", () => () => api);

type Form = Record<string, string>;
const form = () => api.persist.forminfo as Form;
const PAGE_ONE: Form = {
  device_type: "Laptop Computer",
  connection: "Wifi",
  connection_quality: "Fast",
  browser: "Firefox",
};
const PAGE_TWO: Form = { pointer: "Trackpad", assistive_technology: "No", tools: "No" };

const mounted: Array<Awaited<ReturnType<typeof mountSuspended>>> = [];
const mount = async () => {
  const wrapper = await mountSuspended(DeviceSurveyView);
  mounted.push(wrapper);
  return wrapper;
};

describe("DeviceSurveyView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    reset();
  });

  afterEach(() => {
    for (const wrapper of mounted.splice(0)) wrapper.unmount();
  });

  it("offers continue only once page one is complete", async () => {
    const wrapper = await mount();

    expect(wrapper.find("h3").text()).toContain("Computer/Device Information");
    expect(wrapper.find("[data-smile=page-one]").exists()).toBe(true);
    expect(wrapper.find("[data-smile=continue]").exists()).toBe(false);

    Object.assign(form(), { ...PAGE_ONE, browser: "" });
    await nextTick();
    expect(wrapper.find("[data-smile=continue]").exists()).toBe(false);

    form().browser = "Firefox";
    await nextTick();
    expect(wrapper.find("[data-smile=continue]").exists()).toBe(true);
  });

  it("returns to page one with its answers intact", async () => {
    const wrapper = await mount();
    Object.assign(form(), PAGE_ONE);
    await nextTick();

    await wrapper.find("[data-smile=continue]").trigger("click");
    expect(wrapper.find("[data-smile=page-two]").exists()).toBe(true);
    expect(wrapper.find("[data-smile=finish]").exists()).toBe(false);

    await wrapper.find("[data-smile=previous]").trigger("click");
    expect(wrapper.find("[data-smile=page-one]").exists()).toBe(true);
    expect(form().device_type).toBe("Laptop Computer");
    expect(wrapper.find("[data-smile=continue]").exists()).toBe(true);
  });

  it("records the seven fields as deviceForm and advances on finish", async () => {
    const wrapper = await mount();
    Object.assign(form(), PAGE_ONE);
    await nextTick();
    await wrapper.find("[data-smile=continue]").trigger("click");
    Object.assign(form(), PAGE_TWO);
    await nextTick();

    await wrapper.find("[data-smile=finish]").trigger("click");

    expect(api.recordForm).toHaveBeenCalledTimes(1);
    const [name, recorded] = api.recordForm.mock.calls[0]!;
    expect(name).toBe("deviceForm");
    expect(Object.keys(recorded as Form)).toHaveLength(7);
    expect(recorded).toMatchObject({ ...PAGE_ONE, ...PAGE_TWO });
    expect(api.goNextView).toHaveBeenCalledTimes(1);
  });

  it("completes both pages from the development autofill", async () => {
    const wrapper = await mount();
    expect(api.setAutofill).toHaveBeenCalledTimes(1);

    shared.autofill!();
    await nextTick();

    expect(wrapper.find("[data-smile=continue]").exists()).toBe(true);
    await wrapper.find("[data-smile=continue]").trigger("click");
    expect(wrapper.find("[data-smile=finish]").exists()).toBe(true);
  });
});
