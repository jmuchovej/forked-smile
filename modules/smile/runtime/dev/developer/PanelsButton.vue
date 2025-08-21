<script setup lang="ts">
  import { useDevPanels, type DevPanelLayout } from "./useDevPanels";

  const panels = useDevPanels();

  const currentState = panels.layout;
  const cycleState = () => {
    panels.cycle();
  };

  /** The icon layer's panel glyph for each layout; the rest follow. */
  const PANEL_ICONS: Partial<Record<DevPanelLayout, string>> = {
    both: "i-lucide-panels-right-bottom",
    none: "i-lucide-app-window-mac",
  };
</script>

<template>
  <UButton
    :icon="PANEL_ICONS[currentState]"
    color="neutral"
    variant="ghost"
    size="sm"
    :data-tooltip="
      currentState === 'both'
        ? 'Both panels visible'
        : currentState === 'none'
          ? 'Both panels hidden'
          : currentState === 'sidebar'
            ? 'Sidebar visible'
            : 'Console visible'
    "
    data-smile="panels"
    @click="cycleState">
    <!-- Only sidebar visible -->
    <svg
      v-if="currentState === 'sidebar'"
      xmlns="http://www.w3.org/2000/svg"
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      class="lucide lucide-panel-right-icon lucide-panel-right">
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M15 3v18" />
    </svg>

    <!-- Only console visible -->
    <svg
      v-if="currentState === 'console'"
      xmlns="http://www.w3.org/2000/svg"
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      class="lucide lucide-panel-bottom-icon lucide-panel-bottom">
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M3 15h18" />
    </svg>
  </UButton>
</template>
