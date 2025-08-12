<script setup lang="ts">
  // The box size the shell also uses when re-triggering the sizer.
  const config = useSmileConfig();
  const sizer = config.extra<{ width?: number; height?: number }>("windowSizer") ?? {};
</script>

<template>
  <SmileWindowSizerView
    :width="sizer.width ?? 800"
    :height="sizer.height ?? 600"
    data-smile="page-window-sizer" />
</template>
