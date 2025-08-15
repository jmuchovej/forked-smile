/**
 * The framework's own view of `runtimeConfig.public.smile`.
 *
 * Pure: this module knows nothing about Nuxt so that the stores' tests can
 * exercise it (and mock the composable that wraps it) without the `#app`
 * alias. `composables/useSmileSettings.ts` is the Nuxt-facing entry point.
 */
import type {
  SerializedExperiment,
  SmileFirebaseSettings,
  SmileMode,
  SmileProjectSettings,
  SmilePublicRuntimeConfig,
} from "./types";

/** Everything the stores and services read about their environment. */
export interface SmileSettings {
  mode: SmileMode;
  /** When the build was produced, as an ISO 8601 string; empty when unknown. */
  buildTime: string;
  /** `name@version` of the active experiment, or null when unconfigured. */
  activeExperiment: string | null;
  experiment: SerializedExperiment | null;
  availableExperiments: string[];
  project: SmileProjectSettings;
  firebase: SmileFirebaseSettings;
  /** localStorage key of the participant's persisted state. */
  localStorageKey: string;
  /** localStorage key of the developer-mode state. */
  devLocalStorageKey: string;
}

export const SMILE_MODES: readonly SmileMode[] = [
  "development",
  "production",
  "testing",
  "presentation",
];

export const DEFAULT_PROJECT_SETTINGS: SmileProjectSettings = {
  name: "smile",
  ref: "smile",
  maxWrites: 1000,
  minWriteInterval: 2000,
  anonymousMode: false,
};

export const EMPTY_FIREBASE_SETTINGS: SmileFirebaseSettings = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
};

export function isSmileMode(value: unknown): value is SmileMode {
  return typeof value === "string" && (SMILE_MODES as readonly string[]).includes(value);
}

/**
 * Fills defaults into the raw public runtime config and derives the storage
 * keys. An unknown `mode` is treated as `production`, the safe choice for a
 * deployed experiment. The result is frozen: settings do not change while
 * the app runs.
 */
export function resolveSmileSettings(
  raw: Partial<SmilePublicRuntimeConfig> | undefined,
): SmileSettings {
  const mode: SmileMode = isSmileMode(raw?.mode) ? raw.mode : "production";
  const project: SmileProjectSettings = { ...DEFAULT_PROJECT_SETTINGS, ...(raw?.project ?? {}) };
  const firebase: SmileFirebaseSettings = { ...EMPTY_FIREBASE_SETTINGS, ...(raw?.firebase ?? {}) };

  return Object.freeze({
    mode,
    buildTime: typeof raw?.buildTime === "string" ? raw.buildTime : "",
    activeExperiment: raw?.activeExperiment ?? null,
    experiment: raw?.experiment ?? null,
    availableExperiments: raw?.availableExperiments ?? [],
    project: Object.freeze(project),
    firebase: Object.freeze(firebase),
    localStorageKey: `smilestore-${project.name}`,
    devLocalStorageKey: `smilestore-${project.name}_dev`,
  });
}
