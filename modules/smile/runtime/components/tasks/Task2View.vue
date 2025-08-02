<script setup>
  // import and initialize smile API
  const api = useViewAPI();

  const trials = api.steps.append([
    {
      id: "task2_trial_a",
      task: "unusual",
      sentence: "The dog ate the _____.",
      options: ["Meal", "Bone", "Food", "Sun"],
    },
    {
      id: "task2_trial_b",
      task: "unusual",
      sentence: "The cat ate the _____.",
      options: ["Fish", "Words", "Food", "Mouse"],
    },
    {
      id: "task2_trial_c",
      task: "unusual",
      sentence: "The fish ate the _____.",
      options: ["Water", "Food", "Car", "Moon"],
    },
  ]);
  //.shuffle()

  // const index = ref(0)
  // trials = shuffle(trials) // shuffle is not "in place"

  // load up the trials including any randomization based on the random see
  // initialize the state of the component
  // set up the call backs that take you through the task

  function next() {
    if (!api.isLastStep()) {
      api.goNextStep();
    } else {
      api.goNextView();
    }
  }

  function prev() {
    if (api.stepIndex > 0) {
      api.goPrevStep();
    }
  }
  // custom advance to next route when we finish showing all the trials
  // function advance() {
  //   if (index.value >= trials.length - 1) {
  //     goNextView(finalize())
  //   } else {
  //     index.value += 1
  //   }
  // }
</script>

<template>
  <div class="space-y-4 select-none" data-smile="task2">
    <h1 class="text-2xl font-semibold">Task 2</h1>
    <p data-smile="sentence">{{ api.stepData.sentence }}/{{ api.stepIndex }}</p>
    <div class="flex gap-3">
      <UButton
        v-if="api.stepIndex > 0"
        id="finish"
        icon="i-lucide-arrow-left"
        label="prev"
        variant="soft"
        data-smile="prev"
        @click="prev()" />
      <UButton
        id="finish"
        icon="i-lucide-arrow-right"
        label="next"
        trailing
        data-smile="next"
        @click="next()" />
    </div>
  </div>
</template>
