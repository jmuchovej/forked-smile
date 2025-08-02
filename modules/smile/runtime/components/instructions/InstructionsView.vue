<script setup>
  import { computed } from "vue";

  const api = useViewAPI();

  // The condition value is handed to the default slot so a page can vary
  // its text by version; the placeholder below is what shows without one.
  const cond = api.getConditionByName("instructionsVersion");

  // computed property based on condition in data
  const instText = computed(() => {
    // how do you know that instructions will exist because it
    // starts off empty?
    if (cond === "1") {
      return "instructions version 1";
    }
    if (cond === "2") {
      return "instructions version 2";
    }
    if (cond === "3") {
      return "instructions version 3";
    }
    return "no condition set";
  });

  function finish() {
    api.goNextView();
  }
</script>

<template>
  <div class="space-y-4 select-none" data-smile="instructions">
    <h1 class="text-2xl font-semibold">Instructions</h1>
    <slot :version="cond">
      <p class="text-center text-lg" data-smile="instructions-text">{{ instText }}</p>
    </slot>
    <USeparator />
    <UButton
      id="finish"
      icon="i-lucide-arrow-right"
      label="next"
      trailing
      data-smile="next"
      @click="finish()" />
  </div>
</template>
