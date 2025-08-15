import { createTestingPinia } from "@pinia/testing";
import { setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";

// Fixed settings in place of the Nuxt runtime config, a recording log, an
// in-memory stand-in for the Firestore service and a fake HTTP client. No
// Firebase module is loaded. Everything is hoisted so that the mock factories
// return the same objects each time the store module is re-imported.
const { settingsState, logFake, records, service, fetchFake } = vi.hoisted(() => {
  const records = new Map<string, Record<string, unknown>>();
  return {
    settingsState: { mode: "production" },
    logFake: {
      log: vi.fn(),
      debug: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
      success: vi.fn(),
    },
    records,
    service: {
      createRecord: vi.fn(async (data: Record<string, unknown>) => {
        const id = `doc-${records.size + 1}`;
        records.set(id, { ...data });
        return id;
      }),
      createPrivateRecord: vi.fn(async (_data: unknown, docId: string) => `${docId}/private`),
      updateRecord: vi.fn(async (data: Record<string, unknown>, docId: string) => {
        records.set(docId, { ...data });
      }),
      updatePrivateRecord: vi.fn(async () => {}),
      loadRecord: vi.fn(async (docId: string) => records.get(docId)),
      now: vi.fn(() => ({ seconds: 1700000000, nanoseconds: 0 })),
    },
    fetchFake: vi.fn(),
  };
});

vi.mock("../../../../../modules/smile/runtime/composables/useSmileSettings", () => ({
  useSmileSettings: () => ({
    mode: settingsState.mode,
    activeExperiment: "stroop@pilot",
    experiment: null,
    availableExperiments: ["stroop@pilot"],
    project: {
      name: "testlab",
      ref: "testlab-stroop-pilot",
      maxWrites: 3,
      minWriteInterval: 2000,
      anonymousMode: false,
    },
    firebase: {
      apiKey: "secret-key",
      authDomain: "lab.firebaseapp.com",
      projectId: "lab",
      storageBucket: "lab.appspot.com",
      messagingSenderId: "1",
      appId: "app",
    },
    localStorageKey: "smilestore-testlab",
    devLocalStorageKey: "smilestore-testlab_dev",
  }),
}));

vi.mock("../../../../../modules/smile/runtime/stores/log", () => ({
  default: () => logFake,
}));

vi.mock("../../../../../modules/smile/runtime/services/firestore", () => ({
  firestoreService: service,
}));

// Nuxt's global HTTP client, used for the IP lookup.
vi.stubGlobal("$fetch", fetchFake);

const STORE_MODULE = "../../../../../modules/smile/runtime/stores/smilestore";
const STORAGE_KEY = "smilestore-testlab";
const DEV_STORAGE_KEY = "smilestore-testlab_dev";

const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");

/**
 * A fresh store as a page load would create it: the store module is
 * re-evaluated (so its module-level state starts over) and a new Pinia is
 * installed. Browser storage is left as it is.
 */
async function freshStore(): Promise<any> {
  vi.resetModules();
  setActivePinia(createTestingPinia({ stubActions: false, createSpy: vi.fn }));
  const { default: useSmileStore } = await import(STORE_MODULE);
  return useSmileStore();
}

/** Lets pending promise callbacks (such as a `.finally`) run. */
const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("smilestore", () => {
  let store: any;

  beforeEach(async () => {
    localStorage.clear();
    records.clear();
    vi.clearAllMocks();
    settingsState.mode = "production";
    store = await freshStore();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("settings", () => {
    it("holds the resolved settings as its config", () => {
      expect(store.config.mode).toBe("production");
      expect(store.config.project.name).toBe("testlab");
    });

    it("keeps the Firebase credentials out of the data record", () => {
      expect(store.data.smileConfig.firebase).toBeUndefined();
      expect(store.data.smileConfig.mode).toBe("production");
      expect(store.data.smileConfig.project.ref).toBe("testlab-stroop-pilot");
      expect(store.data.smileConfig.activeExperiment).toBe("stroop@pilot");
      expect(JSON.stringify(store.data.smileConfig)).not.toContain("secret-key");
    });
  });

  describe("browser-persisted state", () => {
    it("stores the participant state under the project key", async () => {
      store.setConsented();
      store.setLastRoute("consent");
      await nextTick();
      expect(stored().consented).toBe(true);
      expect(stored().lastRoute).toBe("consent");
    });

    it("restores consent and the last route on a new page load", async () => {
      store.setConsented();
      store.setLastRoute("consent");
      await nextTick();

      const reloaded = await freshStore();
      expect(reloaded.isConsented).toBe(true);
      expect(reloaded.lastRoute).toBe("consent");
    });

    it("fills defaults into state stored by an older version", async () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ consented: true, lastRoute: "consent" }));

      const reloaded = await freshStore();
      expect(reloaded.isConsented).toBe(true);
      expect(reloaded.browserPersisted.totalWrites).toBe(0);
      expect(reloaded.browserPersisted.useSeed).toBe(true);
      expect(reloaded.browserPersisted.viewSteppers).toEqual({});
    });
  });

  describe("ephemeral and developer state", () => {
    it("starts disconnected on every page load", async () => {
      store.setDBConnected();
      expect(store.isDBConnected).toBe(true);

      const reloaded = await freshStore();
      expect(reloaded.isDBConnected).toBe(false);
    });

    it("starts with no runtime overrides or app components and keeps neither across a page load", async () => {
      expect(store.browserEphemeral.runtimeConfig).toEqual({});
      expect(store.browserEphemeral.appComponents).toEqual({});

      store.browserEphemeral.runtimeConfig.payrate = "$15/hour";
      store.browserEphemeral.appComponents.banner = { name: "Banner" };
      await nextTick();
      expect(localStorage.getItem(STORAGE_KEY) ?? "").not.toContain("payrate");

      const reloaded = await freshStore();
      expect(reloaded.browserEphemeral.runtimeConfig).toEqual({});
      expect(reloaded.browserEphemeral.appComponents).toEqual({});
    });

    it("does not persist developer state outside development", async () => {
      store.dev.showConsoleBar = true;
      store.dev.notificationFilter = "All";
      await nextTick();
      expect(localStorage.getItem(DEV_STORAGE_KEY)).toBeNull();

      const reloaded = await freshStore();
      expect(reloaded.dev.showConsoleBar).toBe(false);
      expect(reloaded.dev.notificationFilter).toBe("Errors only");
    });

    it("persists developer state in development", async () => {
      settingsState.mode = "development";
      const dev = await freshStore();
      dev.dev.showConsoleBar = true;
      await nextTick();

      expect(JSON.parse(localStorage.getItem(DEV_STORAGE_KEY) ?? "{}").showConsoleBar).toBe(true);
      const reloaded = await freshStore();
      expect(reloaded.dev.showConsoleBar).toBe(true);
    });
  });

  describe("consent, withdrawal and completion", () => {
    it("records consent in both places with the service timestamp", () => {
      store.setConsented();
      expect(store.isConsented).toBe(true);
      expect(store.data.consented).toBe(true);
      expect(store.data.starttime).toEqual({ seconds: 1700000000, nanoseconds: 0 });

      store.setUnconsented();
      expect(store.isConsented).toBe(false);
      expect(store.data.consented).toBe(false);
    });

    it("records withdrawal with the form and the end time", () => {
      store.setWithdrawn({ reason: "too long" });
      expect(store.isWithdrawn).toBe(true);
      expect(store.data.withdrawn).toBe(true);
      expect(store.private.withdrawData).toEqual({ reason: "too long" });
      expect(store.data.endtime).toEqual({ seconds: 1700000000, nanoseconds: 0 });
    });

    it("records completion and the completion code", () => {
      store.setDone();
      store.setCompletionCode("ABC123");
      expect(store.isDone).toBe(true);
      expect(store.data.done).toBe(true);
      expect(store.data.endtime).toEqual({ seconds: 1700000000, nanoseconds: 0 });
      expect(store.browserPersisted.completionCode).toBe("ABC123");
    });
  });

  describe("recording", () => {
    it("records a copy of trial data", () => {
      const trial = { rt: 1 };
      store.recordData(trial);
      trial.rt = 2;
      expect(store.data.studyData).toEqual([{ rt: 1 }]);
    });

    it("records a property as a copy", () => {
      const browser = { ua: "x" };
      store.recordProperty("extra", browser);
      browser.ua = "y";
      expect(store.data.extra).toEqual({ ua: "x" });
    });

    it("records window events with the service timestamp", () => {
      store.recordWindowEvent("blur");
      store.recordWindowEvent("resize", { width: 800 });
      expect(store.data.browserData).toEqual([
        { event_type: "blur", timestamp: { seconds: 1700000000, nanoseconds: 0 } },
        {
          event_type: "resize",
          timestamp: { seconds: 1700000000, nanoseconds: 0 },
          event_data: { width: 800 },
        },
      ]);
    });

    it("fills in the previous route's time delta", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2025-07-20T15:00:00Z"));
      store.recordRoute("welcome");
      vi.advanceTimersByTime(2000);
      store.recordRoute("consent");

      expect(store.data.routeOrder[0].route).toBe("welcome");
      expect(store.data.routeOrder[0].timeDelta).toBe(2000);
      expect(store.data.routeOrder[1].timeDelta).toBeNull();
    });

    it("stores conditions and randomized routes in both places", () => {
      store.setCondition("color", "red");
      store.setRandomizedRoute("order", "b-first");
      expect(store.getConditionByName("color")).toBe("red");
      expect(store.data.conditions.color).toBe("red");
      expect(store.getRandomizedRouteByName("order")).toBe("b-first");
      expect(store.data.randomizedRoutes.order).toBe("b-first");
    });

    it("records visibility and the recruitment service", () => {
      store.verifyVisibility(true);
      store.setRecruitmentService("prolific", { PROLIFIC_PID: "p1" });
      expect(store.verifiedVisibility).toBe(true);
      expect(store.recruitmentService).toBe("prolific");
      expect(store.private.recruitmentInfo).toEqual({ PROLIFIC_PID: "p1" });
    });
  });

  describe("presentation mode", () => {
    afterEach(() => {
      settingsState.mode = "production";
    });

    it("knows the visitor locally but never creates or writes a record", async () => {
      settingsState.mode = "presentation";
      const presenting = await freshStore();

      await presenting.setKnown();
      presenting.setConsented();
      await presenting.saveData();
      await presenting.saveData(true);

      expect(presenting.isKnownUser).toBe(true);
      expect(presenting.isDBConnected).toBe(false);
      expect(presenting.browserPersisted.docRef).toBeNull();
      expect(service.createRecord).not.toHaveBeenCalled();
      expect(service.createPrivateRecord).not.toHaveBeenCalled();
      expect(service.updateRecord).not.toHaveBeenCalled();
      expect(service.updatePrivateRecord).not.toHaveBeenCalled();
    });
  });

  describe("registering with the data service", () => {
    it("creates both records and connects", async () => {
      store.browserPersisted.seedID = "seed-1";
      await store.setKnown();

      expect(store.isKnownUser).toBe(true);
      expect(store.isDBConnected).toBe(true);
      expect(store.browserPersisted.docRef).toBe("doc-1");
      expect(store.browserPersisted.privateDocRef).toBe("doc-1/private");
      expect(service.createRecord).toHaveBeenCalledWith(
        expect.objectContaining({ seedID: "seed-1" }),
      );
    });

    it("logs an error and stays disconnected when the record cannot be created", async () => {
      service.createRecord.mockResolvedValueOnce(null as never);
      await store.setKnown();

      expect(logFake.error).toHaveBeenCalledWith(expect.stringContaining("could not create"));
      expect(store.isDBConnected).toBe(false);
      expect(store.browserPersisted.docRef).toBeNull();
    });

    it("replaces the data record from the service on load", async () => {
      records.set("doc-9", { consented: true, studyData: [{ rt: 5 }] });
      store.browserPersisted.docRef = "doc-9";
      await store.loadData();

      // Connecting also syncs conditions, randomized routes and the seed into the record
      expect(store.data).toMatchObject({ consented: true, studyData: [{ rt: 5 }] });
      expect(store.data.appStartTime).toBeUndefined();
      expect(store.isDBConnected).toBe(true);
      expect(store.browserPersisted.approxDataSize).toBeGreaterThan(0);
    });

    it("copies conditions and the seed into the record when connecting", () => {
      store.browserPersisted.conditions = { color: "red" };
      store.browserPersisted.randomizedRoutes = { order: "b-first" };
      store.browserPersisted.seedID = "seed-2";
      store.setDBConnected();

      expect(store.data.conditions).toEqual({ color: "red" });
      expect(store.data.randomizedRoutes).toEqual({ order: "b-first" });
      expect(store.data.seedID).toBe("seed-2");
    });
  });

  describe("save policy", () => {
    beforeEach(async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2025-07-20T15:00:00Z"));
      await store.setKnown();
      vi.clearAllMocks();
    });

    it("writes both records and bookkeeps the write", async () => {
      await store.saveData();

      expect(service.updateRecord).toHaveBeenCalledWith(store.data, "doc-1");
      expect(service.updatePrivateRecord).toHaveBeenCalledWith(store.private, "doc-1");
      expect(store.browserPersisted.totalWrites).toBe(1);
      expect(store.browserPersisted.lastWrite).toBe(Date.now());
      expect(store.browserEphemeral.dbChanges).toBe(false);
      expect(logFake.success).toHaveBeenCalled();
    });

    it("refuses a write inside the minimum interval", async () => {
      await store.saveData();
      vi.advanceTimersByTime(1000);
      await store.saveData();

      expect(service.updateRecord).toHaveBeenCalledTimes(1);
      expect(store.browserPersisted.totalWrites).toBe(1);
      expect(logFake.error).toHaveBeenCalledWith(expect.stringContaining("write interval"));
    });

    it("writes anyway when forced", async () => {
      await store.saveData();
      vi.advanceTimersByTime(1000);
      await store.saveData(true);

      expect(service.updateRecord).toHaveBeenCalledTimes(2);
      expect(store.browserPersisted.totalWrites).toBe(2);
    });

    it("refuses a write once the limit is reached", async () => {
      store.browserPersisted.totalWrites = 3;
      await store.saveData();

      expect(service.updateRecord).not.toHaveBeenCalled();
      expect(logFake.error).toHaveBeenCalledWith(expect.stringContaining("max writes"));
    });

    it("explains why nothing was written when disconnected", async () => {
      localStorage.clear();
      const fresh = await freshStore();
      await fresh.saveData();
      expect(logFake.log).toHaveBeenCalledWith(expect.stringContaining("not consented"));

      fresh.setConsented();
      await fresh.saveData();
      expect(logFake.error).toHaveBeenCalledWith(expect.stringContaining("not connected"));
      expect(service.updateRecord).not.toHaveBeenCalled();
    });
  });

  describe("browser fingerprint", () => {
    it("records the looked-up IP address", async () => {
      fetchFake.mockResolvedValueOnce({ ip: "1.2.3.4" });
      store.getBrowserFingerprint();
      await flushPromises();

      expect(store.private.browserFingerprint.ip).toBe("1.2.3.4");
      expect(store.private.browserFingerprint.userAgent).toBe(window.navigator.userAgent);
      expect(store.private.browserFingerprint.language).toBe(window.navigator.language);
    });

    it("records an unknown IP address when the lookup fails", async () => {
      fetchFake.mockRejectedValueOnce(new Error("offline"));
      store.getBrowserFingerprint();
      await flushPromises();

      expect(store.private.browserFingerprint.ip).toBe("unknown");
      expect(store.private.browserFingerprint.userAgent).toBe(window.navigator.userAgent);
    });
  });

  describe("steppers", () => {
    it("allocates a slot, keeps the live instance and asks it to save", () => {
      const stepper = { save: vi.fn() };
      const registered = store.registerStepper("trials", stepper);

      expect(registered).toStrictEqual(stepper);
      expect(stepper.save).toHaveBeenCalledWith("trials");
      expect(store.getStepper("trials")).toEqual({});
      expect(store.browserEphemeral.steppers.trials).toStrictEqual(stepper);
    });

    it("keeps the slot but not the instance across a page load", async () => {
      store.registerStepper("trials", { save: vi.fn() });
      store.browserPersisted.viewSteppers.trials = { data: { stepperState: { id: "/" } } };
      await nextTick();

      const reloaded = await freshStore();
      expect(reloaded.getStepper("trials")).toEqual({ data: { stepperState: { id: "/" } } });
      expect(reloaded.browserEphemeral.steppers).toEqual({});

      reloaded.resetStepper("trials");
      expect(reloaded.getStepper("trials")).toEqual({});
    });
  });

  describe("seed bootstrap", () => {
    const initializeSeed = async (): Promise<void> => {
      const mod = await import(STORE_MODULE);
      mod.initializeSeed(STORAGE_KEY);
    };

    it("generates and stores a seed on a first visit", async () => {
      localStorage.clear();
      await initializeSeed();

      expect(stored().seedID).toMatch(/[0-9a-f-]{36}/);
      expect(stored().seedSet).toBe(true);
    });

    it("reuses the stored seed on a return visit so the sequence repeats", async () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ useSeed: true, seedSet: true, seedID: "fixed-seed" }),
      );
      await initializeSeed();
      const first = [Math.random(), Math.random()];

      await initializeSeed();
      expect(stored().seedID).toBe("fixed-seed");
      expect([Math.random(), Math.random()]).toEqual(first);
    });

    it("generates a new seed when seeding is on but no seed is set", async () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ useSeed: true, seedSet: false, seedID: "old-seed" }),
      );
      await initializeSeed();

      expect(stored().seedID).not.toBe("old-seed");
      expect(stored().seedSet).toBe(true);
    });

    it("applies no seed when seeding is turned off", async () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ useSeed: false, seedSet: false }));
      await initializeSeed();

      expect(stored()).toEqual({ useSeed: false, seedSet: false });
    });

    it("records a new seed and clears the randomized assignments", () => {
      store.setCondition("color", "red");
      store.setRandomizedRoute("order", "b-first");
      store.setSeedID("seed-9");

      expect(store.getSeedID).toBe("seed-9");
      expect(store.isSeedSet).toBe(true);
      expect(store.data.seedID).toBe("seed-9");
      expect(store.browserPersisted.conditions).toEqual({});
      expect(store.browserPersisted.randomizedRoutes).toEqual({});
      expect(store.data.conditions).toEqual({});
      expect(store.data.randomizedRoutes).toEqual({});
    });

    it("changes nothing when the seed is already set to the same value", () => {
      store.setSeedID("seed-9");
      store.setCondition("color", "red");
      const debug = vi.spyOn(console, "debug").mockImplementation(() => {});

      store.setSeedID("seed-9");
      expect(store.browserPersisted.conditions).toEqual({ color: "red" });
      debug.mockRestore();
    });
  });

  describe("autofill", () => {
    it("runs the registered function and warns", () => {
      const fill = vi.fn();
      store.setAutofill(fill);
      expect(store.hasAutofill).toBe(fill);

      store.autofill();
      expect(fill).toHaveBeenCalled();
      expect(logFake.warn).toHaveBeenCalledWith(expect.stringContaining("autofilled"));

      store.removeAutofill();
      expect(store.hasAutofill).toBeNull();
    });
  });
});
