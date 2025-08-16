<script setup lang="ts">
  import { ref, computed, watch } from "vue";

  import DataPathViewer from "./DataPathViewer.vue";
  import TreeNode from "./TreeNode.vue";

  const api = useViewAPI();

  const stateMachine = computed(() => api.steps?.visualize() ?? null);

  // Add computed property to check if a node is selected
  const isNodeSelected = (nodePath: string) => {
    if (!api.path) return false;
    const currentPathStr = api.pathString;
    return nodePath === currentPathStr;
  };

  // Function to format data for display
  const formatData = (data: unknown) => {
    if (data === null || data === undefined) return "";

    try {
      if (Array.isArray(data)) {
        return `[${data.length > 0 ? "..." + data.length + " items..." : ""}]`;
      } else if (typeof data === "object" && data !== null) {
        const record = data as Record<string, unknown>;
        const keys = Object.keys(record);
        if (keys.length > 0) {
          // Show up to 3 key-value pairs
          const previewKeys = keys.slice(0, 3);
          const preview = previewKeys
            .map((k) => {
              const val = record[k];
              const valStr =
                typeof val === "object"
                  ? "{...}"
                  : typeof val === "string"
                    ? `"${val.substring(0, 15)}${val.length > 15 ? "..." : ""}"`
                    : String(val);
              return `${k}: ${valStr}`;
            })
            .join(", ");
          return `{${preview}${keys.length > 3 ? ", ..." : ""}}`;
        }
        return "{}";
      } else {
        return `(${String(data)})`;
      }
    } catch {
      return "(data)";
    }
  };

  const handleNodeClick = (path: string) => {
    if (api.steps) {
      api.goToStep(path);
      // Scroll will happen via the watcher
    } else {
      api.log.warn("Stepper not available for path reset");
    }
  };

  // Add refs for container and selected node tracking
  const treeContainer = ref<HTMLElement | null>(null);

  const scrollToSelectedNode = () => {
    if (!api.path) return;

    setTimeout(() => {
      // Use the component's scope to find the selected node
      if (!treeContainer.value) return;

      const selectedNode = treeContainer.value.querySelector(".node-selected");
      if (!selectedNode) return;

      try {
        // Get the container's scroll position and dimensions
        const container = treeContainer.value;
        const containerRect = container.getBoundingClientRect();
        const nodeRect = selectedNode.getBoundingClientRect();

        // Calculate the relative position of the node within the container
        const relativeTop = nodeRect.top - containerRect.top;

        // Calculate the center position we want
        const targetPosition = relativeTop - containerRect.height / 2 + nodeRect.height / 2;

        // Smoothly scroll to the target position
        container.scrollTop += targetPosition;
      } catch (e) {
        api.log.error("Error scrolling to selected node:", e);
      }
    }, 100);
  };

  // Add watcher for path changes to trigger scroll
  watch(
    () => api.path,
    (newPath) => {
      if (newPath) {
        scrollToSelectedNode();
      }
    },
  );
</script>

<template>
  <div
    class="bg-elevated border-default flex h-full min-h-0 flex-col overflow-hidden border-t"
    v-if="api.steps"
    data-smile="stepper-panel">
    <div class="flex h-8 shrink-0 items-center justify-between px-1">
      <div
        class="text-primary ml-1 truncate font-mono text-xs leading-none font-extrabold"
        data-smile="path">
        {{ api.pathString }}
      </div>

      <UButtonGroup size="xs">
        <UButton
          icon="i-lucide-chevron-left"
          color="neutral"
          variant="outline"
          :disabled="!api.hasSteps()"
          data-smile="prev-step"
          @click="api.goPrevStep()" />
        <UButton
          icon="i-lucide-chevron-right"
          color="neutral"
          variant="outline"
          :disabled="!api.hasSteps()"
          data-smile="next-step"
          @click="api.goNextStep()" />
        <UButton
          icon="i-lucide-flag"
          color="neutral"
          variant="outline"
          :disabled="!api.hasSteps()"
          data-smile="first-step"
          @click="api.goFirstStep()" />
        <UButton
          icon="i-lucide-trash-2"
          color="neutral"
          variant="outline"
          :disabled="!api.hasSteps()"
          data-smile="clear-steps"
          @click="api.clear()" />
      </UButtonGroup>
    </div>

    <div
      class="tree-container bg-default border-default shrink border-t font-mono"
      ref="treeContainer">
      <div v-if="api.nSteps > 0">
        <UBadge
          color="warning"
          variant="subtle"
          size="sm"
          class="absolute top-1 right-1 font-mono"
          data-smile="step-index">
          {{ api.stepIndex }}/{{ api.nSteps }} ({{ api.blockIndex }}/{{ api.blockLength }})
        </UBadge>

        <ul class="m-0 list-none p-0">
          <li v-if="stateMachine" class="relative my-1 text-xs">
            <ul v-if="stateMachine.rows && stateMachine.rows.length > 0" class="m-0 list-none p-0">
              <TreeNode
                v-for="(state, index) in stateMachine.rows"
                :key="index"
                :state="state"
                :index="index"
                :total="stateMachine.rows.length"
                :is-node-selected="isNodeSelected"
                :format-data="formatData"
                :depth="1"
                :max-depth="5"
                :vertical-lines="[]"
                @node-click="handleNodeClick" />
            </ul>
          </li>
        </ul>
      </div>
      <div
        class="text-muted h-full flex-1 px-2.5 pt-1 text-left font-mono text-xs font-extrabold"
        v-else>
        No steps defined
      </div>
    </div>
    <div class="border-default flex max-h-30 shrink-0 flex-col overflow-visible border-t text-left">
      <div class="max-h-30 min-h-30 flex-1 overflow-auto p-2.5 font-mono text-sm font-extrabold">
        Persisted Vars
        <span class="text-info pr-1.5 font-mono text-xs font-extrabold">(.persist)</span>

        <UTooltip text="Delete Global Variables">
          <UButton
            icon="i-lucide-trash-2"
            color="neutral"
            variant="ghost"
            size="xs"
            data-smile="clear-persist"
            @click="api.clearPersist()" />
        </UTooltip>
        <DataPathViewer :data="api.persist" />
      </div>
    </div>
    <div class="border-default flex shrink-0 flex-col overflow-visible border-t text-left">
      <div class="min-h-45 flex-1 overflow-auto p-2.5 font-mono text-sm font-extrabold">
        Step Data
        <span class="text-info pr-1.5 font-mono text-xs font-extrabold">(.stepData)</span>
        <DataPathViewer :data="api.stepData" />
      </div>
    </div>
  </div>
</template>

<style scoped>
  /* The tree scrolls inside a bounded strip so the data viewers stay in view. */
  .tree-container {
    overflow: auto;
    position: relative;
    scroll-behavior: smooth;
    max-height: 300px;
    min-height: 50px;
  }
</style>
