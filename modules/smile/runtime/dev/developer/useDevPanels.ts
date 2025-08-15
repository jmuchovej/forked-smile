import { computed } from "vue";
import type { ComputedRef, WritableComputedRef } from "vue";

import useSmileStore from "../../stores/smilestore";

/** Which developer panels are open, in the order the shortcut cycles them. */
export type DevPanelLayout = "none" | "sidebar" | "console" | "both";

const CYCLE: readonly DevPanelLayout[] = ["none", "sidebar", "console", "both"];

export interface DevPanels {
  /** Whether the developer sidebar is shown beside the page. */
  showSidebar: WritableComputedRef<boolean>;
  /** Whether the log console is shown below the page. */
  showConsole: WritableComputedRef<boolean>;
  /** Whether the sidebar is collapsed to its rail. */
  sidebarCollapsed: WritableComputedRef<boolean>;
  /** Height of the console in pixels. */
  consoleHeight: WritableComputedRef<number>;
  /** The current combination of open panels. */
  layout: ComputedRef<DevPanelLayout>;
  /** Step to the next combination: none, sidebar, console, both, none. */
  cycle: () => DevPanelLayout;
  /** Open exactly the given combination. */
  open: (which: DevPanelLayout) => void;
}

/**
 * The developer panels' layout, kept in the store's developer slice so it
 * persists across page loads independently of the participant's state.
 */
export function useDevPanels(): DevPanels {
  const store = useSmileStore();

  const showSidebar = computed({
    get: () => store.dev.showSideBar,
    set: (value: boolean) => {
      store.dev.showSideBar = value;
    },
  });
  const showConsole = computed({
    get: () => store.dev.showConsoleBar,
    set: (value: boolean) => {
      store.dev.showConsoleBar = value;
    },
  });
  const sidebarCollapsed = computed({
    get: () => store.dev.sidebarCollapsed,
    set: (value: boolean) => {
      store.dev.sidebarCollapsed = value;
    },
  });
  const consoleHeight = computed({
    get: () => store.dev.consoleBarHeight,
    set: (value: number) => {
      store.dev.consoleBarHeight = value;
    },
  });

  const layout = computed<DevPanelLayout>(() => {
    if (showSidebar.value && showConsole.value) return "both";
    if (showSidebar.value) return "sidebar";
    if (showConsole.value) return "console";
    return "none";
  });

  const open = (which: DevPanelLayout) => {
    showSidebar.value = which === "sidebar" || which === "both";
    showConsole.value = which === "console" || which === "both";
  };

  const cycle = () => {
    const next = CYCLE[(CYCLE.indexOf(layout.value) + 1) % CYCLE.length] ?? "none";
    open(next);
    return next;
  };

  return { showSidebar, showConsole, sidebarCollapsed, consoleHeight, layout, cycle, open };
}
