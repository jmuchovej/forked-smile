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
        return "bg-white";
      case "warn":
        return "bg-yellow";
      case "error":
        return "bg-red";
      case "debug":
        return "bg-grey";
      case "success":
        return "bg-green";
      default:
        return "";
    }
  }
</script>
<template>
  <div class="contentpanel" data-smile="log-panel">
    <div class="togglebar">
      <ul>
        <li>
          <USwitch
            v-model="dev.lastViewLimit"
            label="Since last page change"
            size="xs"
            data-smile="last-view-limit" />
        </li>
        <li>
          <UInput
            v-model="dev.searchParams as string"
            placeholder="Search..."
            icon="i-lucide-search"
            size="xs"
            class="search"
            data-smile="search" />
        </li>
        <li>
          <USelect v-model="dev.logFilter" :items="LOG_FILTERS" size="xs" data-smile="log-filter" />
        </li>
        <li>
          <USelect
            v-model="dev.notificationFilter"
            :items="NOTIFICATION_FILTERS"
            size="xs"
            data-smile="notification-filter" />
        </li>
      </ul>
    </div>

    <div class="scrollablelog">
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
  .search {
    max-width: 100px;
  }
  .togglebar {
    min-height: 35px;
    background-color: #eeeeee;
    border-bottom: 0.05em solid #cbcbcb;
    padding-bottom: 3px;
    padding-top: 3px;
    width: 100%;
    text-align: right;
  }
  .togglebar ul {
    list-style-type: none;
    padding: 0px;
    padding-left: 10px;
  }
  .togglebar li {
    display: inline;
    padding: 5px;
    font-size: 0.7em;
  }
  /*
.togglebar select {
}
*/

  .columnheader {
    background: #f4f4f4;
    color: #858484;
    padding: 5px;
    font-size: 0.8em;
    margin-bottom: 10px;
    margin-top: 0px;
  }
  .contentpanel {
    padding-left: 0px;
    margin: 0px;
    margin-right: 0px;
    margin-bottom: 0px;
    height: 100%;
  }
  .scrollablelog {
    height: v-bind(height_pct);
    max-height: 100%;
    width: 100%;
    max-width: 100%;
    margin: 0px;
    margin-top: 0px;
    overflow: hidden;
    overflow-y: scroll;
    display: flex;
    flex-direction: column-reverse;
    box-sizing: border-box;
  }
  .menu-list {
    width: 100%;
    max-width: 100%;
    overflow-wrap: break-word;
    word-wrap: break-word;
    word-break: break-word;
  }
  .menu-list li {
    font-size: 0.7em;
    font-family: monospace;
    padding: 7px;
    padding-right: 0px;
    border-bottom: 1px solid #f2f2f2;
    white-space: pre-wrap;
    word-wrap: break-word;
    word-break: break-word;
    max-width: 100%;
    overflow-wrap: break-word;
  }
  .bg-white {
    background-color: #ffffff;
  }
  .bg-yellow {
    background-color: #e0deaa;
  }
  .bg-red {
    background-color: #e0aaaa;
  }
  .bg-grey {
    background-color: #d0dadd;
    color: #505050;
  }
  .bg-green {
    background-color: rgb(189, 241, 189);
  }
</style>
