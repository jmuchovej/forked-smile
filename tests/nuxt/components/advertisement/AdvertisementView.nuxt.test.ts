import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { h } from "vue";

import AdvertisementView from "../../../../modules/smile/runtime/components/advertisement/AdvertisementView.vue";

const { api } = vi.hoisted(() => ({
  api: {
    goNextView: vi.fn(),
    preloadImages: vi.fn(),
    preloadVideos: vi.fn(),
  },
}));

mockNuxtImport("useViewAPI", () => () => api);

describe("AdvertisementView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the invitation", async () => {
    const wrapper = await mountSuspended(AdvertisementView);

    expect(wrapper.html()).toContain("Please help us");
  });

  it("preloads the listed assets and advances on begin", async () => {
    const wrapper = await mountSuspended(AdvertisementView, {
      props: { preload: { images: ["/a.png", "/b.png"], videos: ["/c.mp4"] } },
    });

    await wrapper.find("#begintask").trigger("click");

    expect(api.preloadImages).toHaveBeenCalledWith(["/a.png", "/b.png"]);
    expect(api.preloadVideos).toHaveBeenCalledWith(["/c.mp4"]);
    expect(api.goNextView).toHaveBeenCalledTimes(1);
  });

  it("preloads nothing when no assets are listed", async () => {
    const wrapper = await mountSuspended(AdvertisementView);

    await wrapper.find("#begintask").trigger("click");

    expect(api.preloadImages).not.toHaveBeenCalled();
    expect(api.preloadVideos).not.toHaveBeenCalled();
    expect(api.goNextView).toHaveBeenCalledTimes(1);
  });

  it("shows the given image and lets a page replace the text", async () => {
    const wrapper = await mountSuspended(AdvertisementView, {
      props: { image: "/brain.svg" },
      slots: { default: () => [h("h1", { "data-smile": "custom" }, "Join our study")] },
    });

    expect(wrapper.find("[data-smile=image]").attributes("src")).toBe("/brain.svg");
    expect(wrapper.find("[data-smile=custom]").text()).toBe("Join our study");
    expect(wrapper.html()).not.toContain("Please help us");
  });

  it("shows no image without one", async () => {
    const wrapper = await mountSuspended(AdvertisementView);

    expect(wrapper.find("[data-smile=image]").exists()).toBe(false);
  });
});
