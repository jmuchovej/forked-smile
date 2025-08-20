<script setup lang="ts">
  import { navigateTo } from "#app";

  const props = defineProps<{
    /** Also return to the landing page after the reset. */
    home?: boolean;
  }>();

  const api = useAPI();

  async function reset() {
    api.resetLocalState();
    if (props.home) await navigateTo("/");
  }
</script>

<template>
  <UTooltip text="Reset entire state">
    <UButton
      icon="i-lucide-trash-2"
      color="neutral"
      variant="ghost"
      size="sm"
      aria-label="Reset entire state"
      data-smile="reset"
      @click="reset()" />
  </UTooltip>
</template>
