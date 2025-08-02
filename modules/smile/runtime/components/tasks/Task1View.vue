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

    <div class="formcontent">
      <UFormField name="ntrials" label="Number of trials" help="How many trials do you want to do?">
        <UInput v-model="ntrials" type="number" min="1" data-smile="ntrials" />
      </UFormField>

      <div class="formbutton">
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

<style scoped>
  .formcontent {
    width: 25%;
    margin: auto;
    margin-bottom: 40px;
    padding-bottom: 200px;
    text-align: left;
  }

  .formbutton {
    margin-top: 1px solid #ccc;
    padding-top: 10px;
    text-align: right;
  }
</style>
