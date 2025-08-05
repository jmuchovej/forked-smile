import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";

import WithdrawView from "../../../../modules/smile/runtime/components/withdraw/WithdrawView.vue";

const { api } = vi.hoisted(() => ({
  api: {
    saveData: vi.fn(),
    getRecruitmentService: vi.fn(() => "web"),
    store: { browserPersisted: { withdrawn: true } },
  },
}));

mockNuxtImport("useAPI", () => () => api);

describe("WithdrawView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.getRecruitmentService.mockReturnValue("web");
    api.store.browserPersisted.withdrawn = true;
  });

  it("forces a data save on entry and confirms the withdrawal", async () => {
    const wrapper = await mountSuspended(WithdrawView);

    expect(api.saveData).toHaveBeenCalledWith(true);
    expect(wrapper.find("h1").text()).toContain("successfully withdrawn");
  });

  it("names the Prolific study in the notice", async () => {
    api.getRecruitmentService.mockReturnValue("prolific");
    const wrapper = await mountSuspended(WithdrawView);

    expect(wrapper.text()).toContain("withdraw from our Prolific study");
  });

  it("names the web study in the notice", async () => {
    const wrapper = await mountSuspended(WithdrawView);

    expect(wrapper.text()).toContain("withdraw from our web study");
  });

  it("shows no notice when the participant is not marked withdrawn", async () => {
    api.store.browserPersisted.withdrawn = false;
    const wrapper = await mountSuspended(WithdrawView);

    expect(wrapper.text()).not.toContain("Notice about withdraw");
  });
});
