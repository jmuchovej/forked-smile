<script setup lang="ts">
  import { ref } from "vue";

  defineProps<{
    /** Any value: objects and arrays expand, everything else prints as text. */
    data: unknown;
  }>();

  const expandedNodes = ref(new Set<string | number>());

  const toggleNode = (path: string | number) => {
    if (expandedNodes.value.has(path)) {
      expandedNodes.value.delete(path);
    } else {
      expandedNodes.value.add(path);
    }
  };

  const formatValue = (value: unknown) => {
    if (value === null) return "null";
    if (value === undefined) return "undefined";
    if (typeof value === "string") return `"${value}"`;
    return String(value);
  };

  const isExpandable = (value: unknown): value is Record<string, unknown> | unknown[] => {
    return value !== null && (typeof value === "object" || Array.isArray(value));
  };

  const isSinglePrimitive = (value: unknown) => {
    return typeof value === "string" || typeof value === "number" || typeof value === "boolean";
  };
</script>

<template>
  <div class="data-path-viewer font-mono text-xs leading-relaxed" data-smile="data-viewer">
    <template v-if="isExpandable(data)">
      <div v-for="(value, key) in data" :key="key" class="my-0.5">
        <template v-if="isSinglePrimitive(value)">
          <div class="node-content py-0.5 select-none">
            <span class="text-info mr-1">{{ key }}:</span>
            <span class="text-warning">{{ formatValue(value) }}</span>
          </div>
        </template>
        <template v-else>
          <div
            class="node-content hover:bg-elevated cursor-pointer py-0.5 select-none"
            @click="toggleNode(key)">
            <span class="text-muted inline-block w-4">{{
              expandedNodes.has(key) ? "▼" : "▶"
            }}</span>
            <span class="text-info mr-1">{{ key }}:</span>
            <span v-if="!expandedNodes.has(key)" class="text-muted italic">
              {{ Array.isArray(value) ? `[${value.length} items]` : "{...}" }}
            </span>
          </div>
          <div v-if="expandedNodes.has(key)" class="border-default border-l border-dotted pl-5">
            <DataPathViewer :data="value" />
          </div>
        </template>
      </div>
    </template>
    <template v-else>
      <span class="text-warning">{{ formatValue(data) }}</span>
    </template>
  </div>
</template>

<style scoped>
  .data-path-viewer {
    font-family: monospace;
    font-size: 0.7rem;
    line-height: 1.4;
  }

  .data-node {
    margin: 2px 0;
  }

  .node-content {
    cursor: pointer;
    padding: 2px 0;
    user-select: none;
  }

  .node-content:hover {
    background-color: #f0f0f0;
  }

  .expand-icon {
    display: inline-block;
    width: 16px;
    color: #666;
  }

  .key {
    color: #0baac3;
    margin-right: 4px;
  }

  .preview {
    color: #666;
    font-style: italic;
  }

  .primitive-value {
    color: #dda814;
  }

  .nested-content {
    padding-left: 20px;
    border-left: 1px dotted #ccc;
  }
</style>
