import { mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";

import PanelsButton from "../../../../../modules/smile/runtime/dev/developer/PanelsButton.vue";
import type { DevPanelLayout } from "../../../../../modules/smile/runtime/dev/developer/useDevPanels";

// The button only reads the layout and cycles it; the composable is a stand-in.
const { panels } = vi.hoisted(() => ({
  panels: { layout: { value: "both" as DevPanelLayout }, cycle: vi.fn() },
}));

vi.mock("../../../../../modules/smile/runtime/dev/developer/useDevPanels", () => ({
  useDevPanels: () => panels,
}));

const mountWith = (layout: DevPanelLayout) => {
  panels.layout = ref(layout);
  return mount(PanelsButton, {
    global: {
      stubs: {
        UButton: { props: ["icon"], template: "<button :data-icon='icon'><slot /></button>" },
        UTooltip: { props: ["text"], template: "<div :data-tooltip='text'><slot /></div>" },
      },
    },
  });
};

describe("PanelsButton", () => {
  beforeEach(() => {
    panels.cycle.mockClear();
  });

  it("cycles the panels when clicked", async () => {
    const wrapper = mountWith("both");

    await wrapper.find("button").trigger("click");

    expect(panels.cycle).toHaveBeenCalledTimes(1);
  });

  it("shows the glyph for both panels open", () => {
    const wrapper = mountWith("both");

    expect(wrapper.find("[data-smile=panels]").attributes("data-icon")).toBe(
      "i-lucide-panels-right-bottom",
    );
    expect(wrapper.find("[data-tooltip]").attributes("data-tooltip")).toBe("Both panels visible");
  });

  it("shows the glyph for the sidebar alone", () => {
    const wrapper = mountWith("sidebar");

    expect(wrapper.find("[data-smile=panels]").attributes("data-icon")).toBe(
      "i-lucide-panel-right",
    );
    expect(wrapper.find("[data-tooltip]").attributes("data-tooltip")).toBe("Sidebar visible");
  });
});
