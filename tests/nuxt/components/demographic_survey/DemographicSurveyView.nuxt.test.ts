import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";

import DemographicSurveyView from "../../../../modules/smile/runtime/components/demographic_survey/DemographicSurveyView.vue";

// The view API stand-in: a three-step position the view moves with next and
// prev, persisted variables backed by a reactive object that outlives a
// remount, the captured autofill, and the recording and navigation spies.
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
  dob: "1990-04-01",
  gender: "Female",
  race: "Asian",
  hispanic: "No",
  fluent_english: "Yes",
};
const PAGE_TWO: Form = {
  normal_vision: "Yes",
  color_blind: "No",
  learning_disability: "No",
  neurodevelopmental_disorder: "No",
  psychiatric_disorder: "No",
};
const PAGE_THREE: Form = {
  country: "Canada",
  zipcode: "",
  education_level: "Undergraduate Degree (BA/BS/Other)",
  household_income: "$40,000–$59,999",
};

const mounted: Array<Awaited<ReturnType<typeof mountSuspended>>> = [];
const mount = async () => {
  const wrapper = await mountSuspended(DemographicSurveyView);
  mounted.push(wrapper);
  return wrapper;
};

describe("DemographicSurveyView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    reset();
  });

  afterEach(() => {
    for (const wrapper of mounted.splice(0)) wrapper.unmount();
  });

  it("keeps continue away until the date of birth is entered", async () => {
    const wrapper = await mount();

    expect(wrapper.find("h3").text()).toContain("Demographic Information");
    Object.assign(form(), { ...PAGE_ONE, dob: "" });
    await nextTick();
    expect(wrapper.find("[data-smile=continue]").exists()).toBe(false);

    form().dob = "1990-04-01";
    await nextTick();
    expect(wrapper.find("[data-smile=continue]").exists()).toBe(true);
  });

  it("lets the household page finish with an empty postal code", async () => {
    const wrapper = await mount();
    Object.assign(form(), PAGE_ONE);
    await nextTick();
    await wrapper.find("[data-smile=continue]").trigger("click");
    Object.assign(form(), PAGE_TWO);
    await nextTick();
    await wrapper.find("[data-smile=continue]").trigger("click");
    expect(wrapper.find("[data-smile=page-three]").exists()).toBe(true);
    expect(wrapper.find("[data-smile=finish]").exists()).toBe(false);

    Object.assign(form(), PAGE_THREE);
    await nextTick();
    expect(form().zipcode).toBe("");
    expect(wrapper.find("[data-smile=finish]").exists()).toBe(true);
  });

  it("records the fourteen fields as demographicForm and advances on finish", async () => {
    const wrapper = await mount();
    Object.assign(form(), PAGE_ONE);
    await nextTick();
    await wrapper.find("[data-smile=continue]").trigger("click");
    Object.assign(form(), PAGE_TWO);
    await nextTick();
    await wrapper.find("[data-smile=continue]").trigger("click");
    Object.assign(form(), PAGE_THREE);
    await nextTick();

    await wrapper.find("[data-smile=finish]").trigger("click");

    expect(api.recordForm).toHaveBeenCalledTimes(1);
    const [name, recorded] = api.recordForm.mock.calls[0]!;
    expect(name).toBe("demographicForm");
    expect(Object.keys(recorded as Form)).toHaveLength(14);
    expect(recorded).toMatchObject({ ...PAGE_ONE, ...PAGE_TWO, ...PAGE_THREE });
    expect(api.goNextView).toHaveBeenCalledTimes(1);
  });

  it("brings persisted answers back after a remount", async () => {
    const first = await mount();
    Object.assign(form(), { gender: "Other", race: "Mixed Race" });
    await nextTick();
    first.unmount();
    mounted.splice(0);

    await mount();

    expect(form().gender).toBe("Other");
    expect(form().race).toBe("Mixed Race");
  });

  it("completes all three pages from the development autofill", async () => {
    const wrapper = await mount();
    expect(api.setAutofill).toHaveBeenCalledTimes(1);

    shared.autofill!();
    await nextTick();

    await wrapper.find("[data-smile=continue]").trigger("click");
    await wrapper.find("[data-smile=continue]").trigger("click");
    expect(wrapper.find("[data-smile=page-three]").exists()).toBe(true);
    expect(wrapper.find("[data-smile=finish]").exists()).toBe(true);
  });
});
