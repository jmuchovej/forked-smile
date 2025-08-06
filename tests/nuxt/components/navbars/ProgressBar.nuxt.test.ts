import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ProgressBar from "../../../../modules/smile/runtime/components/navbars/ProgressBar.vue";

// The timeline stand-in exposes the two members the bar reads.
const { timeline } = await vi.hoisted(async () => {
  const { ref } = await import("vue");
  return { timeline: { index: ref(2), length: 10 } };
});

mockNuxtImport("useTimeline", () => () => timeline);

const progress = (wrapper: Awaited<ReturnType<typeof mountSuspended>>) =>
  wrapper.find("[role=progressbar]");

describe("ProgressBar", () => {
  beforeEach(() => {
    timeline.index.value = 2;
  });

  it("shows the one-based position over the timeline length", async () => {
    const wrapper = await mountSuspended(ProgressBar);

    expect(progress(wrapper).attributes("aria-valuenow")).toBe("3");
    expect(progress(wrapper).attributes("aria-valuemax")).toBe("10");
  });

  it("shows no progress on a route outside the timeline", async () => {
    timeline.index.value = -1;
    const wrapper = await mountSuspended(ProgressBar);

    expect(progress(wrapper).attributes("aria-valuenow")).toBe("0");
  });
});
