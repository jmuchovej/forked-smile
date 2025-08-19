<script setup lang="ts">
  import { computed } from "vue";

  import type { LogEntry } from "../../stores/log";

  const log = useLog();
  const smilestore = useSmileStore();
  const dev = smilestore.dev;

  const height_pct = computed(() => `${dev.consoleBarHeight - 67}px`);

  /** The entries the panel shows: the whole session, or those since the last page change. */
  const entries = computed<LogEntry[]>(() =>
    (dev.lastViewLimit ? log.page_history : log.history).filter(filter_log),
  );

  function filter_log(msg: LogEntry) {
    const search = typeof dev.searchParams === "string" ? dev.searchParams : "";
    const search_match = msg.message.toLowerCase().includes(search.toLowerCase());
    let type_match = true;
    switch (dev.logFilter) {
      case "All":
        break;
      case "Debug only":
        type_match = msg.type === "debug";
        break;
      case "Warnings and Errors only":
        type_match = msg.type === "warn" || msg.type === "error";
        break;
      case "Warnings only":
        type_match = msg.type === "warn";
        break;
      case "Errors only":
        type_match = msg.type === "error";
        break;
    }
    return search_match && type_match;
  }

  const LOG_FILTERS = [
    "All",
    "Current page only",
    "Debug only",
    "Warnings and Errors only",
    "Warnings only",
    "Errors only",
  ];
  const NOTIFICATION_FILTERS = [
    "All",
    "None",
    "Warnings and Errors",
    "Warnings only",
    "Errors only",
    "Success only",
  ];

  /** Icon for the subsystem a message's prefix names. */
  const CATEGORY_ICONS: [string, string][] = [
    ["ROUTER GUARD", "i-lucide-git-branch"],
    ["SMILESTORE", "i-lucide-database"],
    ["DEV MODE", "i-lucide-settings"],
    ["TIMELINE STEPPER", "i-lucide-clock"],
    ["TRIAL STEPPER", "i-lucide-timer"],
    ["FIRESTORE", "i-simple-icons-firebase"],
  ];

  function categoryIcon(msg: LogEntry) {
    const match = CATEGORY_ICONS.find(([prefix]) => msg.message.includes(prefix));
    return match ? match[1] : "i-lucide-chevron-right";
  }

  function getBgClass(msg: LogEntry) {
    switch (msg.type) {
      case "log":
        return "bg-default";
      case "warn":
        return "bg-warning/20";
      case "error":
        return "bg-error/20";
      case "debug":
        return "bg-elevated text-muted";
      case "success":
        return "bg-success/20";
      default:
        return "";
    }
  }
</script>
<template>
  <div class="h-full" data-smile="log-panel">
    <div
      class="bg-elevated border-default flex min-h-9 flex-wrap items-center justify-end gap-2 border-b px-2.5 py-1 text-xs">
      <USwitch
        v-model="dev.lastViewLimit"
        label="Since last page change"
        size="xs"
        data-smile="last-view-limit" />
      <UInput
        v-model="dev.searchParams as string"
        placeholder="Search..."
        icon="i-lucide-search"
        size="xs"
        class="max-w-40"
        data-smile="search" />
      <USelect v-model="dev.logFilter" :items="LOG_FILTERS" size="xs" data-smile="log-filter" />
      <USelect
        v-model="dev.notificationFilter"
        :items="NOTIFICATION_FILTERS"
        size="xs"
        data-smile="notification-filter" />
    </div>

    <div class="scrollablelog w-full">
      <ul class="menu-list">
        <li
          v-for="(msg, index) in entries"
          :key="index"
          :class="getBgClass(msg)"
          data-smile="entry">
          <UIcon :name="categoryIcon(msg)" class="align-text-bottom" />
          {{ msg.time }} <b>{{ msg.message }}</b> <br />&nbsp;&nbsp;{{ msg.trace }}
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
  /* Newest entries sit at the bottom and the list starts scrolled to them. */
  .scrollablelog {
    height: v-bind(height_pct);
    display: flex;
    flex-direction: column-reverse;
    overflow-y: scroll;
  }
  .menu-list {
    width: 100%;
    max-width: 100%;
    overflow-wrap: break-word;
    word-break: break-word;
  }
  .menu-list li {
    font-size: 0.7rem;
    font-family: monospace;
    padding: 7px 0 7px 7px;
    border-bottom: 1px solid var(--ui-border);
    white-space: pre-wrap;
    overflow-wrap: break-word;
    word-break: break-word;
  }
</style>
