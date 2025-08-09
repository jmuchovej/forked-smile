import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";

import TaskFeedbackSurveyView from "../../../../modules/smile/runtime/components/task_survey/TaskFeedbackSurveyView.vue";

// The view API stand-in: persisted variables backed by a reactive object, the
// captured autofill, and the recording and navigation members as spies.
const { api, shared, reset } = await vi.hoisted(async () => {
  const { reactive } = await import("vue");
  const persist = reactive<Record<string, unknown>>({});
  const shared = { autofill: null as (() => void) | null };
  const api = {
    persist: Object.assign(persist, { isDefined: (key: string) => key in persist }),
    setAutofill: vi.fn((fn: () => void) => {
      shared.autofill = fn;
    }),
    recordForm: vi.fn(),
    saveData: vi.fn(),
    goNextView: vi.fn(),
  };
  const reset = () => {
    for (const key of Object.keys(persist)) if (key !== "isDefined") delete persist[key];
    shared.autofill = null;
  };
  return { api, shared, reset };
});

mockNuxtImport("useViewAPI", () => () => api);

type Form = Record<string, string>;
const form = () => api.persist.forminfo as Form;

// Mounted views are torn down after each test so their computeds stop
// reading the persisted form once it has been reset.
const mounted: Array<Awaited<ReturnType<typeof mountSuspended>>> = [];
const mount = async () => {
  const wrapper = await mountSuspended(TaskFeedbackSurveyView);
  mounted.push(wrapper);
  return wrapper;
};

describe("TaskFeedbackSurveyView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    reset();
  });

  afterEach(() => {
    for (const wrapper of mounted.splice(0)) wrapper.unmount();
  });

  it("requires all four fields before it can be finished", async () => {
    const wrapper = await mount();

    expect(wrapper.find("h3").text()).toContain("Give us feedback");
    expect(wrapper.find("[data-smile=finish]").exists()).toBe(false);

    form().difficulty_rating = "3 - Neutral";
    form().enjoyment_rating = "5 - Fun";
    form().feedback = "Smooth";
    await nextTick();
    expect(wrapper.find("[data-smile=finish]").exists()).toBe(false);

    form().issues = "None";
    await nextTick();
    expect(wrapper.find("[data-smile=finish]").exists()).toBe(true);
  });

  it("records the form, forces a save and advances on finish", async () => {
    const wrapper = await mount();
    Object.assign(form(), {
      difficulty_rating: "3 - Neutral",
      enjoyment_rating: "5 - Fun",
      feedback: "Smooth",
      issues: "None",
    });
    await nextTick();

    await wrapper.find("[data-smile=finish]").trigger("click");

    expect(api.recordForm).toHaveBeenCalledTimes(1);
    const [name, recorded] = api.recordForm.mock.calls[0]!;
    expect(name).toBe("feedbackForm");
    expect(Object.keys(recorded as Form).sort()).toEqual([
      "difficulty_rating",
      "enjoyment_rating",
      "feedback",
      "issues",
    ]);
    expect(api.saveData).toHaveBeenCalledWith(true);
    expect(api.goNextView).toHaveBeenCalledTimes(1);
    const order = [api.recordForm, api.saveData, api.goNextView].map(
      (fn) => fn.mock.invocationCallOrder[0]!,
    );
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("keeps answers that were persisted before a reload", async () => {
    api.persist.forminfo = {
      difficulty_rating: "1 - Easy",
      enjoyment_rating: "",
      feedback: "",
      issues: "",
    };
    await mount();

    expect(form().difficulty_rating).toBe("1 - Easy");
  });

  it("registers an autofill that enables finish", async () => {
    const wrapper = await mount();
    expect(api.setAutofill).toHaveBeenCalledTimes(1);

    shared.autofill!();
    await nextTick();

    expect(form().difficulty_rating).toBe("0 - Very Easy");
    expect(wrapper.find("[data-smile=finish]").exists()).toBe(true);
  });
});
