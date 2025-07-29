/**
 * @module useAPI
 * @description Creates and returns a reactive SmileAPI instance that provides core functionality for SMILE experiments.
 * Combines access to:
 * - Store management (Pinia store)
 * - Logging capabilities
 * - Routing and navigation
 * - Timeline management
 * - Randomization utilities
 *
 * This composable serves as the main entry point for components to interact with the SMILE framework's
 * core functionality. It initializes all required dependencies and returns a reactive API object
 * that maintains reactivity when used in components.
 *
 * @returns {Object} A reactive SmileAPI instance with all core framework capabilities
 */

import seedrandom from "seedrandom";
import { v4 as uuidv4 } from "uuid";
import { reactive } from "vue";
import type { RouteLocationNormalizedLoaded, Router } from "vue-router";

import { navigateTo, useRoute, useRouter, useRuntimeConfig } from "#app";

import type { SmileSettings } from "../settings";
import useLog from "../stores/log";
import useSmileStore from "../stores/smilestore";
import type {
  BrowserPersistedState,
  DataRecord,
  DevState,
  PrivateData,
} from "../stores/smilestore";
import {
  randomInt,
  shuffle,
  sampleWithReplacement,
  sampleWithoutReplacement,
  fakerDistributions,
} from "../utils/randomization";
import { useTimeline } from "./useTimeline";
import type { TimelineAccess } from "./useTimeline";

/** The smile store as the composable returns it. */
export type SmileStore = ReturnType<typeof useSmileStore>;
/** The log store as the composable returns it. */
export type LogStore = ReturnType<typeof useLog>;

/**
 * SmileAPI class provides core functionality for SMILE experiments
 * @class
 * @description Main API class that provides access to store data, logging, routing, timeline management,
 * and other core functionality needed for running SMILE experiments. It serves as the primary interface
 * between experiment components and the underlying application infrastructure.
 *
 * @property store - Smile store instance containing application state
 * @property logStore - Logging store for application logging
 * @property route - Vue Router route object for current route
 * @property router - Vue Router instance for navigation
 * @property timeline - Timeline instance for managing view sequence
 * @property config - Application configuration from store
 * @property data - Application data from store
 * @property private - Private data from store
 * @property all_data - Combined private and public data
 * @property all_config - Combined browser-persisted, dev and main configs
 * @property urls - Global URL configurations
 * @property log - Logging methods interface
 */
export class SmileAPI {
  store: SmileStore;
  logStore: LogStore;
  route: RouteLocationNormalizedLoaded;
  router: Router;
  timeline: TimelineAccess;
  config: SmileSettings;
  data: DataRecord;
  private: PrivateData;
  all_data: { private: PrivateData; data: DataRecord };
  all_config: { browserPersisted: BrowserPersistedState; dev: DevState; config: SmileSettings };
  urls: Record<string, string>;

  /**
   * Creates a new SmileAPI instance
   * @param store - The Smile store instance containing application state
   * @param logStore - The logging store for application logging
   * @param route - Vue Router route object for current route
   * @param router - Vue Router instance for navigation
   * @param timeline - Timeline instance for managing view sequence
   */
  constructor(
    store: SmileStore,
    logStore: LogStore,
    route: RouteLocationNormalizedLoaded,
    router: Router,
    timeline: TimelineAccess,
  ) {
    this.store = store;
    this.logStore = logStore;
    this.route = route;
    this.router = router;
    this.timeline = timeline;

    // Store data access
    this.config = store.config;
    this.data = store.data;
    this.private = store.private;
    this.all_data = { private: store.private, data: store.data };
    this.all_config = {
      browserPersisted: store.browserPersisted,
      dev: store.dev,
      config: store.config,
    };
    this.urls = store.browserEphemeral.urls;
  }

  // Logging methods
  /**
   * Logging methods for the application
   * @property {Object} log - Object containing logging methods
   * @property {Function} log.debug - Log debug level messages
   * @property {Function} log.log - Log standard messages
   * @property {Function} log.warn - Log warning messages
   * @property {Function} log.error - Log error messages
   * @property {Function} log.success - Log success messages
   * @property {Function} log.clearPageHistory - Clear the page history log
   * @property {Function} log.addToHistory - Add an entry to the page history log
   */
  log = {
    debug: (...args) => this.logStore.debug(...args),
    log: (...args) => this.logStore.log(...args),
    warn: (...args) => this.logStore.warn(...args),
    error: (...args) => this.logStore.error(...args),
    success: (...args) => this.logStore.success(...args),
    clearPageHistory: () => this.logStore.clearPageHistory(),
    addToHistory: (...args) => this.logStore.addToHistory(...args),
  };

  // Router related methods
  /**
   * Navigate to the next view in the timeline sequence, optionally running a
   * callback first and auto-saving when the experiment asks for it
   * @param {Function} [fn] - Optional callback to execute before navigation
   * @returns {Promise<boolean>} Resolves to false when there is no next view
   */
  goNextView = (fn) => {
    if (fn) fn();
    this.autoSaveOnNavigation();
    return this.timeline.goNext();
  };
  /**
   * Navigate to the previous view in the timeline sequence, optionally running a
   * callback first and auto-saving when the experiment asks for it
   * @param {Function} [fn] - Optional callback to execute before navigation
   * @returns {Promise<boolean>} Resolves to false when there is no previous view
   */
  goPrevView = (fn) => {
    if (fn) fn();
    this.autoSaveOnNavigation();
    return this.timeline.goPrev();
  };
  /**
   * Navigate to a specific view in the application
   * @param {string} view - The name of the view to navigate to
   * @returns {Promise<void>}
   */
  goToView = async (view) => {
    await navigateTo({ name: view });
  };

  /**
   * Save the participant's data before a timeline step when the experiment enables auto-saving
   * @private
   */
  autoSaveOnNavigation() {
    if (this.store.config.experiment?.autoSave) {
      this.log.log("TIMELINE: auto saving before navigation");
      this.store.saveData();
    }
  }

  /**
   * Check if there is a next view in the timeline
   * @returns {boolean} True if the current view is followed by another
   */
  hasNextView = () => this.timeline.hasNext.value;

  /**
   * Check if there is a previous view in the timeline
   * @returns {boolean} True if the current view is preceded by another
   */
  hasPrevView = () => this.timeline.hasPrev.value;

  /**
   * Get the next view in the timeline
   * @returns {Object|null} Route target with name, params and path, or null if no next view
   */
  nextView = () => this.timeline.next();

  /**
   * Get the previous view in the timeline
   * @returns {Object|null} Route target with name, params and path, or null if no previous view
   */
  prevView = () => this.timeline.prev();

  // Randomization utilities
  /**
   * Collection of faker distributions for generating random data
   * @type {Object} fakerDistributions
   */
  faker = fakerDistributions;

  /**
   * Generate a random integer between min and max (inclusive)
   * @param {number} min - The minimum value
   * @param {number} max - The maximum value
   * @returns {number} A random integer between min and max
   */
  randomInt = randomInt;

  /**
   * Randomly reorder elements in an array
   * @param {Array} array - The array to shuffle
   * @returns {Array} A new array with elements in random order
   */
  shuffle = shuffle;

  /**
   * Sample elements from an array with replacement
   * @param {Array} array - The array to sample from
   * @param {number} n - Number of elements to sample
   * @returns {Array} Array of n randomly sampled elements
   */
  sampleWithReplacement = sampleWithReplacement;

  /**
   * Sample elements from an array without replacement
   * @param {Array} array - The array to sample from
   * @param {number} n - Number of elements to sample
   * @returns {Array} Array of n unique randomly sampled elements
   */
  sampleWithoutReplacement = sampleWithoutReplacement;

  // URL helpers
  /**
   * Get the URL for a file in the public directory under the app's base URL
   * @param {string} name - The path of the public file
   * @returns {string} The complete URL for the public file
   */
  getPublicUrl = (name) => useRuntimeConfig().app.baseURL + name;

  /**
   * Reset the entire application state
   * @returns {void}
   */
  resetApp = () => this.store.resetApp();

  /**
   * Check if the application is in reset state
   * @returns {boolean} True if app is reset, false otherwise
   */
  isResetApp = () => this.store.browserPersisted.reset;

  /**
   * Reset just the store state
   * @returns {void}
   */
  resetStore = () => this.store.resetLocal();

  /**
   * Reset local storage state and reload the application
   * Removes local storage data, resets store state, and refreshes page
   * @returns {void}
   */
  resetLocalState() {
    localStorage.removeItem(this.config.localStorageKey);
    this.store.resetLocal();
    window.location.href = useRuntimeConfig().app.baseURL;
  }

  /**
   * Reloads the current browser window/page
   * Forces a fresh reload of the current page by calling window.location.reload()
   * @returns {void}
   */
  reloadBrowser() {
    window.location.reload();
  }

  // App component management
  /**
   * Set a global app component that can be accessed throughout the application
   * @param {string} key - The key/identifier for the component
   * @param {Object} value - The component to store globally
   * @returns {void}
   */
  setAppComponent(key, value) {
    this.store.browserEphemeral.appComponents[key] = value;
  }

  /**
   * Get a global app component by its key identifier
   * @param {string} key - The key/identifier of the component to retrieve
   * @returns {Object|undefined} The component if found, undefined otherwise
   */
  getAppComponent(key) {
    if (!(key in this.store.browserEphemeral.appComponents)) {
      this.logStore.error("SMILE API: getAppComponent() key not found:", key);
      return undefined;
    }
    return this.store.browserEphemeral.appComponents[key];
  }

  // Config management
  /**
   * Sets a runtime configuration value. The resolved settings are read-only, so
   * the value goes into the runtime section of the ephemeral state, and the
   * configuration snapshot recorded with the participant's data is refreshed to
   * carry that section.
   * @param {string} key - The configuration key to set
   * @param {*} value - The value to set for the configuration key
   * @returns {void}
   */
  setRuntimeConfig(key, value) {
    this.store.browserEphemeral.runtimeConfig[key] = value;
    const { firebase, ...settings } = this.store.config;
    this.store.data.smileConfig = {
      ...settings,
      runtime: { ...this.store.browserEphemeral.runtimeConfig },
    };
  }

  /**
   * Gets a configuration value by key, checking the resolved settings and then the runtime section
   * @param {string} key - The configuration key to retrieve
   * @returns {*|null} The configuration value if found, null otherwise
   */
  getConfig(key) {
    if (key in this.store.config) {
      return this.store.config[key];
    } else if (key in this.store.browserEphemeral.runtimeConfig) {
      return this.store.browserEphemeral.runtimeConfig[key];
    } else {
      this.logStore.error("SMILE API: getConfig() key not found", key);
      return null;
    }
  }

  // User state management
  /**
   * Sets the user as known in the store. This is typically called when a user first visits the site.
   * @returns {Promise<void>} A promise that resolves when the known status is set
   */
  async setKnown() {
    return await this.store.setKnown();
  }

  /**
   * Marks the current task/experiment as completed in the store
   * @returns {void}
   */
  setDone() {
    this.store.setDone();
  }

  /**
   * Records that the user has provided consent in the store
   * @returns {void}
   */
  setConsented() {
    this.store.setConsented();
  }

  /**
   * Connects to the database by ensuring the user is known and has consented.
   * If the user is not known, sets them as known and records their consent.
   * @returns {Promise<void>} A promise that resolves when the database connection is established
   */
  async connectDB() {
    if (!this.store.browserPersisted.knownUser) {
      await this.store.setKnown();
      this.store.setConsented();
    }
  }

  /**
   * Records that the user has withdrawn from the study and stores their withdrawal form info
   * @param {Object} forminfo - The withdrawal form information provided by the user
   * @returns {void}
   */
  setWithdrawn(forminfo) {
    this.store.setWithdrawn(forminfo);
  }

  /**
   * Sets whether the browser window visibility has been verified
   * @param {boolean} value - True if visibility is verified, false otherwise
   * @returns {void}
   */
  verifyVisibility(value) {
    this.store.data.verifiedVisibility = value;
  }

  /**
   * Records a form submission in the store
   * @param {string} name - The name/identifier of the form
   * @param {*} data - The form data to store
   * @returns {void}
   */
  recordForm(name, data) {
    this.store.recordProperty(name, data);
  }

  /**
   * Records a named property in the store
   * @param {string} name - The name of the property
   * @param {*} data - The property value to store
   * @returns {void}
   */
  recordProperty(name, data) {
    this.store.recordProperty(name, data);
  }

  /**
   * Gets whether browser window visibility has been verified
   * @returns {boolean} True if visibility is verified, false otherwise
   */
  getVerifiedVisibility() {
    return this.store.verifiedVisibility;
  }

  // Browser checks
  /**
   * Checks if the browser window is smaller than the required dimensions
   * @returns {boolean} True if browser window is too small, false otherwise
   */
  isBrowserTooSmall() {
    let val = false;
    if (
      this.getConfig("windowsizerAggressive") === true &&
      this.store.data.verifiedVisibility === true
    ) {
      const request = this.getConfig("windowsizerRequest");
      val = window.innerWidth < request.width + 40 || window.innerHeight < request.height + 40;
    }
    return val;
  }

  // Development tools
  /**
   * Sets an autofill function for development mode
   * @param {Function} autofill - The autofill function to register
   * @returns {void}
   */
  setAutofill(autofill) {
    this.logStore.debug("SMILEAPI: registering autofill function");
    if (this.store.config.mode === "development") this.store.setAutofill(autofill);
  }

  /**
   * Removes the registered autofill function in development mode
   * @returns {void}
   */
  removeAutofill() {
    this.logStore.debug("SMILEAPI: removing autofill");
    if (this.store.config.mode === "development") this.store.removeAutofill();
  }

  // Completion and recruitment
  /**
   * Sets the completion code for the study
   * @param {string} code - The completion code to set
   * @returns {void}
   */
  setCompletionCode(code) {
    this.store.setCompletionCode(code);
  }

  /**
   * Gets the recruitment service being used (e.g. Prolific, MTurk)
   * @returns {string} The name of the recruitment service
   */
  getRecruitmentService() {
    return this.store.data.recruitmentService;
  }

  // dev tools
  /**
   * Checks if an autofill function is registered
   * @returns {boolean} True if autofill function exists, false otherwise
   */
  hasAutofill() {
    return this.store.hasAutofill;
  }

  /**
   * Executes the registered autofill function
   * @returns {*} The result of the autofill function
   */
  autofill() {
    return this.store.autofill();
  }

  // routes
  /**
   * Gets the name of the current route
   * @returns {string} The current route name
   */
  currentRouteName() {
    return this.route.name;
  }

  /**
   * Gets the name of the current view
   * @returns {string} The current view name
   */
  currentViewName() {
    return this.route.name;
  }

  /**
   * Gets a condition by its name
   * @param {string} name - The name of the condition to get
   * @returns {*} The condition value
   */
  getConditionByName(name) {
    return this.store.getConditionByName(name);
  }

  /**
   * Gets the browser fingerprint
   * @returns {string} The browser fingerprint
   */
  getBrowserFingerprint() {
    return this.store.getBrowserFingerprint();
  }

  // Event and trial management
  /**
   * Records a window event
   * @param {string} type - The type of window event
   * @param {*} event_data - Additional event data (optional)
   * @returns {void}
   */
  recordWindowEvent(type, event_data = null) {
    this.store.recordWindowEvent(type, event_data);
  }

  /**
   * Saves the current data
   * @param {boolean} force - Whether to force save
   * @returns {void}
   */
  saveData(force) {
    this.store.saveData(force);
  }

  /**
   * Records trial data and increments trial counter
   * @param {*} data - The trial data to record
   * @returns {void}
   */
  recordData(data) {
    this.store.data.trialNum += 1;
    this.store.recordData(data);
    this.logStore.debug("SMILE API: data ", this.store.data.studyData);
  }

  // Randomization and conditions
  /**
   * Sets a random seed for the random number generator
   * @param {string} [seed=uuidv4()] - The seed to use, defaults to a random UUID
   * @returns {void}
   */
  randomSeed(seed = uuidv4()) {
    seedrandom(seed, { global: true });
  }

  /**
   * Randomly assigns a condition from a set of possible conditions
   * @param {Object} conditionObject - Object containing condition name and possible values
   * @param {string[]} conditionObject[name] - Array of possible condition values
   * @param {number[]} [conditionObject.weights] - Optional weights for sampling conditions
   * @returns {string|null} The assigned condition value, or null if error
   */
  randomAssignCondition(conditionObject) {
    const keys = Object.keys(conditionObject);
    const conditionNames = keys.filter((key) => key !== "weights");

    if (conditionNames.length > 1) {
      this.logStore.error(
        "SMILE API: randomAssignCondition() only accepts one condition name at a time",
      );
      return null;
    }

    const [name] = conditionNames;
    const currentCondition = this.store.getConditionByName(name);
    if (currentCondition) {
      this.logStore.debug("SMILE API: condition already assigned", name, currentCondition);
      return currentCondition;
    }

    const possibleConditions = conditionObject[name];
    this.store.browserPersisted.possibleConditions[name] = possibleConditions;

    const hasWeights = keys.includes("weights");
    const weights = hasWeights ? conditionObject.weights : undefined;

    if (hasWeights && weights.length !== possibleConditions.length) {
      this.logStore.error(
        "SMILE API: randomAssignCondition() weights must be the same length as the condition possibilities",
      );
      return null;
    }

    const randomCondition = sampleWithReplacement(possibleConditions, 1, weights)[0];
    this.store.setCondition(name, randomCondition);
    this.logStore.debug("SMILE API: assigned condition", name, randomCondition);
    return randomCondition;
  }

  /**
   * Preloads images so they are cached before a view needs them
   * @param {string[]} urls - The image URLs to fetch, typically from getPublicUrl
   * @returns {HTMLImageElement[]} The detached image elements that hold the requests
   */
  preloadImages(urls) {
    this.logStore.debug("Preloading images", urls);
    return urls.map((url) => {
      const image = new Image();
      image.src = url;
      return image;
    });
  }

  /**
   * Preloads videos so they are cached before a view needs them
   * @param {string[]} urls - The video URLs to fetch, typically from getPublicUrl
   * @returns {HTMLVideoElement[]} The detached video elements that hold the requests
   */
  preloadVideos(urls) {
    this.logStore.debug("Preloading videos", urls);
    return urls.map((url) => {
      const video = document.createElement("video");
      video.src = url;
      return video;
    });
  }

  /**
   * Completes the consent process by setting consented status and known user if needed
   * @returns {Promise<void>}
   */
  async completeConsent() {
    this.setConsented();
    if (!this.store.browserPersisted.knownUser) {
      await this.setKnown();
    }
  }
}

/**
 * Creates and returns a reactive SmileAPI instance with necessary dependencies
 * @returns {SmileAPI} A reactive SmileAPI instance with timeline, routing and store functionality
 */
export default function useAPI() {
  const timeline = useTimeline();
  const route = useRoute();
  const router = useRouter();
  const store = useSmileStore();
  const logStore = useLog();

  //const timeline = useTimeline()
  const api = new SmileAPI(store, logStore, route, router, timeline);
  return reactive(api);
}
