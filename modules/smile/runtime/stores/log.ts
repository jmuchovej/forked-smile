/**
 * @module log
 * @description Pinia store for managing application logging functionality. Provides methods for:
 * - Logging messages at different levels (debug, info, warn, error)
 * - Capturing stack traces
 * - Formatting log messages
 * - Notifying users of important events
 * - Integrating with the application's global state management
 */
import { defineStore } from "pinia";

import { useSmileSettings } from "../composables/useSmileSettings";
import { notify } from "../notify";
import useSmileStore from "./smilestore";

// Resolved on use rather than at import: the runtime config is only reachable
// once the Nuxt app exists.
const settings = () => useSmileSettings();

/** Severity of a log entry. */
export type LogLevel = "log" | "debug" | "warn" | "error" | "success";

/** One recorded message. */
export interface LogEntry {
  type: LogLevel;
  /** Local time of the call. */
  time: string;
  message: string;
  /** The caller's file, line and column, or `(could not parse trace)`. */
  trace: string;
}

export interface LogState {
  /** Every entry of the session. */
  history: LogEntry[];
  /** The entries since the last page change. */
  page_history: LogEntry[];
}

/**
 * Gets a formatted stack trace string from the current execution context
 * @returns {string} A formatted string containing the file path, line number and column number of the caller,
 *                   or '(could not parse trace)' if parsing fails
 * @example
 * // Returns something like: "src/components/MyComponent.vue (line 42, column 3)"
 * const trace = getLogTrace();
 */
function getLogTrace(): string {
  // some browsers use 'at ', some use '@'
  const lines = (new Error().stack ?? "")
    .split("\n")
    .filter((line) => line.includes("at ") || line.includes("@"));
  if (lines.length < 4) {
    return "(could not parse trace)";
  }
  // strip leading 'http://localhost:xxx/.../.../.../' and '?t=xxx' query param, if present
  const regex =
    /(?:at\s|@)(?:.*?\s\()?(http:\/\/localhost:\d+\/\w+\/\w+\/\w+\/)?(?<filePath>.+?)(?:\?.*?)?(?::(?<lineNumber>\d+):(?<columnNumber>\d+))\)?/;
  const match = regex.exec(lines[3] ?? "");
  if (match?.groups) {
    return `${match.groups.filePath} (line ${match.groups.lineNumber}, column ${match.groups.columnNumber})`;
  } else {
    return "(could not parse trace)";
  }
}

/**
 * Converts an array of arguments into a single string representation
 * @param {Array} args - Array of arguments to convert to string
 * @returns {string} Space-separated string of all arguments, with objects JSON stringified
 * @example
 * // Returns "hello 42 {"foo":"bar"}"
 * argsToString(["hello", 42, {foo: "bar"}])
 */
function argsToString(args: unknown[]): string {
  return args
    .map((arg) => {
      if (typeof arg === "object") {
        try {
          return JSON.stringify(arg);
        } catch (e) {
          return "";
        }
      } else {
        return String(arg);
      }
    })
    .join(" ");
}

/**
 * Pinia store for managing application logging functionality
 * @returns {Object} Store instance with state and actions for logging
 * @example
 * const logStore = useLogStore()
 * logStore.log('Hello world') // Logs a message
 * logStore.warn('Warning message') // Logs a warning
 * logStore.debug('Debug info') // Logs debug info in development mode
 */
export const useLog = defineStore("log", {
  /**
   * State for the log store
   * @returns {Object} Store state object
   * @property {Array} history - Array containing all log messages across the entire session
   * @property {Array} page_history - Array containing log messages for the current page/route only
   */
  state: (): LogState => ({
    history: [],
    page_history: [],
  }),
  actions: {
    /**
     * Adds a message to both the global history and page history arrays
     * @param {Object} msg - The message object to add to history
     */
    addToHistory(msg: LogEntry) {
      this.history.push(msg);
      this.page_history.push(msg);
    },

    /**
     * Clears the page-specific history array while preserving global history
     */
    clearPageHistory() {
      this.page_history = [];
    },

    /**
     * Logs a standard message to history
     * @param {...*} args - Arguments to log, will be converted to string
     */
    log(...args: unknown[]) {
      const message = argsToString(args);
      const msg: LogEntry = {
        type: "log",
        time: new Date().toLocaleTimeString("en-US", { timeZoneName: "short" }),
        message: message,
        trace: getLogTrace(),
      };
      this.addToHistory(msg);
    },

    /**
     * Logs a debug message to history and console in development mode
     * @param {...*} args - Arguments to log, will be converted to string
     */
    debug(...args: unknown[]) {
      const message = argsToString(args);
      const msg: LogEntry = {
        type: "debug",
        time: new Date().toLocaleTimeString("en-US", { timeZoneName: "short" }),
        message: message,
        trace: getLogTrace(),
      };
      if (settings().mode === "development") {
        console.log(message);
      }
      this.addToHistory(msg);
    },

    /**
     * Logs a warning message to history and optionally shows notification based on settings
     * @param {...*} args - Arguments to log, will be converted to string
     */
    warn(...args: unknown[]) {
      // Typed here so that the participant store's type does not feed back into this one
      const notificationFilter: string = useSmileStore().dev.notificationFilter;
      const message = argsToString(args);
      const msg: LogEntry = {
        type: "warn",
        time: new Date().toLocaleTimeString("en-US", { timeZoneName: "short" }),
        message: message,
        trace: getLogTrace(),
      };
      if (
        notificationFilter !== "None" &&
        (notificationFilter == "Warnings and Errors" || notificationFilter == "Warnings only") &&
        settings().mode === "development"
      ) {
        notify("warning", message);
      }
      console.warn(message);
      this.addToHistory(msg);
    },

    /**
     * Logs an error message to history and optionally shows notification based on settings
     * @param {...*} args - Arguments to log, will be converted to string
     */
    error(...args: unknown[]) {
      // Typed here so that the participant store's type does not feed back into this one
      const notificationFilter: string = useSmileStore().dev.notificationFilter;
      const message = argsToString(args);
      const msg: LogEntry = {
        type: "error",
        time: new Date().toLocaleTimeString("en-US", { timeZoneName: "short" }),
        message: message,
        trace: getLogTrace(),
      };
      if (
        notificationFilter !== "None" &&
        (notificationFilter == "Warnings and Errors" || notificationFilter == "Errors only") &&
        settings().mode === "development"
      ) {
        notify("error", message);
      }
      console.error(message);
      this.addToHistory(msg);
    },

    /**
     * Logs a success message to history and optionally shows notification based on settings
     * @param {...*} args - Arguments to log, will be converted to string
     */
    success(...args: unknown[]) {
      // Typed here so that the participant store's type does not feed back into this one
      const notificationFilter: string = useSmileStore().dev.notificationFilter;
      const message = argsToString(args);
      const msg: LogEntry = {
        type: "success",
        time: new Date().toLocaleTimeString("en-US", { timeZoneName: "short" }),
        message: message,
        trace: getLogTrace(),
      };
      if (
        notificationFilter !== "None" &&
        (notificationFilter == "All" || notificationFilter == "Success only") &&
        settings().mode === "development"
      ) {
        notify("success", message);
      }
      console.log(message);
      this.addToHistory(msg);
    },
  },
});

export default useLog;
