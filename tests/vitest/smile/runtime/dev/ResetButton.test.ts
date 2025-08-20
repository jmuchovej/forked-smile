import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { navigateTo } from "#app";

import ResetButton from "../../../../../modules/smile/runtime/dev/developer/ResetButton.vue";

// The button reads the API through Nuxt's auto-import, which the root
// Vitest run has no build for; a global stands in. Navigation is captured.
vi.mock("#app", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  navigateTo: vi.fn(async () => undefined),
}));

let api: { resetLocalState: ReturnType<typeof vi.fn> };

const mountButton = (props: { home?: boolean } = {}) =>
  mount(ResetButton, {
    props,
    global: {
      stubs: {
        UButton: { template: "<button><slot /></button>" },
        UTooltip: { template: "<div><slot /></div>" },
      },
    },
  });

describe("ResetButton", () => {
  beforeEach(() => {
    vi.mocked(navigateTo).mockClear();
    api = { resetLocalState: vi.fn() };
    vi.stubGlobal("useAPI", () => api);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("resets the local state and, with home, returns to the landing page", async () => {
    const wrapper = mountButton({ home: true });

    await wrapper.find("[data-smile=reset]").trigger("click");
    await flushPromises();

    expect(api.resetLocalState).toHaveBeenCalledTimes(1);
    expect(navigateTo).toHaveBeenCalledWith("/");
  });

  it("only resets without home", async () => {
    const wrapper = mountButton();

    await wrapper.find("[data-smile=reset]").trigger("click");
    await flushPromises();

    expect(api.resetLocalState).toHaveBeenCalledTimes(1);
    expect(navigateTo).not.toHaveBeenCalled();
  });
});
