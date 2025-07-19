import { useRuntimeConfig } from "#app";

import { resolveSmileSettings, type SmileSettings } from "../settings";
import type { SmilePublicRuntimeConfig } from "../types";

/**
 * The resolved settings the framework's stores and services run with:
 * mode, project, Firebase and the derived storage keys. Pages that only
 * need the experiment should use `useSmileConfig()`.
 */
export function useSmileSettings(): SmileSettings {
  const runtimeConfig = useRuntimeConfig();
  return resolveSmileSettings(
    runtimeConfig.public.smile as Partial<SmilePublicRuntimeConfig> | undefined,
  );
}
