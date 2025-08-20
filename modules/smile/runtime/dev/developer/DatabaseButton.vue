<script setup lang="ts">
  import { computed } from "vue";

  const api = useAPI();

  const connected = computed(() => api.store.browserEphemeral.dbConnected);
  const unsynced = computed(() => api.store.browserEphemeral.dbChanges);

  const DATA_SIZE_LIMIT = 1_048_576;
  const dataSizePercent = computed(
    () => Math.round((api.store.browserPersisted.approxDataSize / DATA_SIZE_LIMIT) * 1000) / 1000,
  );

  const database_tooltip = computed(() => {
    let msg = connected.value ? "Database connected | " : "Database not connected | ";
    msg += unsynced.value ? "Unsynced data " : "Data in sync ";
    if (connected.value) {
      msg += `| ${dataSizePercent.value}% data used`;
    }
    return msg;
  });
</script>

<template>
  <UTooltip :text="database_tooltip">
    <UButton color="neutral" variant="ghost" size="sm" data-smile="database">
      <UIcon
        name="i-lucide-database"
        :class="connected ? 'text-success' : 'text-error'"
        data-smile="connection" />
      <USeparator orientation="vertical" class="h-4" />
      <UIcon
        name="i-lucide-refresh-cw"
        :class="{
          'text-muted': !connected,
          'text-warning': connected && unsynced,
          'text-success': connected && !unsynced,
        }"
        data-smile="sync" />
      <USeparator orientation="vertical" class="h-4" />
      <span class="font-mono text-xs" :class="connected ? 'text-success' : 'text-muted'">
        {{ dataSizePercent }}%
      </span>
    </UButton>
  </UTooltip>
</template>

<style scoped>
  .disconnected {
    color: var(--status-red);
  }
  .connected {
    color: var(--status-green);
  }
  .outofsync {
    color: var(--status-yellow);
  }
  .insync {
    color: var(--status-green);
  }
  .notconnected {
    color: var(--darker-grey);
  }
</style>
