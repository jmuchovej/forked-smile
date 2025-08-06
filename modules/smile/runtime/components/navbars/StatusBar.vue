<script setup>
  import { computed, ref } from "vue";

  const smilestore = useSmileStore(); // get the global store
  const api = useAPI(); // get the api
  const config = useSmileConfig(); // the active experiment
  const withdrawform = ref(null); // this uses the ref="withdrawform" in the template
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
  function toggleConsent() {
    showconsentmodal.value = !showconsentmodal.value; // have to use .value in <script> when using ref()
  }

  const showwithdrawmodal = ref(false); // reactive
  function toggleWithdraw() {
    showwithdrawmodal.value = !showwithdrawmodal.value; // have to use .value in <script> when using ref()
    email.value = prefill_email(); // update the value
  }

  const showreportissuemodal = ref(false); // reactive
  function toggleReport() {
    showreportissuemodal.value = !showreportissuemodal.value; // have to use .value in <script> when using ref()
  }

  function submitWithdraw() {
    // submit the withdraw form and jump to the withdraw page
    toggleWithdraw();
    navigateTo(`/experiment/${studyName.value}/withdraw`);
  }
</script>

<template>
  <div class="infobar" role="navigation" aria-label="main navigation" data-smile="status-bar">
    <div class="infobar-brand">
      <NuxtLink
        class="infobar-logo"
        :to="labURL"
        target="_blank"
        external
        v-if="!anonymousMode && labURL"
        data-smile="lab-link">
        <img v-if="brandLogo" :src="brandLogo" width="90" />
      </NuxtLink>
      <div class="infobar-item">
        <p class="studyinfo pt-2 text-left text-xs" data-smile="study-info">
          Study: <span data-smile="study-name">{{ studyName }}</span
          ><br />Version: <span data-smile="study-version">{{ studyVersion }}{{ modeSuffix }}</span
          ><br />
          <template v-if="smilestore.getShortId != 'N/A'">
            User ID: <span data-smile="participant-id">{{ smilestore.getShortId }}</span>
          </template>
        </p>
      </div>
    </div>
    <div id="infobar" class="infobar-menu is-active">
      <div class="infobar-end">
        <div class="infobar-item" v-if="!anonymousMode">
          <div class="flex items-center gap-2">
            <UButton
              v-if="api.store.browserPersisted.consented"
              size="xs"
              color="info"
              variant="soft"
              icon="i-lucide-search"
              label="View consent"
              data-smile="view-consent"
              @click="toggleConsent()" />
            <UButton
              v-if="api.store.browserPersisted.consented && !api.store.browserPersisted.withdrawn"
              size="xs"
              color="error"
              variant="soft"
              icon="i-lucide-circle-x"
              label="Withdraw"
              data-smile="withdraw"
              @click="toggleWithdraw()" />
            <UButton
              v-if="false"
              size="xs"
              color="warning"
              variant="soft"
              icon="i-lucide-hand"
              label="Report issue"
              data-smile="report-issue"
              @click="toggleReport()" />
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- modal for viewing consent form -->
  <div class="modal" :class="{ 'is-active': showconsentmodal }">
    <div class="modal-background" @click="toggleConsent()"></div>
    <div class="modal-content">
      <div class="modaltext">
        <InformedConsentModal @toggle-consent="toggleConsent()" />
      </div>
    </div>
    <button class="modal-close is-large" aria-label="close" @click="toggleConsent()"></button>
  </div>

  <!-- modal for withdrawing from study -->
  <div class="modal" :class="{ 'is-active': showwithdrawmodal }">
    <div class="modal-background" @click="toggleWithdraw()"></div>
    <div class="modal-content">
      <div class="modaltext">
        <WithdrawFormModal
          :prefill-email="email"
          ref="withdrawform"
          @toggle-withdraw="toggleWithdraw()"
          @submit-withdraw="submitWithdraw()" />
      </div>
    </div>
    <button class="modal-close is-large" aria-label="close" @click="toggleWithdraw()"></button>
  </div>

  <!-- modal for reporting issues -->
  <div class="modal" :class="{ 'is-active': showreportissuemodal }">
    <div class="modal-background" @click="toggleReport()"></div>
    <div class="modal-content">
      <div class="modaltext">
        <ReportIssueModal @toggle-report="toggleReport()" />
      </div>
    </div>
    <button class="modal-close is-large" aria-label="close" @click="toggleReport()"></button>
  </div>
</template>

<style scoped>
  .infobar {
    display: flex;
    flex-flow: row nowrap;
    align-items: stretch;
    position: relative;
  }

  .infobar-brand {
    align-items: stretch;
    display: flex;
    flex-shrink: 0;
    min-height: var(--bulma-navbar-height);
  }

  .infobar {
    padding-left: 20px;
    padding-right: 20px;
  }

  .infobar-logo {
    align-items: center;
    padding-top: 12px;
  }

  .infobar-item {
    align-items: center;
    display: flex;
    padding-top: 3px;
  }

  .infobar-end {
    justify-content: flex-end;
    margin-inline-start: auto;
    display: flex;
    align-items: stretch;
  }

  .infobar-menu {
    flex-grow: 1;
    flex-shrink: 0;
    align-items: stretch;
    display: flex;
    z-index: 999;
  }

  /* scoped css for this component */
  .modaltext {
    background-color: #fff;
    padding: 30px;
  }

  .navbar {
    z-index: 10;
    background-color: var(--status-bar-bg-color);
    color: var(--status-bar-text-color);
  }

  .modal-content {
    width: 80%;
  }

  .studyinfo {
    text-align: left;
    padding-left: 10px;
    color: var(--status-bar-text-color);
  }

  .navbar-start {
    margin-right: 10px;
  }

  .navbar-end {
    margin-left: auto;
  }

  @media screen and (max-width: 560px) {
    .studyinfo {
      display: none;
    }
  }
</style>
