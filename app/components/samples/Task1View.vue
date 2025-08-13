<script setup>
  import { ref } from "vue";

  // import and initialize smile API
  const api = useViewAPI();
  const ntrials = ref(1);

  function finish() {
    // do stuff if you want
    api.goNextView();
  }
</script>

<template>
  <div class="space-y-4 select-none" data-smile="task1">
    <h1 class="text-2xl font-semibold">Task 1</h1>

    <div class="mx-auto w-full max-w-xs space-y-4 text-left">
      <UFormField name="ntrials" label="Number of trials" help="How many trials do you want to do?">
        <UInput v-model="ntrials" type="number" min="1" data-smile="ntrials" />
      </UFormField>

      <div class="flex justify-end">
        <UButton
          id="finish"
          icon="i-lucide-arrow-right"
          label="next"
          trailing
          data-smile="next"
          @click="finish()" />
      </div>
    </div>
  </div>
</template>
