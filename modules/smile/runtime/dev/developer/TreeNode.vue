<script setup lang="ts">
  import type { VisualizedStep } from "../../stepper/Stepper";

  const props = withDefaults(
    defineProps<{
      /** One node of the stepper's visualised tree. */
      state: VisualizedStep;
      index: number;
      total: number;
      isNodeSelected: (path: string) => boolean;
      /** Passed through to children; the tree panel formats step data with it. */
      formatData?: (value: unknown) => string;
      depth?: number;
      maxDepth?: number;
      verticalLines?: boolean[];
    }>(),
    { depth: 1, maxDepth: 5, verticalLines: () => [] },
  );

  const emit = defineEmits<{ "node-click": [path: string] }>();

  const handleClick = () => {
    emit("node-click", props.state.path);
  };

  const getBranchType = (index: number, total: number, depth: number) => {
    // Only show ┌── for the first item at depth 1
    if (index === 0 && depth === 1) {
      return "┌─ ";
    } else if (index === total - 1) {
      return "└─ ";
    } else {
      return "├─ ";
    }
  };

  // Create the vertical lines prefix
  const getVerticalPrefix = (verticalLines: boolean[]) => {
    if (!verticalLines || !verticalLines.length) return "";

    return verticalLines.map((hasLine) => (hasLine ? "│ " : "  ")).join("");
  };

  // Create new vertical lines for children based on current node
  const getChildVerticalLines = (verticalLines: boolean[], index: number, total: number) => {
    const newLines = [...verticalLines];

    // Add a line if this is not the last item
    newLines.push(index < total - 1);

    return newLines;
  };
</script>

<template>
  <li class="tree-node">
    <div
      class="tree-line hover:bg-elevated/50 mx-2 flex cursor-pointer items-center rounded-lg py-0.5 whitespace-pre"
      :class="{
        'node-selected bg-success/30 text-default': isNodeSelected(state.path),
      }"
      data-smile="tree-node"
      @click="handleClick">
      <span class="vertical-lines">{{ getVerticalPrefix(verticalLines) }}</span>
      <span class="tree-branch">{{ getBranchType(index, total, depth) }}</span>
      <span class="ml-1 font-semibold" :class="{ 'opacity-50': !state.isLeaf }"
        >{{ state.path }}
        <UIcon
          v-if="state.isFirstLeaf"
          name="i-lucide-flag"
          class="text-info align-text-bottom opacity-65"
          data-smile="first-leaf" />
        <UIcon
          v-else-if="state.isLeaf"
          name="i-lucide-leaf"
          class="text-success align-text-bottom opacity-35"
          data-smile="leaf" />
      </span>
    </div>

    <!-- Recursive tree nodes, but limit depth -->
    <ul v-if="state.rows && state.rows.length > 0 && depth < maxDepth" class="children">
      <TreeNode
        v-for="(childState, childIndex) in state.rows"
        :key="childIndex"
        :state="childState"
        :index="childIndex"
        :total="state.rows.length"
        :is-node-selected="isNodeSelected"
        :format-data="formatData"
        :depth="depth + 1"
        :max-depth="maxDepth"
        :vertical-lines="getChildVerticalLines(verticalLines, index, total)"
        @node-click="$emit('node-click', $event)" />
    </ul>
  </li>
</template>

<style scoped>
  .tree-node {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .tree-line {
    display: flex;
    align-items: center;
    padding: 2px 0;
    white-space: pre;
    cursor: pointer;
    margin-right: 10px;
    margin-left: 10px;
  }

  .tree-line:hover {
    background-color: rgba(0, 0, 0, 0.03);
    border-radius: 10px;
  }

  .node-selected {
    background-color: rgb(146, 249, 224);
    color: black;
    border-radius: 10px;
    margin-right: 70px;
  }

  .vertical-lines {
    font-family: monospace;
  }

  .tree-branch {
    font-family: monospace;
  }

  .node-path {
    margin-left: 4px;
    font-weight: 600;
  }

  .node-data {
    margin-left: 8px;
    color: #666;
    font-family: monospace;
  }

  .children {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .end-state {
    opacity: 0.4;
    color: #f10e0e;
  }

  .leaf-state {
    opacity: 0.5;
  }

  .leaf-icon {
    color: #04a004;
    opacity: 0.35;
  }

  .home-icon {
    color: #0eb6e0;
    opacity: 0.65;
  }
</style>
