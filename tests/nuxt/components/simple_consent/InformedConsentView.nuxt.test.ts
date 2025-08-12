import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";

import InformedConsentView from "../../../../modules/smile/runtime/components/simple_consent/InformedConsentView.vue";

// The view API stand-in: resolved settings with the project's anonymous
// mode, persisted variables backed by a reactive object, and the advance.
// The demo app registers the study's InformedConsentText component, which
// is what the view shows without slot content; the notice for a study
// without one only appears in an app that has none.
const { api, reset } = await vi.hoisted(async () => {
  const { reactive } = await import("vue");
  const persist = reactive<Record<string, unknown>>({});
  const api = reactive({
    config: { project: { anonymousMode: false } },
    persist: Object.assign(persist, { isDefined: (key: string) => key in persist }),
    goNextView: vi.fn(),
  });
  const reset = () => {
    for (const key of Object.keys(persist)) if (key !== "isDefined") delete persist[key];
    api.config.project.anonymousMode = false;
  };
  return { api, reset };
});

mockNuxtImport("useViewAPI", () => () => api);

// UCheckbox forwards attributes to the control itself, a button with the checkbox role.
const agreeControl = (wrapper: Awaited<ReturnType<typeof mountSuspended>>) =>
  wrapper.find("[data-smile=agree]");

describe("InformedConsentView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    reset();
  });

  it("hides continue until the participant agrees, then persists the agreement", async () => {
    const wrapper = await mountSuspended(InformedConsentView);

    expect(wrapper.find("[data-smile=consent-text]").text()).toContain(
      "Informed Consent Statement",
    );
    expect(api.persist.agree).toBe(false);
    expect(wrapper.find("[data-smile=continue]").exists()).toBe(false);

    await agreeControl(wrapper).trigger("click");
    await nextTick();

    expect(api.persist.agree).toBe(true);
    expect(wrapper.find("[data-smile=continue]").exists()).toBe(true);

    await wrapper.find("[data-smile=continue]").trigger("click");
    expect(api.goNextView).toHaveBeenCalledTimes(1);
  });

  it("shows continue right away when the agreement was persisted", async () => {
    api.persist.agree = true;
    const wrapper = await mountSuspended(InformedConsentView);

    expect(wrapper.find("[data-smile=continue]").exists()).toBe(true);
  });

  it("renders slot content in place of the study component", async () => {
    const wrapper = await mountSuspended(InformedConsentView, {
      slots: { default: () => [h("p", { "data-smile": "inline-consent" }, "Inline consent text")] },
    });

    expect(wrapper.find("[data-smile=inline-consent]").text()).toBe("Inline consent text");
    expect(wrapper.find("[data-smile=consent-text]").text()).not.toContain(
      "Informed Consent Statement",
    );
  });

  it("skips itself in anonymous mode", async () => {
    api.config.project.anonymousMode = true;
    const wrapper = await mountSuspended(InformedConsentView);

    expect(api.goNextView).toHaveBeenCalledTimes(1);
    expect(wrapper.find("[data-smile=consent]").exists()).toBe(false);
  });
});
