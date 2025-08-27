import { useStorage } from "@vueuse/core";
import type { RemovableRef } from "@vueuse/core";
import sizeof from "firestore-size";
/**
 * @module smilestore
 * @description Pinia store for managing global application state. Handles:
 * - User data and consent management
 * - Firebase database connections and operations
 * - Experiment condition randomization and routing
 * - Trial/step data recording and management
 * - Global UI state and dev tools
 * The store serves as the central state management system for the SMILE framework,
 * coordinating data flow between components, views, and external services.
 */
import { defineStore } from "pinia";
import seedrandom from "seedrandom";
import { v4 as uuidv4 } from "uuid";

import { useSmileSettings } from "../composables/useSmileSettings";
import { firestoreService as service } from "../services/firestore";
import type { SmileSettings } from "../settings";
import type { Stepper } from "../stepper/Stepper";
import type { SerializedStepper } from "../stepper/StepperSerializer";
import useLog from "./log";

// Resolved on use rather than at import: the runtime config is only reachable
// once the Nuxt app exists.
const settings = () => useSmileSettings();

/** Position and visibility of a developer-mode panel. */
export interface DevPanelState {
  type?: string;
  visible: boolean;
  x: number;
  y: number;
}

/** Developer-mode state; persisted in the browser in development only. */
export interface DevState {
  viewProvidesAutofill: (() => void) | null;
  viewProvidesStepper: boolean;
  showConsoleBar: boolean;
  showSideBar: boolean;
  /** Whether the developer sidebar is collapsed to its rail. */
  sidebarCollapsed: boolean;
  pinnedRoute: string | null;
  consoleBarHeight: number;
  consoleBarTab: string;
  searchParams: string | Record<string, unknown>;
  logFilter: string;
  notificationFilter: string;
  lastViewLimit: boolean;
  dataPath: string | null;
  configPath: string | null;
  configPanel: DevPanelState;
  randomizationPanel: DevPanelState;
  routePanel: DevPanelState;
}

/** A view's slot for its stepper's serialised state. */
export interface StepperSlot {
  data?: { stepperState: SerializedStepper };
}

/** Participant state that survives a page reload. */
export interface BrowserPersistedState {
  knownUser: boolean;
  lastRoute: string;
  docRef: string | null;
  privateDocRef: string | null;
  completionCode: string | null;
  currentViewDone: boolean;
  consented: boolean;
  withdrawn: boolean;
  done: boolean;
  reset: boolean;
  totalWrites: number;
  lastWrite: number | null;
  approxDataSize: number;
  useSeed: boolean;
  seedID: string;
  seedSet: boolean;
  viewSteppers: Record<string, StepperSlot>;
  possibleConditions: Record<string, unknown>;
  seqtimeline: unknown[];
  routes: unknown[];
  conditions: Record<string, unknown>;
  randomizedRoutes: Record<string, unknown>;
}

/** State that starts over on every page load. */
export interface BrowserEphemeralState {
  forceNavigate: boolean;
  steppers: Record<string, Stepper>;
  dbConnected: boolean;
  dbChanges: boolean;
  urls: Record<string, string>;
  /** Values set with `setRuntimeConfig`, kept apart from the resolved settings. */
  runtimeConfig: Record<string, unknown>;
  /** Components registered with `setAppComponent`. */
  appComponents: Record<string, unknown>;
}

/** What the browser reports about itself, with the looked-up IP address. */
export interface BrowserFingerprint {
  ip: string;
  userAgent: string;
  language: string;
  webdriver: boolean;
}

/** Data kept apart from the public record. */
export interface PrivateData {
  recruitmentInfo: Record<string, unknown>;
  withdrawData: Record<string, unknown>;
  browserFingerprint: BrowserFingerprint | Record<string, never>;
}

/** One visited route with the time spent on it. */
export interface RouteRecord {
  route: string;
  timestamp: number;
  timeDelta: number | null;
}

/** A window event with the data service's timestamp. */
export interface WindowEventRecord {
  event_type: string;
  timestamp: unknown;
  event_data?: unknown;
}

/** The participant's public record as written to the data service. */
export interface DataRecord {
  appStartTime: number;
  seedID: string;
  firebaseAnonAuthID: string;
  firebaseDocID: string;
  trialNum: number;
  consented: boolean;
  verifiedVisibility: boolean;
  done: boolean;
  /** Data-service timestamp of consent, stored opaquely. */
  starttime: unknown;
  /** Data-service timestamp of completion or withdrawal, stored opaquely. */
  endtime: unknown;
  recruitmentService: string;
  browserData: WindowEventRecord[];
  withdrawn: boolean;
  routeOrder: RouteRecord[];
  conditions: Record<string, unknown>;
  randomizedRoutes: Record<string, unknown>;
  /** The resolved settings without the Firebase credentials, plus any runtime overrides. */
  smileConfig: Omit<SmileSettings, "firebase"> & { runtime?: Record<string, unknown> };
  studyData: unknown[];
  /** Properties added with `recordProperty`. */
  [property: string]: unknown;
}

/**
 * The store's state as the factory returns it. The browser-backed namespaces
 * are storage refs, which Pinia unwraps on the store.
 */
export interface SmileStoreState {
  browserPersisted: RemovableRef<BrowserPersistedState>;
  browserEphemeral: BrowserEphemeralState;
  dev: RemovableRef<DevState> | DevState;
  private: PrivateData;
  data: DataRecord;
  config: SmileSettings;
}

////////////  SET THE SEED FOR RANDOMIZATION //////////

// note: we only need to run this on page load (not every time smilestore.js is imported in another file)
// the client plugin calls this once before the first page renders

/**
 * Establishes the participant's random seed from the persisted state under
 * `storageKey` and seeds the global random number generator with it.
 * @param {string} storageKey - localStorage key of the participant's persisted state
 */
export function initializeSeed(storageKey: string): void {
  // get local storage
  const existingLocalStorage = JSON.parse(localStorage.getItem(storageKey) ?? "null");

  let seed;
  // if there is no local storage, then definitely have to set seed
  if (!existingLocalStorage) {
    seed = uuidv4();
  } else {
    // if there is local storage, check if we have seed usage turned on
    if (existingLocalStorage.useSeed) {
      // does seed already exist?
      const seedSet = existingLocalStorage.seedSet;
      if (seedSet) {
        // if seed already exists, get seedID
        seed = existingLocalStorage.seedID;
      } else {
        // if seed is not set, generate a new seed
        seed = uuidv4();
      }
    } else {
      // if seed usage is turned off, don't set seed
      seed = null;
    }
  }

  // if seed is not null
  if (seed) {
    // set the seed
    seedrandom(seed, { global: true });
    //console.log('Set global seed to ' + seed)

    // save to local storage
    localStorage.setItem(
      storageKey,
      JSON.stringify({ ...existingLocalStorage, seedID: seed, seedSet: true }),
    );
  }
}

/////// continue with setting up smilestore ///////
/**
 * Determines the initial route based on application mode
 * @param {string} mode - Application mode ('development', 'presentation', or other)
 * @returns {string} Initial route name to use
 * - 'recruit' for development mode
 * - 'presentation_home' for presentation mode
 * - 'landing' for all other modes
 */
function initLastRoute(mode: string): string {
  if (mode === "development") {
    return "recruit";
  }
  if (mode === "presentation") {
    return "presentation_home";
  }
  return "landing";
}

/**
 * Removes Firebase configuration from a settings object
 * @param {Object} config - Settings object that may contain Firebase settings
 * @param {Object} [config.firebase] - Firebase settings to remove
 * @returns {Object} Settings object with Firebase settings removed
 */
function removeFirestore(config: SmileSettings): Omit<SmileSettings, "firebase"> {
  const { firebase, ...rest } = config;
  return rest;
}

/**
 * Initial state values for different store sections
 * The following sections define initial values for:
 * - Dev settings (initDev): Development-related UI state and settings that sync with localStorage
 * - Local settings (initLocal): User-specific state that syncs with localStorage
 * - Global settings (initGlobal): Ephemeral state that resets on page refresh
 */

const initDev: DevState = {
  // syncs with local storage
  viewProvidesAutofill: null, // does current page offer autofil (transient)
  viewProvidesStepper: false, // does current page provide a trial stepper (transient)
  showConsoleBar: false, // show/hide the data base bottom (transient)
  showSideBar: false,
  sidebarCollapsed: false,
  pinnedRoute: null,
  consoleBarHeight: 300, // height of the data bar (transient)
  consoleBarTab: "browse", // which tab to show in the data bar (transient)
  searchParams: "", // search parameters (transient)
  logFilter: "All", // what level of log messages to show (transient)
  notificationFilter: "Errors only", // what level of notifications to show (transient)
  lastViewLimit: false, // limits logs to the last page (transient)
  dataPath: null, // path to the data (transient)
  configPath: null, // path to the config (transient)
  // panel locations (transient)
  configPanel: { type: "local", visible: false, x: -280, y: 0 },
  randomizationPanel: { visible: false, x: -130, y: 0 },
  routePanel: { visible: false, x: -0, y: -3 },
};

const initBrowserPersisted = (mode: string): BrowserPersistedState => ({
  // syncs with local storage
  knownUser: false,
  lastRoute: initLastRoute(mode),
  docRef: null,
  privateDocRef: null,
  completionCode: null,
  currentViewDone: false,
  consented: false,
  withdrawn: false,
  done: false,
  reset: false,
  totalWrites: 0,
  lastWrite: null,
  approxDataSize: 0,
  useSeed: true, // do you want to use a random seed based on the participant's ID?
  seedID: "",
  seedSet: false,
  viewSteppers: {},
  possibleConditions: {},
  seqtimeline: [],
  routes: [],
  conditions: {}, // tracking conditions both locally and remotely
  randomizedRoutes: {}, // tracking randomized route assignments both locally and remotely
});

const initBrowserEphemeral: BrowserEphemeralState = {
  // ephemeral state, resets on browser refresh
  forceNavigate: false,
  steppers: {}, // Store for HStepper instances
  dbConnected: false,
  dbChanges: true,
  runtimeConfig: {},
  appComponents: {},
  urls: {
    prolific: "?PROLIFIC_PID=XXXX&STUDY_ID=XXXX&SESSION_ID=XXXXX#/welcome/prolific/",
    cloudresearch:
      "#/welcome/cloudresearch/?assignmentId=123RVWYBAZW00EXAMPLE456RVWYBAZW00EXAMPLE&hitId=123RVWYBAZW00EXAMPLE&turkSubmitTo=https://www.mturk.com/&workerId=AZ3456EXAMPLE",
    mturk:
      "#/mturk/?assignmentId=123RVWYBAZW00EXAMPLE456RVWYBAZW00EXAMPLE&hitId=123RVWYBAZW00EXAMPLE&turkSubmitTo=https://www.mturk.com/&workerId=AZ3456EXAMPLE",
    citizensci:
      "#/welcome/citizensci/?CITIZEN_ID=XXXXX&CITIZEN_STUDY_ID=123RVWYBAZW00EXAMPLE&CITIZEN_SESSION_ID=AZ3456EXAMPLE",
    web: "#/welcome",
  },
};

/**
 * @module smilestore
 * @description Main Pinia store for managing SMILE application state.
 * Handles:
 * - Local storage state (persisted between sessions)
 * - Global ephemeral state (resets on refresh)
 * - Development configuration state
 * - Private user data
 * - Public experiment data
 * - Application configuration
 *
 * The store is divided into several namespaces:
 * - browserPersisted: Persisted state synced with localStorage
 * - browserEphemeral: Ephemeral state that resets on refresh
 * - dev: Development-only state and configuration
 * - private: Sensitive user data not synced to database
 * - data: Public experiment data synced to database
 * - config: Application configuration settings
 */
export const useSmileStore = defineStore("smilestore", {
  // arrow function recommended for full type inference
  state: (): SmileStoreState => ({
    browserPersisted: useStorage(
      settings().localStorageKey,
      initBrowserPersisted(settings().mode),
      localStorage,
      { mergeDefaults: true },
    ),
    browserEphemeral: initBrowserEphemeral,
    dev:
      settings().mode === "development"
        ? useStorage(settings().devLocalStorageKey, initDev, localStorage, { mergeDefaults: true })
        : initDev,
    private: {
      recruitmentInfo: {},
      withdrawData: {},
      browserFingerprint: {}, // empty
    },
    data: {
      // syncs with firestore
      appStartTime: Date.now(),
      seedID: "",
      firebaseAnonAuthID: "",
      firebaseDocID: "",
      trialNum: 0, // not being updated correctly
      consented: false,
      verifiedVisibility: false,
      done: false,
      starttime: null, // time consented
      endtime: null, // time finished or withdrew
      recruitmentService: "web", // fake
      browserData: [], // empty
      withdrawn: false, // false
      routeOrder: [],
      conditions: {},
      randomizedRoutes: {},
      smileConfig: removeFirestore(settings()), //  adding config info to firebase document
      studyData: [],
    },
    config: settings(),
  }),

  getters: {
    isDataBarVisible: (state) => state.dev.showConsoleBar,
    isKnownUser: (state) => state.browserPersisted.knownUser,
    isConsented: (state) => state.browserPersisted.consented,
    isWithdrawn: (state) => state.browserPersisted.withdrawn,
    isDone: (state) => state.browserPersisted.done,
    lastRoute: (state) => state.browserPersisted.lastRoute,
    isDBConnected: (state) => state.browserEphemeral.dbConnected,
    hasAutofill: (state) => state.dev.viewProvidesAutofill,
    searchParams: (state) => state.dev.searchParams,
    recruitmentService: (state) => state.data.recruitmentService,
    isSeedSet: (state) => state.browserPersisted.seedSet,
    getSeedID: (state) => state.browserPersisted.seedID,
    getLocal: (state) => state.browserPersisted,
    getConditions: (state) => state.browserPersisted.conditions,
    getRandomizedRoutes: (state) => state.browserPersisted.randomizedRoutes,
    verifiedVisibility: (state) => state.data.verifiedVisibility,
    getShortId: (state) => {
      if (!state.browserPersisted.docRef || typeof state.browserPersisted.docRef !== "string")
        return "N/A";
      //const lastDashIndex = state.browserPersisted.docRef.lastIndexOf('-')
      return `${state.browserPersisted.docRef.substring(0, 10)}`;
    },
  },

  actions: {
    /**
     * Manually synchronizes local state to remote data store
     * @description Copies conditions, randomized routes, and seed ID from local state to the remote data store.
     * Used when database connection is restored after being offline.
     */
    manualSyncLocalToData() {
      // sync conditions to remote
      const log = useLog();
      log.debug("SMILESTORE: syncing conditions, randomized routes to remote");
      this.data.conditions = this.browserPersisted.conditions;
      this.data.randomizedRoutes = this.browserPersisted.randomizedRoutes;
      this.data.seedID = this.browserPersisted.seedID;
    },

    /**
     * Sets database connection status to connected and syncs local data
     * @description When transitioning from disconnected to connected state,
     * synchronizes local state data to the remote database before setting
     * the connection status to true. This ensures data consistency after
     * reconnecting.
     */
    setDBConnected() {
      if (this.browserEphemeral.dbConnected === false) {
        this.manualSyncLocalToData();
      }
      this.browserEphemeral.dbConnected = true;
    },

    /**
     * Sets search parameters in dev state
     * @param {Object} searchParams - URL search parameters object to store
     * @description Updates the dev state's searchParams property with the provided search parameters.
     * Used to track and access URL query parameters throughout the application.
     */
    setSearchParams(searchParams: string | Record<string, unknown>) {
      this.dev.searchParams = searchParams;
    },

    /**
     * Sets consent status to true and records start time
     * @description Updates both local and remote data stores to indicate participant has consented.
     * Also records the current timestamp as the experiment start time in the remote data store.
     */
    setConsented() {
      this.browserPersisted.consented = true;
      this.data.consented = true;
      this.data.starttime = service.now();
    },

    /**
     * Sets consent status to false
     * @description Updates both local and remote data stores to indicate participant has not consented.
     */
    setUnconsented() {
      this.browserPersisted.consented = false;
      this.data.consented = false;
    },

    /**
     * Sets withdrawn status to true and records withdrawal time
     * @param {Object} forminfo - Form information object containing withdrawal details
     * @description Updates both local and remote data stores to indicate participant has withdrawn.
     * Also records the current timestamp as the withdrawal time in the remote data store.
     */
    setWithdrawn(forminfo: Record<string, unknown>) {
      this.browserPersisted.withdrawn = true;
      this.data.withdrawn = true;
      this.private.withdrawData = forminfo;
      this.data.endtime = service.now();
    },

    /**
     * Sets done status to true and records end time
     * @description Updates both local and remote data stores to indicate participant has completed the experiment.
     * Also records the current timestamp as the completion time in the remote data store.
     */
    setDone() {
      this.browserPersisted.done = true;
      this.data.done = true;
      this.data.endtime = service.now();
    },

    /**
     * Sets completion code
     * @param {string} code - Completion code to set
     * @description Updates the local state with the provided completion code.
     */
    setCompletionCode(code: string) {
      this.browserPersisted.completionCode = code;
    },

    /**
     * Resets the application state
     * @description Resets the local state to its initial values.
     */
    resetApp() {
      this.browserPersisted.reset = true;
    },

    /**
     * Sets the seed ID
     * @param {string} seed - Seed ID to set
     * @description Updates the local state with the provided seed ID.
     */
    setSeedID(seed: string) {
      if (seed === this.browserPersisted.seedID) {
        console.debug("SMILESTORE: seed already set to", seed);
        return;
      }
      this.browserPersisted.seedID = seed;
      this.data.seedID = seed;
      this.browserPersisted.seedSet = true;

      // After setting a seed we should clear out randomized settings
      this.browserPersisted.conditions = {};
      this.browserPersisted.randomizedRoutes = {};
      this.data.conditions = {};
      this.data.randomizedRoutes = {};
    },

    /**
     * Registers a stepper for a given view
     * @param {string} view - View name to register stepper for
     * @param {Stepper} [stepper] - Optional Stepper instance to register
     * @description Adds a new stepper object to the local state's viewSteppers array and optionally registers a Stepper instance in global state.
     * @returns {Stepper} The registered stepper instance
     */
    registerStepper(view: string, stepper: Stepper | null = null): Stepper | undefined {
      // allocate a new serialization space
      this.browserPersisted.viewSteppers[view] = {};

      // register the stepper in global state
      if (stepper) {
        if (!this.browserEphemeral.steppers) {
          this.browserEphemeral.steppers = {};
        }
        this.browserEphemeral.steppers[view] = stepper;

        // force a save
        stepper.save(view);
      }
      // return the active stepper
      return this.browserEphemeral.steppers?.[view];
    },

    /**
     * Retrieves a stepper for a given view
     * @param {string} view - View name to get stepper for
     * @returns {Object} Stepper object for the given view
     * @description Returns the stepper object for the specified view from the local state.
     */

    getStepper(view: string): StepperSlot | undefined {
      return this.browserPersisted.viewSteppers[view];
    },

    /**
     * Resets a stepper for a given view
     * @param {string} view - View name to reset stepper for
     * @description Resets the stepper object for the specified view in the local state.
     */
    resetStepper(view: string) {
      if (this.browserPersisted.viewSteppers[view]) {
        this.browserPersisted.viewSteppers[view] = {};
      }
    },

    /**
     * Records a window event
     * @param {string} type - Event type
     * @param {Object} [event_data] - Optional event data object
     * @description Records a window event in the browserData array.
     */
    recordWindowEvent(type: string, event_data: unknown = null) {
      if (event_data) {
        this.data.browserData.push({
          event_type: type,
          timestamp: service.now(),
          event_data,
        });
      } else {
        this.data.browserData.push({
          event_type: type,
          timestamp: service.now(),
        });
      }
    },

    /**
     * Retrieves browser fingerprint information
     * @returns {Promise<Object>} Browser fingerprint information
     * @description Retrieves browser fingerprint information from the IP address of the user.
     * This is not "real" browser fingerprinting, but it's close enough for our purposes.
     * It just finds things like browser version, OS, and IP address of user which can be helpful for debugging purposes.
     */
    getBrowserFingerprint() {
      // this is not "real" browser fingerprinting, but it's close enough for our purposes
      // it just finds things like browser version, OS, and IP address of user
      // which can be helpful for debugging purposes
      let ip = "unknown";
      const log = useLog();
      // Make a request for a user with a given ID
      $fetch<{ ip?: string }>("https://api.ipify.org/?format=json")
        .then((response) => {
          // handle success

          // check if ip field exists
          if (response.ip) {
            ip = response.ip;
            log.success("SMILESTORE: User IP address detected (using api.ipify.org): " + ip);
          }
        })
        .catch((error) => {
          // handle error
          log.log(error);
        })
        .finally(() => {
          // always executed
          const { language } = window.navigator;
          const { webdriver } = window.navigator;
          const { userAgent } = window.navigator;
          this.setFingerPrint(ip, userAgent, language, webdriver);
        });
    },

    /**
     * Sets browser fingerprint information
     * @param {string} ip - IP address of user
     * @param {string} userAgent - User agent string
     * @param {string} language - Browser language
     * @param {boolean} webdriver - Webdriver status
     * @description Sets the browser fingerprint information in the private state.
     */
    setFingerPrint(ip: string, userAgent: string, language: string, webdriver: boolean) {
      const log = useLog();
      this.private.browserFingerprint = {
        ip,
        userAgent,
        language,
        webdriver,
      };
      log.log("Browser fingerprint: " + JSON.stringify(this.data.browserFingerprint));
    },

    /**
     * Sets autofill status
     * @param {Function} fn - Autofill function to set
     * @description Sets the autofill status in the dev state.
     */
    setAutofill(fn: () => void) {
      this.dev.viewProvidesAutofill = fn;
    },

    /**
     * Removes autofill status
     * @description Removes the autofill status in the dev state.
     */
    removeAutofill() {
      this.dev.viewProvidesAutofill = null;
    },

    /**
     * Sets recruitment service
     * @param {string} service - Recruitment service to set
     * @param {Object} info - Recruitment information object
     * @description Sets the recruitment service and information in the data and private states.
     */
    setRecruitmentService(service: string, info: Record<string, unknown>) {
      this.data.recruitmentService = service;
      this.private.recruitmentInfo = info;
    },

    /**
     * Autofills a view
     * @description If the view provides autofill, this function will call the autofill function.
     */
    autofill() {
      if (this.dev.viewProvidesAutofill) {
        this.dev.viewProvidesAutofill();
        const log = useLog();
        log.warn("DEV MODE: View was autofilled by a user-provided component function");
      }
    },

    /**
     * Records data
     * @param {Object} data - Data to record
     * @description Records the provided data in the data state.
     */
    recordData(data: unknown) {
      this.data.studyData.push(JSON.parse(JSON.stringify(data)));
    },

    /**
     * Records a property
     * @param {string} name - Property name
     * @param {Object} data - Data to record
     * @description Records the provided data in the data state under the specified property name.
     */
    recordProperty(name: string, data: unknown) {
      this.data[name] = JSON.parse(JSON.stringify(data));
    },

    /**
     * Verifies visibility
     * @param {boolean} value - Visibility value
     * @description Records the provided visibility value in the data state.
     */
    verifyVisibility(value: boolean) {
      this.data.verifiedVisibility = value;
    },

    /**
     * Sets a condition
     * @param {string} name - Condition name
     * @param {Object} cond - Condition object
     * @description Sets the condition in the local and data states.
     */
    setCondition(name: string, cond: unknown) {
      this.browserPersisted.conditions[name] = cond;
      this.data.conditions[name] = cond;
    },

    /**
     * Sets a randomized route
     * @param {string} name - Route name
     * @param {Object} route - Route object
     * @description Sets the randomized route in the local and data states.
     */
    setRandomizedRoute(name: string, route: unknown) {
      this.browserPersisted.randomizedRoutes[name] = route;
      this.data.randomizedRoutes[name] = route;
    },

    /**
     * Sets known user status
     * @description Sets the known user status in the local and data states.
     */
    async setKnown() {
      const log = useLog();
      // TODO: this need to have an exception handler wrapping around it
      // because things go wrong
      this.browserPersisted.knownUser = true;
      this.data.seedID = this.browserPersisted.seedID;
      // A presentation build is for reading the experiment, not running it:
      // the visitor is known locally so the pages flow, but no record is created.
      if (settings().mode === "presentation") {
        log.log("SMILESTORE: presentation mode, not creating a record");
        return;
      }
      this.browserPersisted.docRef = await service.createRecord(this.data);
      this.browserPersisted.privateDocRef = await service.createPrivateRecord(
        this.private,
        this.browserPersisted.docRef as string, // null only when the record failed to create
      );
      if (this.browserPersisted.docRef) {
        this.setDBConnected();
      } else {
        log.error("SMILESTORE: could not create document in firebase");
      }
    },

    /**
     * Loads data from the database
     * @description Loads data from the database and sets the data state.
     */
    async loadData() {
      let data;
      if (this.browserPersisted.docRef) {
        data = await service.loadRecord(this.browserPersisted.docRef);
        // ALSO WHAT IF THIS FAILS?
      }
      if (data) {
        this.data = data as DataRecord;
        this.browserPersisted.approxDataSize = sizeof(data);
        this.setDBConnected();
      }
    },

    /**
     * Sets the last route
     * @param {string} route - Route to set
     * @description Sets the last route in the local state.
     */
    setLastRoute(route: string) {
      this.browserPersisted.lastRoute = route;
      // if (route !== 'config') {
      //   this.browserPersisted.lastRoute = route
      // }
    },

    /**
     * Records a route
     * @param {string} route - Route to record
     * @description Records a route in the data state.
     */
    recordRoute(route: string) {
      const currentTime = Date.now();

      // If there's a previous route, update its delta
      if (this.data.routeOrder.length > 0) {
        const lastIndex = this.data.routeOrder.length - 1;
        const lastRoute = this.data.routeOrder[lastIndex]!;

        // Calculate and update the delta for the previous route
        this.data.routeOrder[lastIndex] = {
          ...lastRoute,
          timeDelta: currentTime - lastRoute.timestamp,
        };
      }

      // Add the new route without a delta (will be calculated on next route change)
      this.data.routeOrder.push({
        route,
        timestamp: currentTime,
        timeDelta: null, // Delta will be set when next route is recorded
      });
    },

    /**
     * Saves data to the database
     * @param {boolean} [force=false] - Whether to force the save
     * @description Saves the data to the database.
     */
    async saveData(force = false) {
      const log = useLog();
      if (settings().mode === "presentation") {
        log.log("SMILESTORE: presentation mode, nothing is saved");
        return;
      }
      if (this.isDBConnected) {
        if (!force && this.browserPersisted.totalWrites >= settings().project.maxWrites) {
          log.error(
            "SMILESTORE: max writes reached to firebase.  Data NOT saved.  Call saveData() less numerously to avoid problems/cost issues.",
          );
          return;
        }

        if (
          !force &&
          this.browserPersisted.lastWrite &&
          Date.now() - this.browserPersisted.lastWrite < settings().project.minWriteInterval
        ) {
          log.error(
            `SMILESTORE: write interval too short for firebase (${settings().project.minWriteInterval}).  \
            Data NOT saved. Call saveData() less frequently to avoid problems/cost issues. See the \
            smile.project.minWriteInterval module option to alter this setting.`,
          );
          // console.error(Date.now() - this.browserPersisted.lastWrite)
          return;
        }

        // connected implies a record reference
        const docRef = this.browserPersisted.docRef as string;
        await service.updateRecord(this.data, docRef);
        await service.updatePrivateRecord(this.private, docRef);
        //console.log('data size = ', sizeof(data))
        this.browserPersisted.approxDataSize = sizeof(this.data);
        this.browserPersisted.totalWrites += 1;
        this.browserPersisted.lastWrite = Date.now();
        //this.browserEphemeral.snapshot = { ...smilestore.$state.data }
        this.browserEphemeral.dbChanges = false; // reset the changes flag
        log.success(
          "SMILESTORE: saveData() Request to firebase successful (force = " + force + ")",
        );
      } else if (!this.data.consented && !this.browserPersisted.consented) {
        log.log("SMILESTORE: not saving because not consented");
      } else {
        log.error("SMILESTORE: can't save data, not connected to firebase");
      }
    },

    /**
     * Resets the local state
     * @description Resets the local state to its initial values.
     */
    resetLocal() {
      // this.browserPersisted.knownUser = false
      // this.browserPersisted.lastRoute = 'welcome'
      // this.browserEphemeral.dbConnected = false
      this.$reset();
    },

    /**
     * Gets a condition by name
     * @param {string} name - Condition name
     * @returns {Object} Condition object
     * @description Returns the condition object for the specified name from the local state.
     */
    getConditionByName(name: string): unknown {
      return this.browserPersisted.conditions[name];
    },

    /**
     * Gets a randomized route by name
     * @param {string} name - Route name
     * @returns {Object} Route object
     * @description Returns the route object for the specified name from the local state.
     */
    getRandomizedRouteByName(name: string): unknown {
      return this.browserPersisted.randomizedRoutes[name];
    },
  },
});

export default useSmileStore;
