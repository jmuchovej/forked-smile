import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reactive } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";

import RandomizationPanel from "../../../../../modules/smile/runtime/dev/developer/RandomizationPanel.vue";

// The panel reads the store and the API through Nuxt's auto-imports, which
// the root Vitest run has no build for; globals stand in. The router is a
// real one so `useRouter` resolves; its reload is spied on.
const makeStore = () =>
  reactive({
    browserPersisted: {
      seedID: "seed-1",
      useSeed: true,
      possibleConditions: { color: ["red", "blue"], size: ["small", "large"] },
      conditions: { color: "red", size: "small" } as Record<string, unknown>,
    },
    data: { conditions: { color: "red", size: "small" } as Record<string, unknown> },
    setCondition: vi.fn(),
    setSeedID: vi.fn(),
  });

type Store = ReturnType<typeof makeStore>;

let store: Store;
let router: ReturnType<typeof createRouter>;

const mountPanel = () =>
  mount(RandomizationPanel, {
    global: {
      plugins: [router],
      stubs: {
        UIcon: { props: ["name"], template: "<i :data-icon='name' />" },
        FAIcon: true,
      },
    },
  });

describe("RandomizationPanel", () => {
  beforeEach(() => {
    store = makeStore();
    router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: "/", component: { template: "<div />" } }],
    });
    vi.spyOn(router, "go").mockImplementation(() => {});
    vi.stubGlobal("useAPI", () => ({ log: { debug: vi.fn() } }));
    vi.stubGlobal("useSmileStore", () => store);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("lists every value of each random variable", () => {
    const wrapper = mountPanel();

    const color = wrapper.find("[data-smile=condition-color]");
    const size = wrapper.find("[data-smile=condition-size]");
    expect(color.findAll("option").map((o) => o.text())).toEqual(["color: red", "color: blue"]);
    expect(size.findAll("option").map((o) => o.text())).toEqual(["size: small", "size: large"]);
    expect((color.element as HTMLSelectElement).value).toBe("red");
  });

  it("records a chosen condition and reloads", async () => {
    const wrapper = mountPanel();

    await wrapper.find("[data-smile=condition-color]").setValue("blue");

    expect(store.setCondition).toHaveBeenCalledWith("color", "blue");
    expect(router.go).toHaveBeenCalledWith(0);
  });
});
