import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { reactive } from "vue";

import DatabaseButton from "../../../../../modules/smile/runtime/dev/developer/DatabaseButton.vue";

// The button reads the API through Nuxt's auto-import, which the root
// Vitest run has no build for; a global stands in over a reactive store.
const mountWith = (state: { dbConnected: boolean; dbChanges: boolean; approxDataSize: number }) => {
  const store = reactive({
    browserEphemeral: { dbConnected: state.dbConnected, dbChanges: state.dbChanges },
    browserPersisted: { approxDataSize: state.approxDataSize },
  });
  vi.stubGlobal("useAPI", () => ({ store }));

  return mount(DatabaseButton, {
    global: {
      stubs: {
        UIcon: { props: ["name"], template: "<i :data-icon='name' />" },
        UButton: { template: "<button><slot /></button>" },
        USeparator: { template: "<hr />" },
        UTooltip: { props: ["text"], template: "<div :data-tooltip='text'><slot /></div>" },
      },
    },
  });
};

describe("DatabaseButton", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("describes a disconnected service", () => {
    const wrapper = mountWith({ dbConnected: false, dbChanges: true, approxDataSize: 0 });

    expect(wrapper.find("[data-tooltip]").attributes("data-tooltip")).toBe(
      "Database not connected | Unsynced data ",
    );
    expect(wrapper.find("[data-smile=connection]").classes()).toContain("text-error");
    expect(wrapper.find("[data-smile=sync]").classes()).toContain("text-muted");
  });

  it("describes a connected service with unsynced data and its usage", () => {
    const wrapper = mountWith({ dbConnected: true, dbChanges: true, approxDataSize: 10_486 });

    expect(wrapper.find("[data-tooltip]").attributes("data-tooltip")).toBe(
      "Database connected | Unsynced data | 0.01% data used",
    );
    expect(wrapper.find("[data-smile=connection]").classes()).toContain("text-success");
    expect(wrapper.find("[data-smile=sync]").classes()).toContain("text-warning");
    expect(wrapper.text()).toContain("0.01%");
  });
});
