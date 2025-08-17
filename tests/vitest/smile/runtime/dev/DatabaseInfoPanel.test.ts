import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reactive } from "vue";

import DatabaseInfoPanel from "../../../../../modules/smile/runtime/dev/developer/DatabaseInfoPanel.vue";
import { resolveSmileSettings } from "../../../../../modules/smile/runtime/settings";

// The panel reads the store, the API and the settings through Nuxt's
// auto-imports, which the root Vitest run has no build for; globals stand in.
const makeStore = () =>
  reactive({
    browserPersisted: {
      knownUser: true,
      lastRoute: "consent",
      docRef: "abc123",
      consented: false,
      withdrawn: false,
      done: false,
      totalWrites: 7,
      lastWrite: Date.now() - 5_000,
      approxDataSize: 10_486,
    },
    browserEphemeral: {
      dbConnected: true,
      dbChanges: false,
      urls: { web: "#/welcome", prolific: "#/welcome/prolific" },
    },
    data: { recruitmentService: "web" },
  });

type Store = ReturnType<typeof makeStore>;

let store: Store;
let api: { store: Store; connectDB: ReturnType<typeof vi.fn> };

const settings = resolveSmileSettings({
  mode: "development",
  project: { name: "demo", ref: "demo-ref", maxWrites: 1000 },
  firebase: { projectId: "demo-project" },
} as never);

const mountPanel = () =>
  mount(DatabaseInfoPanel, {
    global: {
      stubs: {
        UIcon: { props: ["name"], template: "<i :data-icon='name' />" },
        USwitch: {
          props: ["modelValue", "label"],
          emits: ["update:modelValue"],
          template:
            "<label><input type='checkbox' :checked='modelValue' @change='$emit(\"update:modelValue\", $event.target.checked)' />{{ label }}</label>",
        },
        USelect: {
          props: ["modelValue", "items"],
          emits: ["update:modelValue"],
          template:
            "<select :value='modelValue' @change='$emit(\"update:modelValue\", $event.target.value)'><option v-for='item in items' :key='item' :value='item'>{{ item }}</option></select>",
        },
        // The console link is a link-styled button; `to` becomes the stub's href.
        UButton: {
          props: ["to", "icon"],
          template: "<a :href='to' :data-icon='icon'><slot /></a>",
        },
      },
    },
  });

describe("DatabaseInfoPanel", () => {
  beforeEach(() => {
    store = makeStore();
    api = { store, connectDB: vi.fn() };
    vi.stubGlobal("useAPI", () => api);
    vi.stubGlobal("useSmileStore", () => store);
    vi.stubGlobal("useSmileSettings", () => settings);
    vi.stubGlobal("useSmileConfig", () => ({ experiment: { autoSave: true } }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows the write count against the maximum and links to the document's console page", () => {
    const wrapper = mountPanel();

    expect(wrapper.find("[data-smile=writes]").text()).toBe("7 out of 1000 max");

    const link = wrapper.find("[data-smile=console-link]");
    expect(link.attributes("href")).toBe(
      "https://console.firebase.google.com/u/0/project/demo-project/firestore/data/~2Ftesting~2Fdemo-ref~2Fdata~2Fabc123",
    );
    expect(wrapper.text()).toContain("development");
    expect(wrapper.text()).toContain("demo-project");
    expect(wrapper.text()).toContain("secs ago");
  });

  it("lists the recruitment services and records the chosen one", async () => {
    const wrapper = mountPanel();

    const select = wrapper.find("[data-smile=service]");
    expect(select.findAll("option").map((option) => option.text())).toEqual(["web", "prolific"]);
    expect((select.element as HTMLSelectElement).value).toBe("web");

    await select.setValue("prolific");
    expect(store.data.recruitmentService).toBe("prolific");
  });

  it("shows the session stages and flips the consent flag from its switch", async () => {
    const wrapper = mountPanel();

    expect(wrapper.find("[data-smile=stage-known]").text()).toBe("Known user.");
    expect(wrapper.find("[data-smile=stage-connected]").text()).toBe("Connected.");
    expect(wrapper.find("[data-smile=stage-synced]").text()).toBe("Database is synced.");

    await wrapper.find("[data-smile=flag-consented] input").setValue(true);
    expect(store.browserPersisted.consented).toBe(true);

    await wrapper.find("[data-smile=stage-connected]").trigger("click");
    expect(api.connectDB).toHaveBeenCalledTimes(1);
  });

  it("drops the console link without a document and reports the data size", async () => {
    store.browserPersisted.docRef = null as unknown as string;
    store.browserEphemeral.dbConnected = false;
    const wrapper = mountPanel();

    expect(wrapper.find("[data-smile=console-link]").exists()).toBe(false);
    expect(wrapper.text()).toContain("Never happened");
    expect(wrapper.find("[data-smile=data-size]").text()).toContain("(0.01%)");
  });
});
