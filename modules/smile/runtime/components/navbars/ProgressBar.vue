<script setup>
  import { computed } from "vue";

  const timeline = useTimeline();

  // Position in the timeline, as one-based steps of its length; a route
  // outside the timeline (a framework page) shows no progress.
  const value = computed(() => (timeline.index.value >= 0 ? timeline.index.value + 1 : 0));
</script>

<template>
  <nav class="w-full px-6" data-smile="progress-bar">
    <UProgress :model-value="value" :max="timeline.length" color="success" size="sm" />
  </nav>
</template>
