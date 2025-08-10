import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";

import ThanksView from "../../../../modules/smile/runtime/components/thanks/ThanksView.vue";

// The browser clipboard, which VueUse's useClipboard writes through.
const writeText = vi.fn(async () => {});
Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });

const { api, reset } = await vi.hoisted(async () => {
  const { reactive } = await import("vue");
  const api = reactive({
    data: { trialNum: 3, studyData: [{ rt: 512 }] } as Record<string, unknown>,
    store: { browserPersisted: { withdrawn: false, done: true } },
    config: { project: { anonymousMode: false } },
    log: { debug: vi.fn() },
    saveData: vi.fn(),
    setCompletionCode: vi.fn(),
    getRecruitmentService: vi.fn(() => "web"),
  });
  const reset = () => {
    api.data = { trialNum: 3, studyData: [{ rt: 512 }] };
    api.store.browserPersisted.withdrawn = false;
    api.store.browserPersisted.done = true;
    api.getRecruitmentService.mockReturnValue("web");
  };
  return { api, reset };
});

mockNuxtImport("useAPI", () => () => api);

const mounted: Array<Awaited<ReturnType<typeof mountSuspended>>> = [];
const mount = async () => {
  const wrapper = await mountSuspended(ThanksView);
  mounted.push(wrapper);
  return wrapper;
};
const recordedCode = () => api.setCompletionCode.mock.calls.at(-1)![0] as string;

describe("ThanksView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    reset();
  });

  afterEach(() => {
    for (const wrapper of mounted.splice(0)) wrapper.unmount();
  });

  it("forces a save and records a 22-character code ending in oo for a done participant", async () => {
    await mount();

    expect(api.saveData).toHaveBeenCalledWith(true);
    expect(recordedCode()).toHaveLength(22);
    expect(recordedCode()).toMatch(/oo$/);
  });

  it("ends the code in xx for a withdrawn participant", async () => {
    api.store.browserPersisted.withdrawn = true;
    await mount();

    expect(recordedCode()).toMatch(/xx$/);
  });

  it("derives the same code from the same data and a different one from different data", async () => {
    await mount();
    const first = recordedCode();
    await mount();
    expect(recordedCode()).toBe(first);

    api.data = { trialNum: 4, studyData: [{ rt: 512 }, { rt: 640 }] };
    await mount();
    expect(recordedCode()).not.toBe(first);
  });

  it("offers Prolific a submission link carrying the code", async () => {
    api.getRecruitmentService.mockReturnValue("prolific");
    const wrapper = await mount();

    expect(wrapper.find("[data-smile=prolific-submit]").attributes("href")).toBe(
      `https://app.prolific.co/submissions/complete?cc=${recordedCode()}`,
    );
    expect(wrapper.find("[data-smile=copy-code]").exists()).toBe(false);
  });

  it("shows CloudResearch the code and copies it to the clipboard", async () => {
    api.getRecruitmentService.mockReturnValue("cloudresearch");
    const wrapper = await mount();

    expect(wrapper.find("[data-smile=code]").text()).toBe(recordedCode());
    await wrapper.find("[data-smile=copy]").trigger("click");
    await nextTick();

    expect(writeText).toHaveBeenCalledWith(recordedCode());
  });

  it("thanks a web participant without a code", async () => {
    const wrapper = await mount();

    expect(wrapper.find("[data-smile=web]").text()).toContain("successfully recorded");
    expect(wrapper.find("[data-smile=code]").exists()).toBe(false);
  });
});
