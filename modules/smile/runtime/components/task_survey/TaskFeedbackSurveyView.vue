<script setup>
  import { reactive, computed } from "vue";

  // import and initialize smile API
  const api = useViewAPI();

  // const pages = api.spec().append([{ id: 'feedback_page1' }])
  // api.addSpec(pages)

  if (!api.persist.isDefined("forminfo")) {
    api.persist.forminfo = reactive({
      difficulty_rating: "", // how difficulty
      enjoyment_rating: "", // how enjoyable
      feedback: "", // general feedback
      issues: "", // any issues
    });
  }

  const complete = computed(
    () =>
      api.persist.forminfo.difficulty_rating !== "" &&
      api.persist.forminfo.enjoyment_rating !== "" &&
      api.persist.forminfo.feedback !== "" &&
      api.persist.forminfo.issues !== "",
  );

  function autofill() {
    api.persist.forminfo.difficulty_rating = "0 - Very Easy";
    api.persist.forminfo.enjoyment_rating = "6 - Very Fun";
    api.persist.forminfo.feedback = "It was good.";
    api.persist.forminfo.issues = "Too fun?";
  }

  api.setAutofill(autofill);

  function finish() {
    api.recordForm("feedbackForm", api.persist.forminfo);
    api.saveData(true); // force a data save
    api.goNextView();
  }
</script>

<template>
  <div class="select-none" data-smile="feedback-survey">
    <div class="mx-auto w-4/5 pb-10 text-left">
      <h3 class="text-2xl font-bold">
        <UIcon name="i-lucide-pencil" class="align-text-bottom" /> Give us feedback
      </h3>
      <p class="text-base">
        Please give us feedback about your experience with the study. Your feedback will help us
        improve our study and we appreciate your effort and thoughts.
      </p>

      <div class="mt-10">
        <div class="grid grid-cols-[1fr_2fr] gap-6">
          <div>
            <div class="text-muted text-left">
              <h3 class="text-base font-bold">Important Note</h3>
              <p class="text-base">
                If this is a paid study your answers to these questions will have
                <b>no effect on your final payment</b>. We are just interested in your honest
                answers.
              </p>
            </div>
          </div>
          <div>
            <UCard class="space-y-4 text-left">
              <UFormField
                label="How difficult was the task over all?"
                name="difficulty"
                help="Select your rating">
                <USelect
                  v-model="api.persist.forminfo.difficulty_rating"
                  placeholder="Select an option"
                  :items="[
                    '0 - Very Easy',
                    '1 - Easy',
                    '2 - Somewhat Easy',
                    '3 - Neutral',
                    '4 - Somewhat Difficult',
                    '5 - Difficult',
                    '6 - Very Difficult',
                    'I\'d rather not say',
                  ]"
                  class="w-full"
                  data-smile="difficulty" />
              </UFormField>

              <UFormField
                label="How enjoyable/fun was the task over all?"
                name="enjoyment"
                help="Select your rating">
                <USelect
                  v-model="api.persist.forminfo.enjoyment_rating"
                  placeholder="Select an option"
                  :items="[
                    '0 - Very Boring',
                    '1 - Boring',
                    '2 - Somewhat Boring',
                    '3 - Neutral',
                    '4 - Somewhat Fun',
                    '5 - Fun',
                    '6 - Very Fun',
                    'I\'d rather not say',
                  ]"
                  class="w-full"
                  data-smile="enjoyment" />
              </UFormField>

              <UFormField label="Any general feedback for the study team?" name="feedback">
                <UTextarea
                  v-model="api.persist.forminfo.feedback"
                  placeholder="Please provide general thoughts, reactions, or ideas here."
                  class="w-full"
                  data-smile="feedback" />
              </UFormField>
              <UFormField
                label="Any specific issues to report that might improve the study?"
                name="issues">
                <UTextarea
                  v-model="api.persist.forminfo.issues"
                  placeholder="Please report any specific issues you had, if any"
                  class="w-full"
                  data-smile="issues" />
              </UFormField>
              <USeparator />
              <div class="flex justify-end">
                <UButton
                  v-if="complete"
                  id="finish"
                  color="success"
                  label="I'm finished"
                  data-smile="finish"
                  @click="finish()" />
              </div>
            </UCard>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
