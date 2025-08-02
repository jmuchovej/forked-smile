import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";

import Task2View from "../../../../modules/smile/runtime/components/tasks/Task2View.vue";

// A small stepper-backed stand-in for the view API: the trials the view
// appends become the steps, and the position moves with next and prev.
const { api, reset } = await vi.hoisted(async () => {
  const { reactive } = await import("vue");
  const state = reactive({ index: 0, trials: [] as Array<Record<string, unknown>> });
  const api = reactive({
    steps: {
      append: (items: Array<Record<string, unknown>>) => {
        state.trials.push(...items);
        return items;
      },
    },
    get stepData() {
      return state.trials[state.index] ?? {};
    },
    get stepIndex() {
      return state.index;
    },
    isLastStep: () => state.index === state.trials.length - 1,
    goNextStep: vi.fn(() => {
      state.index += 1;
    }),
    goPrevStep: vi.fn(() => {
      state.index -= 1;
    }),
    goNextView: vi.fn(),
  });
  const reset = () => {
    state.index = 0;
    state.trials.splice(0);
  };
  return { api, reset };
});

mockNuxtImport("useViewAPI", () => () => api);

describe("Task2View", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    reset();
  });

  it("walks its three trials and then advances the timeline", async () => {
    const wrapper = await mountSuspended(Task2View);
    const sentence = () => wrapper.find("[data-smile=sentence]").text();

    expect(sentence()).toContain("The dog ate the");
    expect(wrapper.find("[data-smile=prev]").exists()).toBe(false);

    await wrapper.find("[data-smile=next]").trigger("click");
    expect(sentence()).toContain("The cat ate the");
    expect(wrapper.find("[data-smile=prev]").exists()).toBe(true);

    await wrapper.find("[data-smile=next]").trigger("click");
    expect(sentence()).toContain("The fish ate the");
    expect(api.goNextView).not.toHaveBeenCalled();

    await wrapper.find("[data-smile=next]").trigger("click");
    expect(api.goNextView).toHaveBeenCalledTimes(1);
  });

  it("steps back with prev", async () => {
    const wrapper = await mountSuspended(Task2View);

    await wrapper.find("[data-smile=next]").trigger("click");
    await wrapper.find("[data-smile=prev]").trigger("click");

    expect(wrapper.find("[data-smile=sentence]").text()).toContain("The dog ate the");
    expect(api.goPrevStep).toHaveBeenCalledTimes(1);
  });
});
