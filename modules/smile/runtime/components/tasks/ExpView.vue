<script setup>
  const api = useViewAPI();

  function finish() {
    // smilestore.saveData()
    api.goNextView();
  }
</script>

<template>
  <div class="space-y-4 select-none" data-smile="experiment">
    <h1 class="text-2xl font-semibold">Experiment</h1>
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
