import { createTestingPinia } from "@pinia/testing";
import { setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { settingsState, devState, notifyFake } = vi.hoisted(() => ({
  settingsState: { mode: "production" },
  devState: { notificationFilter: "Errors only" },
  notifyFake: vi.fn(),
}));

vi.mock("../../../../../modules/smile/runtime/composables/useSmileSettings", () => ({
  useSmileSettings: () => ({ mode: settingsState.mode }),
}));

vi.mock("../../../../../modules/smile/runtime/stores/smilestore", () => ({
  default: () => ({ dev: devState }),
}));

vi.mock("../../../../../modules/smile/runtime/notify", () => ({ notify: notifyFake }));

import useLog from "../../../../../modules/smile/runtime/stores/log";

describe("log store", () => {
  let log: any;
  let consoleLog: ReturnType<typeof vi.spyOn>;
  let consoleWarn: ReturnType<typeof vi.spyOn>;
  let consoleError: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.clearAllMocks();
    settingsState.mode = "production";
    devState.notificationFilter = "Errors only";
    consoleLog = vi.spyOn(console, "log").mockImplementation(() => {});
    consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});
    consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    setActivePinia(createTestingPinia({ stubActions: false, createSpy: vi.fn }));
    log = useLog();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("entries", () => {
    it("joins the arguments with objects rendered as JSON", () => {
      log.log("saved", { n: 2 }, 3);
      const entry = log.history[0];
      expect(entry.type).toBe("log");
      expect(entry.message).toBe('saved {"n":2} 3');
      expect(typeof entry.time).toBe("string");
      expect(typeof entry.trace).toBe("string");
    });

    it("records each level under its own type", () => {
      log.debug("d");
      log.warn("w");
      log.error("e");
      log.success("s");
      expect(log.history.map((entry: any) => entry.type)).toEqual([
        "debug",
        "warn",
        "error",
        "success",
      ]);
    });

    it("falls back when the stack cannot be parsed", () => {
      const limit = Error.stackTraceLimit;
      Error.stackTraceLimit = 0;
      try {
        expect(() => log.log("no stack")).not.toThrow();
      } finally {
        Error.stackTraceLimit = limit;
      }
      expect(log.history[0].trace).toBe("(could not parse trace)");
    });
  });

  describe("history", () => {
    it("clears the page history but keeps the session history", () => {
      log.log("a");
      log.warn("b");
      log.error("c");
      expect(log.page_history).toHaveLength(3);

      log.clearPageHistory();
      expect(log.page_history).toEqual([]);
      expect(log.history).toHaveLength(3);
    });
  });

  describe("console mirroring", () => {
    it("mirrors warnings, errors and successes in production", () => {
      log.log("quiet");
      log.warn("w");
      log.error("e");
      log.success("s");
      expect(consoleWarn).toHaveBeenCalledWith("w");
      expect(consoleError).toHaveBeenCalledWith("e");
      expect(consoleLog).toHaveBeenCalledWith("s");
      expect(consoleLog).toHaveBeenCalledTimes(1);
    });

    it("keeps debug messages off the console outside development", () => {
      log.debug("x");
      expect(log.history).toHaveLength(1);
      expect(consoleLog).not.toHaveBeenCalled();
    });

    it("mirrors debug messages in development", () => {
      settingsState.mode = "development";
      log.debug("x");
      expect(consoleLog).toHaveBeenCalledWith("x");
    });
  });

  describe("developer notifications", () => {
    const notified = () => {
      const counts = { warning: 0, error: 0, success: 0 };
      for (const [level] of notifyFake.mock.calls) {
        counts[level as keyof typeof counts] += 1;
      }
      return counts;
    };

    const emitAll = () => {
      log.warn("careful");
      log.error("boom");
      log.success("done");
    };

    it("shows an error notification with the default filter", () => {
      settingsState.mode = "development";
      log.error("boom");
      expect(notifyFake).toHaveBeenCalledWith("error", "boom");
    });

    it("filters a warning out under Errors only", () => {
      settingsState.mode = "development";
      log.warn("careful");
      expect(notifyFake).not.toHaveBeenCalled();
      expect(log.history).toHaveLength(1);
    });

    it.each([
      ["Warnings and Errors", { warning: 1, error: 1, success: 0 }],
      ["Warnings only", { warning: 1, error: 0, success: 0 }],
      ["Errors only", { warning: 0, error: 1, success: 0 }],
      ["All", { warning: 0, error: 0, success: 1 }],
      ["Success only", { warning: 0, error: 0, success: 1 }],
      ["None", { warning: 0, error: 0, success: 0 }],
    ])("applies the %s filter", (filter, expected) => {
      settingsState.mode = "development";
      devState.notificationFilter = filter;
      emitAll();
      expect(notified()).toEqual(expected);
    });

    it("never notifies outside development", () => {
      devState.notificationFilter = "All";
      emitAll();
      expect(notified()).toEqual({ warning: 0, error: 0, success: 0 });
    });
  });
});
