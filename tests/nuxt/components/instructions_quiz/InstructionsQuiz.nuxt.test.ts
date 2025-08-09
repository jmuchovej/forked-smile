import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick, ref } from "vue";

import { useRoute, useRouter } from "#app";

import InstructionsQuiz from "../../../../modules/smile/runtime/components/instructions_quiz/InstructionsQuiz.vue";
import { ViewAPI } from "../../../../modules/smile/runtime/composables/useViewAPI";
import useLog from "../../../../modules/smile/runtime/stores/log";
import useSmileStore from "../../../../modules/smile/runtime/stores/smilestore";

// The quiz drives a real view API over the real stepper and store; only the
// timeline is a stand-in, and the autofill is captured instead of registered.
const { shared, navigateTo } = vi.hoisted(() => ({
  shared: { api: null as ViewAPI | null, autofill: null as (() => void) | null },
  navigateTo: vi.fn(),
}));

mockNuxtImport("navigateTo", () => navigateTo);
mockNuxtImport("useViewAPI", () => () => {
  if (!shared.api) {
    const store = useSmileStore();
    store.browserPersisted.viewSteppers = {};
    store.browserEphemeral.steppers = {};
    const timeline = {
      experimentName: "stroop",
      entries: [],
      tree: null,
      navigation: ref(null),
      current: ref(null),
      index: ref(0),
      length: 1,
      hasNext: ref(true),
      hasPrev: ref(false),
      next: () => null,
      prev: () => null,
      goNext: vi.fn(async () => true),
      goPrev: vi.fn(async () => true),
      goTo: vi.fn(async () => true),
    };
    const api = new ViewAPI(store, useLog(), useRoute(), useRouter(), timeline as never);
    api.setAutofill = (fn) => {
      shared.autofill = fn;
    };
    vi.spyOn(api, "recordData");
    vi.spyOn(api, "goNextView");
    vi.spyOn(api, "clear");
    shared.api = api;
  }
  return shared.api;
});

const QUESTIONS = [
  {
    id: "pg1",
    questions: [
      {
        id: "q1",
        question: "Single choice",
        multiSelect: false,
        answers: ["a", "b"],
        correctAnswer: ["b"],
      },
      {
        id: "q2",
        question: "Multiple choice",
        multiSelect: true,
        answers: ["x", "y", "z"],
        correctAnswer: ["x", "y"],
      },
    ],
  },
  {
    id: "pg2",
    questions: [
      {
        id: "q3",
        question: "Last question",
        multiSelect: false,
        answers: ["1", "2"],
        correctAnswer: ["2"],
      },
    ],
  },
];

const RETURN_TO = "/experiment/stroop/instructions/overview";

const mountQuiz = () =>
  mountSuspended(InstructionsQuiz, {
    props: { questions: QUESTIONS, returnTo: RETURN_TO, randomizeQandA: false },
  });

const api = () => shared.api!;
const answer = async (index: number, value: unknown) => {
  (api().stepData!.questions as Record<string, unknown>[])[index]!.answer = value;
  await nextTick();
};

describe("InstructionsQuiz", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    shared.api = null;
    shared.autofill = null;
  });

  it("gates each page on its answers and labels the last page's action Submit", async () => {
    const wrapper = await mountQuiz();

    expect(api().pathString).toBe("pages/pg1");
    expect(wrapper.findAll("[data-smile=question]")).toHaveLength(2);
    expect(wrapper.find("[data-smile=forward]").exists()).toBe(false);
    expect(wrapper.find("[data-smile=prev]").exists()).toBe(false);

    await answer(0, "b");
    expect(wrapper.find("[data-smile=forward]").exists()).toBe(false);

    await answer(1, ["x"]);
    expect(wrapper.find("[data-smile=forward]").text()).toBe("Next page");

    await wrapper.find("[data-smile=forward]").trigger("click");
    expect(api().pathString).toBe("pages/pg2");
    expect(wrapper.find("[data-smile=prev]").exists()).toBe(true);
    expect(wrapper.find("[data-smile=forward]").exists()).toBe(false);

    await answer(0, "2");
    expect(wrapper.find("[data-smile=forward]").text()).toBe("Submit");
  });

  it("records the submission and passes when every answer is correct, order aside", async () => {
    const wrapper = await mountQuiz();

    await answer(0, "b");
    await answer(1, ["y", "x"]);
    await wrapper.find("[data-smile=forward]").trigger("click");
    await answer(0, "2");
    await wrapper.find("[data-smile=forward]").trigger("click");

    expect(api().recordData).toHaveBeenCalledTimes(1);
    const recorded = vi.mocked(api().recordData).mock.calls[0]![0] as Record<string, unknown>;
    expect(recorded.phase).toBe("INSTRUCTIONS_QUIZ");
    expect(recorded.questions).toHaveLength(2);
    expect(recorded).toHaveProperty("persist");
    expect(wrapper.find("[data-smile=success]").exists()).toBe(true);

    await wrapper.find("[data-smile=begin]").trigger("click");
    expect(api().goNextView).toHaveBeenCalledTimes(1);
  });

  it("shows the retry page on a wrong answer and returns to the instructions", async () => {
    const wrapper = await mountQuiz();
    expect(api().persist.attempts).toBe(1);

    await answer(0, "a");
    await answer(1, ["x", "y"]);
    await wrapper.find("[data-smile=forward]").trigger("click");
    await answer(0, "2");
    await wrapper.find("[data-smile=forward]").trigger("click");

    expect(api().recordData).toHaveBeenCalledTimes(1);
    expect(wrapper.find("[data-smile=retry]").exists()).toBe(true);

    await wrapper.find("[data-smile=retry-action]").trigger("click");
    expect(api().clear).toHaveBeenCalledTimes(1);
    expect(api().persist.attempts).toBe(2);
    expect(navigateTo).toHaveBeenCalledWith(RETURN_TO);
  });

  it("passes after the development autofill", async () => {
    const wrapper = await mountQuiz();

    shared.autofill!();
    api().updateStepper();
    await nextTick();

    expect(wrapper.find("[data-smile=forward]").text()).toBe("Next page");
    await wrapper.find("[data-smile=forward]").trigger("click");
    expect(wrapper.find("[data-smile=forward]").text()).toBe("Submit");
    await wrapper.find("[data-smile=forward]").trigger("click");

    expect(wrapper.find("[data-smile=success]").exists()).toBe(true);
  });
});
