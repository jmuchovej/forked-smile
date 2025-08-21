<script setup lang="ts">
  import { useDevPanels, type DevPanelLayout } from "./useDevPanels";

  const panels = useDevPanels();

  const currentState = panels.layout;
  const cycleState = () => {
    panels.cycle();
  };

  /** The icon layer's panel glyph for each layout. */
  const PANEL_ICONS: Record<DevPanelLayout, string> = {
    both: "i-lucide-panels-right-bottom",
    none: "i-lucide-app-window-mac",
    sidebar: "i-lucide-panel-right",
    console: "i-lucide-panel-bottom",
  };

  const PANEL_LABELS: Record<DevPanelLayout, string> = {
    both: "Both panels visible",
    none: "Both panels hidden",
    sidebar: "Sidebar visible",
    console: "Console visible",
  };
</script>

<template>
  <UTooltip :text="PANEL_LABELS[currentState]">
    <UButton
      :icon="PANEL_ICONS[currentState]"
      color="neutral"
      variant="ghost"
      size="sm"
      :aria-label="PANEL_LABELS[currentState]"
      data-smile="panels"
      @click="cycleState" />
  </UTooltip>
</template>
