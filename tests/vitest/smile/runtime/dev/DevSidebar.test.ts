import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { ref } from "vue";

import DevSidebar from "../../../../../modules/smile/runtime/dev/developer/DevSidebar.vue";

// The three panels have their own tests; here they are stubs, and the
// dashboard sidebar is a plain wrapper that records its collapsed binding.
const { panels } = vi.hoisted(() => ({
  panels: { sidebarCollapsed: { value: false } },
}));

vi.mock("../../../../../modules/smile/runtime/dev/developer/useDevPanels", () => ({
  useDevPanels: () => panels,
}));

describe("DevSidebar", () => {
  it("holds the participant, randomization and stepper panels", () => {
    panels.sidebarCollapsed = ref(true);
    const wrapper = mount(DevSidebar, {
      global: {
        stubs: {
          UDashboardSidebar: {
            props: ["collapsed", "side"],
            template: "<aside :data-collapsed='collapsed' :data-side='side'><slot /></aside>",
          },
          DatabaseInfoPanel: { template: "<div data-smile='participant-panel' />" },
          RandomizationPanel: { template: "<div data-smile='randomization-panel' />" },
          StateTreeViewer: { template: "<div data-smile='stepper-panel' />" },
        },
      },
    });

    expect(wrapper.find("[data-smile=participant-panel]").exists()).toBe(true);
    expect(wrapper.find("[data-smile=randomization-panel]").exists()).toBe(true);
    expect(wrapper.find("[data-smile=stepper-panel]").exists()).toBe(true);

    const sidebar = wrapper.find("aside");
    expect(sidebar.attributes("data-side")).toBe("right");
    expect(sidebar.attributes("data-collapsed")).toBe("true");
  });
});
