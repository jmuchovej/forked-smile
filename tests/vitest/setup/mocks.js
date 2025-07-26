import { vi } from "vitest";
import { computed, ref } from "vue";

// Debug flag for controlling console output in tests
export const DEBUG = false;

// Fixed settings in place of the Nuxt runtime config; tests adjust them with
// setTestSettings(partial) and restore the defaults with setTestSettings().
const { settingsState } = vi.hoisted(() => {
  const defaults = () => ({
    mode: "development",
    activeExperiment: "fixture@test",
    experiment: null,
    availableExperiments: ["fixture@test"],
    project: {
      name: "smile",
      ref: "smile-fixture-test",
      maxWrites: 1000,
      minWriteInterval: 2000,
      anonymousMode: false,
    },
    firebase: {
      apiKey: "",
      authDomain: "",
      projectId: "",
      storageBucket: "",
      messagingSenderId: "",
      appId: "",
    },
    localStorageKey: "smilestore-smile",
    devLocalStorageKey: "smilestore-smile_dev",
  });
  return { settingsState: { defaults, current: defaults() } };
});

export function setTestSettings(partial) {
  settingsState.current = partial
    ? { ...settingsState.defaults(), ...partial }
    : settingsState.defaults();
}

vi.mock("../../../modules/smile/runtime/composables/useSmileSettings", () => {
  if (DEBUG) console.log("Mocking settings...");
  return { useSmileSettings: () => settingsState.current };
});

// Mock the Firestore service behind the participant data interface
vi.mock("../../../modules/smile/runtime/services/firestore", () => {
  if (DEBUG) console.log("Mocking firestore service...");
  return {
    firestoreService: {
      createRecord: vi.fn().mockResolvedValue({ id: "test-doc-id" }),
      createPrivateRecord: vi.fn().mockResolvedValue({ id: "test-private-doc-id" }),
      updateRecord: vi.fn().mockResolvedValue(true),
      updatePrivateRecord: vi.fn().mockResolvedValue(true),
      loadRecord: vi.fn().mockResolvedValue({ data: () => ({ test: "data" }) }),
      now: vi.fn().mockReturnValue(new Date().toISOString()),
    },
  };
});

// Mock log store
vi.mock("../../../modules/smile/runtime/stores/log", () => {
  if (DEBUG) console.log("Mocking log store...");
  const mockLogFn =
    (type) =>
    (...args) => {
      // Always call the appropriate console method
      switch (type) {
        case "error":
          if (DEBUG) {
            console.error(...args);
          }
          break;
        case "warn":
          if (DEBUG) {
            console.warn(...args);
          }
          break;
        default:
          if (DEBUG) {
            console.log(`[${type}]`, ...args);
          }
      }
    };

  const useLog = vi.fn().mockReturnValue({
    history: [],
    page_history: [],
    addToHistory: vi.fn(),
    clearPageHistory: vi.fn(),
    log: vi.fn(mockLogFn("log")),
    debug: vi.fn(mockLogFn("debug")),
    warn: vi.fn(mockLogFn("warn")),
    error: vi.fn(mockLogFn("error")),
    success: vi.fn(mockLogFn("success")),
  });
  return { default: useLog, useLog };
});

// Stub Nuxt's global HTTP client, used for getBrowserFingerprint
vi.stubGlobal("$fetch", vi.fn().mockResolvedValue({ ip: "127.0.0.1" }));

// Mock randomization functions
vi.mock("../../../modules/smile/runtime/utils/randomization", () => {
  if (DEBUG) console.log("Mocking randomization...");
  return {
    randomInt: vi.fn(),
    shuffle: vi.fn(),
    sampleWithReplacement: vi.fn((arr) => arr[0]),
    sampleWithoutReplacement: vi.fn(),
    fakerDistributions: {},
  };
});

// Mock meta.env
// vi.mock('@/core/config', () => {
//   if (DEBUG) console.log('Mocking config...')
//   return {
//     default: {
//       mode: 'development',
//       localStorageKey: 'smile_test',
//       windowsizerAggressive: false,
//       windowsizerRequest: { width: 800, height: 600 },
//       maxWrites: 100,
//       minWriteInterval: 1000,
//       devLocalStorageKey: 'smile_dev_test',
//     },
//   }
// })

// Setup global browser APIs
export function setupBrowserEnvironment() {
  // Mock localStorage
  // Object.defineProperty(window, 'localStorage', {
  //   value: {
  //     getItem: vi.fn((key) => {
  //       if (key === 'smile_seed') return 'test-seed'
  //       return null
  //     }),
  //     setItem: vi.fn(),
  //     removeItem: vi.fn(),
  //     clear: vi.fn(),
  //   },
  //   writable: true,
  // })

  // Mock window.location
  Object.defineProperty(window, "location", {
    value: {
      href: "http://localhost:3000",
      search: "",
      pathname: "/",
      hash: "",
    },
    writable: true,
  });

  // Mock import.meta.env
  import.meta.env = {
    VITE_DEPLOY_BASE_PATH: "/test/",
  };

  // Mock import.meta.url
  import.meta.url = "http://localhost:3000/src/core/composables/useAPI.js";
}

// Export mock implementations for direct access if needed
// export const mockImplementations = {
//   useAPI: vi.mocked(require('@/core/composables/useAPI').default),
//   smilestore: vi.mocked(require('@/core/stores/smilestore').default),
//   // Add other mocked modules as needed
// }
