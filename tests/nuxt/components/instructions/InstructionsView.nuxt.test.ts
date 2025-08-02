import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { h } from "vue";

import InstructionsView from "../../../../modules/smile/runtime/components/instructions/InstructionsView.vue";

// The view API is auto-imported in the app; the test replaces it with the
// two members the view touches.
const { api } = vi.hoisted(() => ({
  api: {
    getConditionByName: vi.fn(),
    goNextView: vi.fn(),
  },
}));

mockNuxtImport("useViewAPI", () => () => api);

describe("InstructionsView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.getConditionByName.mockReturnValue(undefined);
  });

  it("hands the instructionsVersion condition to its slot", async () => {
    api.getConditionByName.mockReturnValue("2");
    const wrapper = await mountSuspended(InstructionsView, {
      slots: {
        default: ({ version }: { version: unknown }) => [
          h("p", { "data-smile": "custom" }, `version ${String(version)}`),
        ],
      },
    });

    expect(api.getConditionByName).toHaveBeenCalledWith("instructionsVersion");
    expect(wrapper.find("[data-smile=custom]").text()).toBe("version 2");
    expect(wrapper.find("[data-smile=instructions-text]").exists()).toBe(false);
  });

  it("shows a placeholder when no condition is set and no slot is given", async () => {
    const wrapper = await mountSuspended(InstructionsView);

    expect(wrapper.find("h1").text()).toBe("Instructions");
    expect(wrapper.find("[data-smile=instructions-text]").text()).toBe("no condition set");
  });

  it("advances the timeline on next", async () => {
    const wrapper = await mountSuspended(InstructionsView);

    await wrapper.find("[data-smile=next]").trigger("click");

    expect(api.goNextView).toHaveBeenCalledTimes(1);
  });
});
