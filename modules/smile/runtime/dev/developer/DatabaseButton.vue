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
  <button
    class="button devbar-button has-tooltip-arrow has-tooltip-bottom"
    :data-tooltip="database_tooltip">
    <FAIcon
      icon="fa-solid fa-database"
      class="disconnected"
      :class="{ connected: api.store.browserEphemeral.dbConnected == true }" />
    &nbsp;&nbsp;|&nbsp;&nbsp;
    <template v-if="!api.store.browserEphemeral.dbConnected">
      <FAIcon icon="fa-solid fa-rotate" class="has-text-grey" />
    </template>
    <template
      v-else-if="api.store.browserEphemeral.dbChanges && api.store.browserEphemeral.dbConnected">
      <FAIcon icon="fa-solid fa-rotate" class="outofsync" />
    </template>
    <template v-else>
      <FAIcon icon="fa-solid fa-rotate" class="insync" />
    </template>
    <template v-if="!api.store.browserEphemeral.dbConnected">
      &nbsp;&nbsp;|&nbsp;&nbsp;
      <div class="mt-1">
        <CircleProgress
          :percentage="Math.round(api.store.browserPersisted.approxDataSize / 1048576) * 100"
          :size="12"
          :strokeWidth="40"
          slicecolor="#aaa"
          basecolor="#aaa" />
      </div>
    </template>
    <template v-else>
      &nbsp;&nbsp;|&nbsp;&nbsp;
      <div class="mt-1">
        <CircleProgress
          :percentage="Math.round(api.store.browserPersisted.approxDataSize / 1048576) * 100"
          :size="12"
          :strokeWidth="40"
          slicecolor="hsl(var(--bulma-button-h), var(--bulma-button-s), calc(var(--bulma-button-background-l) + var(--bulma-button-background-l-delta)))"
          basecolor="var(--status-green)" />
      </div>
    </template>
  </button>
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
