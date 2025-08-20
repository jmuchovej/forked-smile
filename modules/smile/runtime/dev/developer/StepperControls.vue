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

    <p class="control">
      <button
        class="button is-small devbar-button has-tooltip-arrow has-tooltip-bottom"
        v-on:click="api.goNextStep()"
        data-tooltip="Step trial forward"
        :disabled="!api.store.dev.viewProvidesStepper || !api.hasNextStep()">
        <span>
          <FAIcon icon="fa-solid fa-angle-right" />
        </span>
      </button>
    </p>
  </UButtonGroup>
</template>

<style scoped>
  .is-jump-bar {
    font-size: 0.65rem;
    height: 2em;
    margin: 0px;
  }
  .counter {
    font-size: 0.95em;
    padding-top: 2px;
    font-family: monospace;
    font-weight: 500;
  }
</style>
