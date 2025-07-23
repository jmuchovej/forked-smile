import { defineNuxtPlugin } from "#app";

import { useSmileSettings } from "../composables/useSmileSettings";
import { configureFirestore } from "../services/firestore";
import { initializeSeed } from "../stores/smilestore";

/**
 * Prepares the participant session before the first page renders: hands the
 * resolved settings to the data service and establishes the random seed, so
 * that no view samples from an unseeded generator.
 */
export default defineNuxtPlugin(() => {
  const settings = useSmileSettings();
  configureFirestore(settings);
  initializeSeed(settings.localStorageKey);
});
