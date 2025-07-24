import { useToast } from "#imports";

/** Severity of a developer notification; maps onto a toast colour. */
export type NotifyLevel = "warning" | "error" | "success";

/**
 * Shows a developer-mode notification through Nuxt UI's toast. The log store
 * calls this in place of the Vite app's notification library, so it is kept
 * in its own file for the store's tests to replace.
 */
export function notify(level: NotifyLevel, message: string): void {
  useToast().add({ title: message, color: level });
}
