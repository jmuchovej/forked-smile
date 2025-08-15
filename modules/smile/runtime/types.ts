/**
 * Types shared between the build step and the browser runtime.
 *
 * Everything here must be JSON-serialisable: the build step writes these
 * shapes into Nuxt's runtime config and app config.
 */
import type { ColumnSummary } from "../builder/column";
import type { RandomizerType } from "../builder/experiment";

// Type-only re-exports; nothing from the build step reaches the bundle.
export type { TimelineEntry } from "../build/scanner";
export type { TimelineNode } from "../build/timeline";

/** A stimuli definition, reduced to what the client needs to know. */
export interface SerializedStimuli {
  name: string;
  /** Source paths or globs, relative to the stimuli directory. */
  sources: string[];
  /** Name of the column marked `trialID()`. */
  trialIDColumn: string;
  /** Per-column description, keyed by column name. */
  columns: Record<string, ColumnSummary>;
}

/** The active experiment's resolved settings. */
export interface SerializedExperiment {
  /** `name@version` */
  id: string;
  name: string;
  version: string;
  services: string[];
  randomizer: RandomizerType;
  allowRepeats: boolean;
  autoSave: boolean;
  extra: Record<string, unknown>;
  stimuli: SerializedStimuli;
}

/**
 * Which environment the app believes it runs in: `development` under the
 * dev server, `production` otherwise, `testing` when pointed at the local
 * Firestore emulator, `presentation` for a build shared with readers and
 * reviewers (a landing page at the root, free navigation, nothing recorded).
 * Overridable with `NUXT_PUBLIC_SMILE_MODE`.
 */
export type SmileMode = "development" | "production" | "testing" | "presentation";

/** The `smile.project` module options with defaults applied. */
export interface SmileProjectSettings {
  /** Project name; keys browser storage and the record collection. */
  name: string;
  /** Identifier of this deployment's record collection. */
  ref: string;
  /** Maximum number of saves a participant may make to the data service. */
  maxWrites: number;
  /** Minimum milliseconds between two saves. */
  minWriteInterval: number;
  /** Whether the experiment avoids asking participants for identifying details. */
  anonymousMode: boolean;
}

/**
 * Firebase web app settings. Declared empty by the module so that the
 * `NUXT_PUBLIC_SMILE_FIREBASE_*` environment variables fill them in.
 */
export interface SmileFirebaseSettings {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

/** Shape of `runtimeConfig.public.smile`. */
export interface SmilePublicRuntimeConfig {
  /** `name@version` of the active experiment, or null when unconfigured. */
  activeExperiment: string | null;
  /** The active experiment, or null when unconfigured. */
  experiment: SerializedExperiment | null;
  /** Identifiers of every configured experiment. */
  availableExperiments: string[];
  mode: SmileMode;
  /** When the build was produced, as an ISO 8601 string. */
  buildTime: string;
  project: SmileProjectSettings;
  firebase: SmileFirebaseSettings;
}

/** Shape of `appConfig.smile`. */
export interface SmileAppConfig {
  activeExperiment: string | null;
  availableExperiments: string[];
}
