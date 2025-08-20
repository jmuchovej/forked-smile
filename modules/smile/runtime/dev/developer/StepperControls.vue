<script setup lang="ts">
  import { computed } from "vue";

  const api = useViewAPI();

  /** Whether the current view registered a stepper the bar can drive. */
  const hasStepper = computed(() => api.store.dev.viewProvidesStepper);
</script>

<template>
  <UButtonGroup size="xs" data-smile="stepper-controls">
    <UTooltip text="Step trial back">
      <UButton
        icon="i-lucide-chevron-left"
        color="neutral"
        variant="outline"
        :disabled="!hasStepper || !api.hasPrevStep()"
        aria-label="Step trial back"
        data-smile="prev-step"
        @click="api.goPrevStep()" />
    </UTooltip>

    <UTooltip text="Current stepper path">
      <UBadge
        color="neutral"
        variant="outline"
        class="h-full rounded-none font-mono"
        :class="{ 'opacity-50': !hasStepper || !api.hasSteps() }"
        data-smile="step-path">
        <template v-if="hasStepper">{{ api.pathString }}</template>
        <UIcon v-else name="i-lucide-circle-minus" />
      </UBadge>
    </UTooltip>

    <UTooltip text="Step trial forward">
      <UButton
        icon="i-lucide-chevron-right"
        color="neutral"
        variant="outline"
        :disabled="!hasStepper || !api.hasNextStep()"
        aria-label="Step trial forward"
        data-smile="next-step"
        @click="api.goNextStep()" />
    </UTooltip>
  </UButtonGroup>
</template>
