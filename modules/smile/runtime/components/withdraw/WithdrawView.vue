<script setup>
  import { computed } from "vue";

  // import and initialize smile API
  const api = useAPI();

  api.saveData(true); // force a data save

  // How the notice names the study for each recruitment service.
  const STUDY_LABELS = {
    mturk: "Amazon Mechanical Turk study",
    citizensci: "study",
    web: "web study",
  };
  const studyLabel = computed(() => STUDY_LABELS[api.getRecruitmentService()]);
</script>

<template>
  <div class="page prevent-select">
    <div class="withdraw" v-if="api.getRecruitmentService() == 'prolific'">
      <h1 class="text-error text-2xl font-semibold">
        You have successfully withdrawn from the study.
      </h1>
      <UAlert
        v-if="api.store.browserPersisted.withdrawn"
        color="error"
        variant="subtle"
        title="Notice about withdraw from our Prolific study"
        description="You have indicated that you withdrew from the study. Please return the task and we will contact you for partial payment if you are eligible."
        class="text-left" />
    </div>

    <div class="withdraw" v-if="api.getRecruitmentService() == 'cloudresearch'">
      <h1 class="text-error text-2xl font-semibold">
        You have successfully withdrawn from the study.
      </h1>
      <UAlert
        v-if="api.store.browserPersisted.withdrawn"
        color="error"
        variant="subtle"
        title="Notice about withdraw from our CloudResearch study"
        description="You have indicated that you withdrew from the study. Please return the task and we will contact you for partial payment if you are eligible."
        class="text-left" />
    </div>

    <div class="withdraw" v-if="studyLabel">
      <h1 class="text-error text-2xl font-semibold">
        You have successfully withdrawn from the study.
      </h1>
      <UAlert
        v-if="api.store.browserPersisted.withdrawn"
        color="error"
        variant="subtle"
        :title="`Notice about withdraw from our ${studyLabel}`"
        description="You have indicated that you withdrew from the study. Please return the task and we will contact you for partial payment if you are eligible."
        class="text-left" />
    </div>
  </div>
</template>

<style scoped>
  .withdraw {
    width: 60%;
    margin: auto;
  }
</style>
