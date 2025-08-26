<script setup lang="ts">
  /**
   * The shell every experiment page renders inside.
   *
   * Shows which experiment is running and where the participant is in the
   * timeline, and reserves a status region for later capabilities (consent
   * state, data-save indicators, developer chrome). The page itself is the
   * body.
   */
  import { useWindowSize } from "@vueuse/core";
  import { computed } from "vue";

  import { useRoute } from "#app";
  // Nuxt copies layouts into a virtual template, so relative imports would
  // not resolve from there; go through the module alias instead.
  import { useAPI } from "#smile/runtime/composables/useAPI";
  import { useSmileConfig } from "#smile/runtime/composables/useSmileConfig";
  import { useSmileSettings } from "#smile/runtime/composables/useSmileSettings";
  import { useTimeline } from "#smile/runtime/composables/useTimeline";
  import { useDevPanels } from "#smile/runtime/dev/developer/useDevPanels";

  const route = useRoute();
  const config = useSmileConfig();
  const settings = useSmileSettings();
  const timeline = useTimeline();
  const api = useAPI();

  // The developer chrome is compiled out of production builds: under Nuxt's
  // Vite build `import.meta.dev` is a constant, so these branches and the
  // components behind them are dropped. The presentation bar is a runtime
  // choice, since a production build may run in presentation mode.
  const isDev = import.meta.dev;
  const isPresentation = settings.mode === "presentation";
  const panels = useDevPanels();

  // Aggressive window sizing: once the participant has verified visibility,
  // a viewport smaller than the requested box (plus the 40 pixel margin the
  // sizer has always allowed) replaces the page body with the triggered
  // sizer until the window fits again.
  interface WindowSizerExtra {
    width?: number;
    height?: number;
    aggressive?: boolean;
  }
  const windowSizer = config.extra<WindowSizerExtra>("windowSizer") ?? {};
  const sizerWidth = windowSizer.width ?? 800;
  const sizerHeight = windowSizer.height ?? 600;
  const { width: viewportWidth, height: viewportHeight } = useWindowSize();
  const tooSmall = computed(
    () =>
      windowSizer.aggressive === true &&
      api.store.data.verifiedVisibility === true &&
      (viewportWidth.value < sizerWidth + 40 || viewportHeight.value < sizerHeight + 40),
  );

  const experimentName = computed(() => {
    const fromRoute = route.meta.smileExperiment;
    if (typeof fromRoute === "string" && fromRoute.length > 0) return fromRoute;
    return config.experiment?.name ?? config.activeExperiment ?? "smile";
  });

  // Position in the timeline when the route is part of it; otherwise the
  // route name, so framework pages still show where they are.
  const position = computed(() => {
    const index = timeline.index.value;
    if (index >= 0) return `${index + 1} / ${timeline.length}`;
    return String(route.name ?? "");
  });

  const smileId = computed(() => timeline.current.value?.smileId ?? null);
</script>

<template>
  <UDashboardGroup>
    <UDashboardPanel id="smile-shell">
      <template #header>
        <UDashboardNavbar :title="experimentName" :toggle="false" data-smile="navbar">
          <template #right>
            <div class="flex items-center gap-2" data-smile="status">
              <SmileDevBar v-if="isDev" />
              <SmilePresentationBar v-if="isPresentation" />
              <SmileStatusBar />
              <UBadge v-if="smileId" color="neutral" variant="outline" data-smile="smile-id">
                {{ smileId }}
              </UBadge>
              <UBadge color="neutral" variant="subtle" data-smile="position">
                {{ position }}
              </UBadge>
            </div>
          </template>
        </UDashboardNavbar>
      </template>

      <template #body>
        <div class="mx-auto w-full max-w-4xl" data-smile="page">
          <SmileWindowSizerView
            v-if="tooSmall"
            triggered
            :width="sizerWidth"
            :height="sizerHeight"
            data-smile="sizer-overlay" />
          <slot v-else />
        </div>
      </template>

      <template #footer>
        <SmileProgressBar />
        <SmileDevLogPanel
          v-if="isDev && panels.showConsole.value"
          :style="{ height: `${panels.consoleHeight.value}px` }"
          class="border-default border-t"
          data-smile="dev-console" />
      </template>
    </UDashboardPanel>

    <SmileDevSidebar v-if="isDev && panels.showSidebar.value" />
  </UDashboardGroup>
</template>
