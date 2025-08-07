<script setup>
  import { computed, ref } from "vue";

  const smilestore = useSmileStore(); // get the global store
  const api = useAPI(); // get the api
  const config = useSmileConfig(); // the active experiment
  const email = ref("");

  // What the bar shows about the study: the experiment's name and version,
  // the lab link and logo from the experiment's extra metadata, and whether
  // the deployment hides participant identity.
  const studyName = computed(() => config.experiment?.name ?? config.activeExperiment ?? "");
  const studyVersion = computed(() => config.experiment?.version ?? "");
  const modeSuffix = api.config.mode === "production" ? "" : `-${api.config.mode}`;
  const labURL = config.extra("labURL");
  const brandLogo = config.extra("brandLogo");
  const anonymousMode = api.config.project.anonymousMode;

  // IF OTHER SERVICES PROVIDE EASY EMAIL ADDRESSES, ADD THEM HERE
  function prefill_email() {
    let emailval = "";
    if (smilestore.data.recruitmentService === "prolific") {
      emailval = `${smilestore.private.recruitmentInfo.prolific_id}@email.prolific.co`;
    }
    return emailval;
  }
  email.value = prefill_email();

  /* these just toggle interface elements so are state local to the component */
  const showconsentmodal = ref(false); // reactive
  const showwithdrawmodal = ref(false); // reactive
  const showreportissuemodal = ref(false); // reactive

  function openWithdraw() {
    email.value = prefill_email(); // update the value
    showwithdrawmodal.value = true;
  }

  function submitWithdraw() {
    // submit the withdraw form and jump to the withdraw page
    showwithdrawmodal.value = false;
    navigateTo(`/experiment/${studyName.value}/withdraw`);
  }
</script>

<template>
  <div
    class="flex items-stretch gap-4"
    role="navigation"
    aria-label="main navigation"
    data-smile="status-bar">
    <div class="flex shrink-0 items-stretch">
      <NuxtLink
        class="flex items-center pt-1"
        :to="labURL"
        target="_blank"
        external
        v-if="!anonymousMode && labURL"
        data-smile="lab-link">
        <img v-if="brandLogo" :src="brandLogo" width="90" />
      </NuxtLink>
      <div class="flex items-center">
        <p class="hidden pl-2 text-left text-xs sm:block" data-smile="study-info">
          Study: <span data-smile="study-name">{{ studyName }}</span
          ><br />Version: <span data-smile="study-version">{{ studyVersion }}{{ modeSuffix }}</span
          ><br />
          <template v-if="smilestore.getShortId != 'N/A'">
            User ID: <span data-smile="participant-id">{{ smilestore.getShortId }}</span>
          </template>
        </p>
      </div>
    </div>
    <div class="flex grow items-stretch">
      <div class="ms-auto flex items-stretch justify-end">
        <div class="flex items-center" v-if="!anonymousMode">
          <div class="flex items-center gap-2">
            <UButton
              v-if="api.store.browserPersisted.consented"
              size="xs"
              color="info"
              variant="soft"
              icon="i-lucide-search"
              label="View consent"
              data-smile="view-consent"
              @click="showconsentmodal = true" />
            <UButton
              v-if="api.store.browserPersisted.consented && !api.store.browserPersisted.withdrawn"
              size="xs"
              color="error"
              variant="soft"
              icon="i-lucide-circle-x"
              label="Withdraw"
              data-smile="withdraw"
              @click="openWithdraw()" />
            <UButton
              v-if="false"
              size="xs"
              color="warning"
              variant="soft"
              icon="i-lucide-hand"
              label="Report issue"
              data-smile="report-issue"
              @click="showreportissuemodal = true" />
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- modal for viewing consent form -->
  <SmileInformedConsentModal v-model:open="showconsentmodal" />

  <!-- modal for withdrawing from study -->
  <SmileWithdrawFormModal
    v-model:open="showwithdrawmodal"
    :prefill-email="email"
    @submit-withdraw="submitWithdraw()" />

  <!-- modal for reporting issues -->
  <SmileReportIssueModal v-model:open="showreportissuemodal" />
</template>
