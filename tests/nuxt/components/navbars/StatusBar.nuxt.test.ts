import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";

import StatusBar from "../../../../modules/smile/runtime/components/navbars/StatusBar.vue";

// Stand-ins for the store, the core API and the experiment configuration,
// reset to a consented, non-anonymous Prolific participant before each test.
const { api, store, config, navigateTo, reset } = await vi.hoisted(async () => {
  const { reactive } = await import("vue");
  const store = reactive({
    data: { recruitmentService: "prolific" },
    private: { recruitmentInfo: { prolific_id: "abc123" } as Record<string, unknown> },
    getShortId: "k3f9",
  });
  const api = reactive({
    config: { mode: "development", project: { anonymousMode: false } },
    store: { browserPersisted: { consented: true, withdrawn: false } },
    setWithdrawn: vi.fn(),
    saveData: vi.fn(),
  });
  const extra: Record<string, unknown> = {
    labURL: "https://lab.example.edu",
    brandLogo: "/universitylogo.png",
  };
  const config = {
    experiment: { name: "stroop", version: "pilot" },
    activeExperiment: "stroop@pilot",
    extra: (key: string) => extra[key],
  };
  const navigateTo = vi.fn();
  const reset = () => {
    store.data.recruitmentService = "prolific";
    store.private.recruitmentInfo = { prolific_id: "abc123" };
    store.getShortId = "k3f9";
    api.config.mode = "development";
    api.config.project.anonymousMode = false;
    api.store.browserPersisted.consented = true;
    api.store.browserPersisted.withdrawn = false;
  };
  return { api, store, config, navigateTo, reset };
});

mockNuxtImport("useSmileStore", () => () => store);
mockNuxtImport("useAPI", () => () => api);
mockNuxtImport("useSmileConfig", () => () => config);
mockNuxtImport("navigateTo", () => navigateTo);

// The modals render through a portal, so their content lives on the document body.
const inBody = <T extends Element>(selector: string) => document.body.querySelector<T>(selector);

describe("StatusBar", () => {
  let wrapper: Awaited<ReturnType<typeof mountSuspended>> | undefined;

  beforeEach(() => {
    vi.clearAllMocks();
    reset();
  });

  afterEach(() => {
    wrapper?.unmount();
    wrapper = undefined;
  });

  it("identifies the study, its version and the participant", async () => {
    wrapper = await mountSuspended(StatusBar);

    expect(wrapper.find("[data-smile=study-name]").text()).toBe("stroop");
    expect(wrapper.find("[data-smile=study-version]").text()).toBe("pilot-development");
    expect(wrapper.find("[data-smile=participant-id]").text()).toBe("k3f9");
    expect(wrapper.find("[data-smile=lab-link]").attributes("href")).toBe(
      "https://lab.example.edu",
    );
  });

  it("offers consent review and withdrawal only to a consented participant", async () => {
    api.store.browserPersisted.consented = false;
    wrapper = await mountSuspended(StatusBar);

    expect(wrapper.find("[data-smile=view-consent]").exists()).toBe(false);
    expect(wrapper.find("[data-smile=withdraw]").exists()).toBe(false);

    api.store.browserPersisted.consented = true;
    await nextTick();
    expect(wrapper.find("[data-smile=view-consent]").exists()).toBe(true);
    expect(wrapper.find("[data-smile=withdraw]").exists()).toBe(true);
  });

  it("hides withdrawal once the participant has withdrawn", async () => {
    api.store.browserPersisted.withdrawn = true;
    wrapper = await mountSuspended(StatusBar);

    expect(wrapper.find("[data-smile=view-consent]").exists()).toBe(true);
    expect(wrapper.find("[data-smile=withdraw]").exists()).toBe(false);
  });

  it("shows nothing but the study text in anonymous mode", async () => {
    api.config.project.anonymousMode = true;
    wrapper = await mountSuspended(StatusBar);

    expect(wrapper.find("[data-smile=study-name]").text()).toBe("stroop");
    expect(wrapper.find("[data-smile=lab-link]").exists()).toBe(false);
    expect(wrapper.find("[data-smile=view-consent]").exists()).toBe(false);
    expect(wrapper.find("[data-smile=withdraw]").exists()).toBe(false);
  });

  it("prefills the Prolific email and navigates to the withdraw page on submit", async () => {
    wrapper = await mountSuspended(StatusBar);

    await wrapper.find("[data-smile=withdraw]").trigger("click");
    await nextTick();

    expect(inBody<HTMLInputElement>("[data-smile=email]")!.value).toBe("abc123@email.prolific.co");

    inBody<HTMLButtonElement>(
      "[data-smile=withdraw-modal] [data-smile=withdraw], [data-smile=withdraw][id=finish]",
    )!.click();
    await nextTick();

    expect(api.setWithdrawn).toHaveBeenCalledTimes(1);
    expect(navigateTo).toHaveBeenCalledWith("/experiment/stroop/withdraw");
  });
});
