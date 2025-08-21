<script setup lang="ts">
  const api = useViewAPI();
  const timeline = useTimeline();
</script>

<template>
  <UButtonGroup size="xs" data-smile="view-nav">
    <UTooltip :text="api.hasAutofill() ? 'Autofill form' : 'No form to autofill'">
      <UButton
        icon="i-lucide-pen-line"
        color="neutral"
        variant="outline"
        :disabled="!api.hasAutofill()"
        aria-label="Autofill form"
        data-smile="autofill"
        @click="api.autofill()" />
    </UTooltip>

    <UTooltip text="Previous page">
      <UButton
        icon="i-lucide-chevrons-left"
        color="neutral"
        variant="outline"
        :disabled="!timeline.hasPrev.value"
        aria-label="Previous page"
        data-smile="prev-view"
        @click="timeline.goPrev()" />
    </UTooltip>

    <UTooltip text="Next page">
      <UButton
        icon="i-lucide-chevrons-right"
        color="neutral"
        variant="outline"
        :disabled="!timeline.hasNext.value"
        aria-label="Next page"
        data-smile="next-view"
        @click="timeline.goNext()" />
    </UTooltip>
  </UButtonGroup>
</template>
