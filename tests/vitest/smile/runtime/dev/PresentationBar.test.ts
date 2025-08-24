import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import PresentationBar from "../../../../../modules/smile/runtime/dev/presentation/PresentationBar.vue";

// The two controls have their own tests; here they are stubs, and the bar is
// checked for holding exactly them.
describe("PresentationBar", () => {
  it("holds the home reset and the QR code and nothing from developer mode", () => {
    const wrapper = mount(PresentationBar, {
      global: {
        stubs: {
          ResetButton: {
            props: { home: Boolean },
            template: "<button data-smile='reset' :data-home='home' />",
          },
          QRCodeButton: { template: "<button data-smile='qr-button' />" },
          UBadge: { template: "<span><slot /></span>" },
        },
      },
    });

    expect(wrapper.find("[data-smile=reset]").attributes("data-home")).toBe("true");
    expect(wrapper.find("[data-smile=qr-button]").exists()).toBe(true);
    expect(wrapper.text()).toContain("PRESENTATION");

    for (const name of [
      "DevBar",
      "DevSidebar",
      "LogPanel",
      "StepperControls",
      "ViewNavButtons",
      "PanelsButton",
      "DatabaseButton",
    ]) {
      expect(wrapper.findComponent({ name }).exists(), name).toBe(false);
    }
  });
});
