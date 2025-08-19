import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick, reactive } from "vue";

import LogPanel from "../../../../../modules/smile/runtime/dev/developer/LogPanel.vue";
import type { LogEntry } from "../../../../../modules/smile/runtime/stores/log";

const entry = (type: LogEntry["type"], message: string): LogEntry => ({
  type,
  time: "12:00:00",
  message,
  trace: "",
});

// The panel reads the log store and the developer slice through Nuxt's
// auto-imports, which the root Vitest run has no build for; globals stand in.
const makeLog = () =>
  reactive({
    history: [
      entry("log", "ROUTER GUARD: landing"),
      entry("debug", "SMILESTORE: saved"),
      entry("warn", "TIMELINE STEPPER: no next"),
      entry("error", "FIRESTORE: write failed"),
    ],
    page_history: [entry("error", "FIRESTORE: write failed")],
  });

const makeDev = () =>
  reactive({
    consoleBarHeight: 300,
    searchParams: "",
    logFilter: "All",
    notificationFilter: "All",
    lastViewLimit: false,
  });

let log: ReturnType<typeof makeLog>;
let dev: ReturnType<typeof makeDev>;

const mountPanel = () =>
  mount(LogPanel, {
    global: {
      stubs: {
        UIcon: { props: ["name"], template: "<i :data-icon='name' />" },
        FAIcon: true,
      },
    },
  });

const rows = (wrapper: ReturnType<typeof mountPanel>) =>
  wrapper.findAll("li").filter((li) => li.text().includes("12:00:00"));

describe("LogPanel", () => {
  beforeEach(() => {
    log = makeLog();
    dev = makeDev();
    vi.stubGlobal("useLog", () => log);
    vi.stubGlobal("useSmileStore", () => ({ dev }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows every entry, then only the warnings when that filter is chosen", async () => {
    const wrapper = mountPanel();
    expect(rows(wrapper)).toHaveLength(4);

    dev.logFilter = "Warnings only";
    await nextTick();

    const left = rows(wrapper);
    expect(left).toHaveLength(1);
    expect(left[0]!.text()).toContain("TIMELINE STEPPER: no next");
  });

  it("limits the list to the current page when asked", async () => {
    const wrapper = mountPanel();

    dev.lastViewLimit = true;
    await nextTick();

    expect(rows(wrapper)).toHaveLength(1);
    expect(rows(wrapper)[0]!.text()).toContain("FIRESTORE");
  });
});
