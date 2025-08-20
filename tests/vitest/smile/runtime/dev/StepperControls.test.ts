import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { reactive } from "vue";

import StepperControls from "../../../../../modules/smile/runtime/dev/developer/StepperControls.vue";

// The controls read the view API through Nuxt's auto-import, which the root
// Vitest run has no build for; a global stands in.
const mountWith = (viewProvidesStepper: boolean) => {
  const api = reactive({
    store: { dev: { viewProvidesStepper } },
    pathString: "trials/1",
    hasSteps: () => viewProvidesStepper,
    hasPrevStep: () => viewProvidesStepper,
    hasNextStep: () => viewProvidesStepper,
    goPrevStep: vi.fn(),
    goNextStep: vi.fn(),
  });
  vi.stubGlobal("useViewAPI", () => api);

  const wrapper = mount(StepperControls, {
    global: {
      stubs: {
        UIcon: { props: ["name"], template: "<i :data-icon='name' />" },
        // Attributes and the click listener fall through to the button root.
        UButton: { props: ["icon"], template: "<button :data-icon='icon'><slot /></button>" },
        UButtonGroup: { template: "<div><slot /></div>" },
        UBadge: { template: "<span><slot /></span>" },
        UTooltip: { template: "<div><slot /></div>" },
        FAIcon: true,
      },
    },
  });
  return { wrapper, api };
};

describe("StepperControls", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("disables both controls when the view has no stepper", () => {
    const { wrapper } = mountWith(false);

    expect(wrapper.find("[data-smile=prev-step]").attributes("disabled")).toBeDefined();
    const path = wrapper.find("[data-smile=step-path]");
    expect(path.classes()).toContain("opacity-50");
    expect(path.find("i").attributes("data-icon")).toBe("i-lucide-circle-minus");
  });

  it("shows the path and steps back when a stepper is present", async () => {
    const { wrapper, api } = mountWith(true);

    expect(wrapper.find("[data-smile=step-path]").text()).toBe("trials/1");
    expect(wrapper.find("[data-smile=prev-step]").attributes("disabled")).toBeUndefined();

    await wrapper.find("[data-smile=prev-step]").trigger("click");
    expect(api.goPrevStep).toHaveBeenCalledTimes(1);
  });

  it("steps forward with a stepper present and not without one", async () => {
    const without = mountWith(false);
    expect(without.wrapper.find("[data-smile=next-step]").attributes("disabled")).toBeDefined();

    const { wrapper, api } = mountWith(true);
    await wrapper.find("[data-smile=next-step]").trigger("click");
    expect(api.goNextStep).toHaveBeenCalledTimes(1);
  });
});
