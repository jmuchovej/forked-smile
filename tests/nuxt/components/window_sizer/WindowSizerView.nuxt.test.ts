import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";

import WindowSizerView from "../../../../modules/smile/runtime/components/window_sizer/WindowSizerView.vue";

const { api } = vi.hoisted(() => ({
  api: {
    verifyVisibility: vi.fn(),
    goNextView: vi.fn(),
  },
}));

mockNuxtImport("useViewAPI", () => () => api);

describe("WindowSizerView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("draws a box of the default 800 by 600 pixels", async () => {
    const wrapper = await mountSuspended(WindowSizerView);
    const style = wrapper.find("[data-smile=sizer-box]").attributes("style") ?? "";

    expect(style).toContain("width: 800px");
    expect(style).toContain("height: 600px");
  });

  it("draws a box of the configured size", async () => {
    const wrapper = await mountSuspended(WindowSizerView, { props: { width: 1024, height: 768 } });
    const style = wrapper.find("[data-smile=sizer-box]").attributes("style") ?? "";

    expect(style).toContain("width: 1024px");
    expect(style).toContain("height: 768px");
  });

  it("marks visibility verified and advances on confirm", async () => {
    const wrapper = await mountSuspended(WindowSizerView);

    await wrapper.find("[data-smile=confirm]").trigger("click");

    expect(api.verifyVisibility).toHaveBeenCalledWith(true);
    expect(api.goNextView).toHaveBeenCalledTimes(1);
    const order = [api.verifyVisibility, api.goNextView].map(
      (fn) => fn.mock.invocationCallOrder[0],
    );
    expect(order[0]).toBeLessThan(order[1]!);
  });

  it("shows the re-adjust wording and no confirm action when triggered", async () => {
    const wrapper = await mountSuspended(WindowSizerView, { props: { triggered: true } });

    expect(wrapper.find("[data-smile=readjust]").text()).toContain("re-adjust the size");
    expect(wrapper.find("[data-smile=confirm]").exists()).toBe(false);
  });
});
