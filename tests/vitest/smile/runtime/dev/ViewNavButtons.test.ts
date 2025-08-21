import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { computed, ref } from "vue";

import ViewNavButtons from "../../../../../modules/smile/runtime/dev/developer/ViewNavButtons.vue";

// The buttons read the view API and the timeline through Nuxt's auto-imports,
// which the root Vitest run has no build for; globals stand in.
const mountWith = (options: { hasAutofill: boolean; hasPrev: boolean; hasNext: boolean }) => {
  const api = { hasAutofill: () => options.hasAutofill, autofill: vi.fn() };
  const timeline = {
    hasPrev: computed(() => options.hasPrev),
    hasNext: computed(() => options.hasNext),
    goPrev: vi.fn(async () => true),
    goNext: vi.fn(async () => true),
    current: ref(null),
  };
  vi.stubGlobal("useViewAPI", () => api);
  vi.stubGlobal("useTimeline", () => timeline);

  const wrapper = mount(ViewNavButtons, {
    global: {
      stubs: {
        UButton: { props: ["icon"], template: "<button :data-icon='icon'><slot /></button>" },
        UButtonGroup: { template: "<div><slot /></div>" },
        UTooltip: { props: ["text"], template: "<div :data-tooltip='text'><slot /></div>" },
      },
    },
  });
  return { wrapper, api, timeline };
};

describe("ViewNavButtons", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("disables the autofill button without a form and names why", () => {
    const { wrapper } = mountWith({ hasAutofill: false, hasPrev: false, hasNext: true });

    const autofill = wrapper.find("[data-smile=autofill]");
    expect(autofill.attributes("disabled")).toBeDefined();
    expect(wrapper.find("[data-tooltip]").attributes("data-tooltip")).toBe("No form to autofill");
    expect(wrapper.find("[data-smile=prev-view]").attributes("disabled")).toBeDefined();
    expect(wrapper.find("[data-smile=next-view]").attributes("disabled")).toBeUndefined();
  });

  it("autofills when a form offers it and steps the timeline", async () => {
    const { wrapper, api, timeline } = mountWith({
      hasAutofill: true,
      hasPrev: true,
      hasNext: true,
    });

    await wrapper.find("[data-smile=autofill]").trigger("click");
    expect(api.autofill).toHaveBeenCalledTimes(1);

    await wrapper.find("[data-smile=next-view]").trigger("click");
    expect(timeline.goNext).toHaveBeenCalledTimes(1);

    await wrapper.find("[data-smile=prev-view]").trigger("click");
    expect(timeline.goPrev).toHaveBeenCalledTimes(1);
  });
});
