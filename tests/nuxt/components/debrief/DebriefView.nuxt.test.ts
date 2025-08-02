import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { h } from "vue";

import DebriefView from "../../../../modules/smile/runtime/components/debrief/DebriefView.vue";

const { api } = vi.hoisted(() => ({
  api: {
    goNextView: vi.fn(),
  },
}));

mockNuxtImport("useViewAPI", () => () => api);

describe("DebriefView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the study's debrief text from its slot", async () => {
    const wrapper = await mountSuspended(DebriefView, {
      slots: {
        default: () => [h("p", { "data-smile": "debrief-text" }, "Thank you for taking part.")],
      },
    });

    expect(wrapper.find("[data-smile=debrief-text]").text()).toBe("Thank you for taking part.");
  });

  it("advances the timeline on next", async () => {
    const wrapper = await mountSuspended(DebriefView);

    await wrapper.find("[data-smile=next]").trigger("click");

    expect(api.goNextView).toHaveBeenCalledTimes(1);
  });
});
