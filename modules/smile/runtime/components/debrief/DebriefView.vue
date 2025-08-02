<script setup>
  // import and initialize smile API
  const api = useViewAPI();

  function finish() {
    // do stuff if you want
    api.goNextView();
  }
</script>

<template>
  <div class="space-y-4 select-none" data-smile="debrief">
    <slot />
    <UButton
      id="finish"
      icon="i-lucide-arrow-right"
      label="next"
      trailing
      data-smile="next"
      @click="finish()" />
  </div>
</template>
