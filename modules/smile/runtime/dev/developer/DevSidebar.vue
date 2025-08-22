<script setup lang="ts">
  import DatabaseInfoPanel from "./DatabaseInfoPanel.vue";
  import RandomizationPanel from "./RandomizationPanel.vue";
  import StateTreeViewer from "./StateTreeViewer.vue";
  import { useDevPanels } from "./useDevPanels";

  const panels = useDevPanels();
</script>

<template>
  <UDashboardSidebar
    side="right"
    resizable
    collapsible
    v-model:collapsed="panels.sidebarCollapsed.value"
    :ui="{ body: 'p-0 gap-0' }"
    data-smile="dev-sidebar">
    <DatabaseInfoPanel />
    <RandomizationPanel />
    <StateTreeViewer />
  </UDashboardSidebar>
</template>
