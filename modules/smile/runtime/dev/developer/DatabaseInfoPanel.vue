<script setup lang="ts">
  import { computed, ref, onMounted, onBeforeUnmount } from "vue";

  const api = useAPI();
  const smilestore = useSmileStore();
  const settings = useSmileSettings();
  const { experiment } = useSmileConfig();

  const mode = settings.mode;
  const projectId = settings.firebase.projectId;
  const maxWrites = settings.project.maxWrites;
  const autoSave = experiment?.autoSave ?? false;

  /** Firestore console link for the participant's document, when there is one. */
  const consoleUrl = computed(() => {
    const docRef = smilestore.browserPersisted.docRef;
    if (!projectId || !docRef) return null;
    const collection = mode === "development" ? "testing" : "real";

    return `https://console.firebase.google.com/u/0/project/${projectId}/firestore/data/~2F${collection}~2F${settings.project.ref}~2Fdata~2F${docRef}`;
  });

  type SyncState = "pending" | "unsynced" | "synced";

  const syncState = computed<SyncState>(() => {
    if (!smilestore.browserEphemeral.dbConnected) return "pending";
    return smilestore.browserEphemeral.dbChanges ? "unsynced" : "synced";
  });

  // A ticking clock drives the "time since last write" label.
  const now = ref(Date.now());
  let timer: ReturnType<typeof setInterval> | null = null;

  const lastWriteAgo = computed(() => {
    const lastWrite = smilestore.browserPersisted.lastWrite;
    if (!smilestore.browserEphemeral.dbConnected || lastWrite === null) {
      return "Never happened";
    }
    const seconds = (now.value - lastWrite) / 1000;
    if (seconds < 60) {
      return `${seconds.toFixed(1)} secs ago`;
    } else if (seconds < 180) {
      return `${(seconds / 60).toFixed(2)} mins ago`;
    } else if (seconds < 60 * 10) {
      return "a few mins ago";
    } else {
      return "a long time ago";
    }
  });

  onMounted(() => {
    timer = setInterval(() => {
      now.value = Date.now();
    }, 500);
  });

  onBeforeUnmount(() => {
    if (timer !== null) clearInterval(timer);
    timer = null;
  });

  const DATA_SIZE_LIMIT = 1_048_576;
  const dataSizePercent = computed(
    () => Math.round((smilestore.browserPersisted.approxDataSize / DATA_SIZE_LIMIT) * 1000) / 1000,
  );

  const showServiceSelect = ref(false);

  // Bulma step classes until the strip is rebuilt on Nuxt UI.
  const syncClass = computed(() => {
    if (syncState.value === "unsynced") return "is-warning is-completed";
    if (syncState.value === "synced") return "is-success is-completed";
    return "";
  });
</script>
<template>
  <!-- content of panel here -->
  <div class="database-info-sidebar-panel">
    <div class="steps is-hidden-small">
      <div
        class="step-item"
        :class="{ 'is-success is-completed': api.store.browserPersisted.knownUser }">
        <div class="step-marker" v-if="!api.store.browserPersisted.knownUser">1</div>
        <div class="step-marker" v-else><FAIcon icon="fa-solid fa-check" /></div>
        <div
          class="step-details"
          :class="{ 'is-success is-completed': api.store.browserPersisted.knownUser }">
          <p class="step-title is-size-7">
            <FAIcon icon="fa-solid fa-user-plus" v-if="api.store.browserPersisted.knownUser" />
            <FAIcon icon="fa-solid fa-user-minus" v-else />
          </p>
          <p v-if="!api.store.browserPersisted.knownUser">Unknown user.</p>
          <p v-else>Known user.</p>

          <!--
            <p class="pl-10 pr-10 mb-10 is-size-7">
              User unknown means that the users does not have any localStorage data set indicating they have started the
              task before. localStorage is used to restart when the user left off when they reload the browser.
              Typically the user becomes known when the agree to the consent form (prior to that we treat them as just
              anonymously viewing the recruitment pages before deciding to participate).)
            </p>
            -->
        </div>
      </div>

      <div
        class="step-item"
        :class="{ 'is-success is-completed': api.store.browserEphemeral.dbConnected }"
        @click="api.connectDB()">
        <div class="step-marker" v-if="!api.store.browserEphemeral.dbConnected">2</div>
        <div class="step-marker" v-else><FAIcon icon="fa-solid fa-check" /></div>
        <div
          class="step-details"
          :class="{ 'is-success is-completed': api.store.browserEphemeral.dbConnected }">
          <p class="step-title is-size-7">
            <UIcon name="i-simple-icons-firebase" />
          </p>
          <p v-if="!api.store.browserEphemeral.dbConnected">Not connected.</p>
          <p v-else>Connected.</p>
          <br />
        </div>
      </div>
      <div class="step-item" :class="syncClass">
        <div class="step-marker" v-if="!api.store.browserEphemeral.dbConnected">3</div>
        <div
          class="step-marker"
          v-if="api.store.browserEphemeral.dbConnected && api.store.browserEphemeral.dbChanges">
          <FAIcon icon="fa-solid fa-xmark" />
        </div>
        <div class="step-marker" v-else><FAIcon icon="fa-solid fa-check" /></div>
        <div class="step-details">
          <p class="step-title is-size-7" :class="syncClass">
            <FAIcon icon="fa-solid fa-rotate" />
          </p>
          <p v-if="!api.store.browserEphemeral.dbConnected">Data never synced.</p>
          <p v-else-if="api.store.browserEphemeral.dbChanges">Data out of sync.</p>
          <p v-else>Database is synced.</p>
        </div>
      </div>
    </div>
    <table class="is-hoverable is-striped is-fullwidth table">
      <tbody>
        <tr>
          <th></th>
          <th></th>
          <th></th>
          <th></th>
        </tr>
        <tr>
          <td class="has-text-center">
            <b>Consent:</b><br />
            <div class="field">
              <input
                id="switchRoundedDefault1"
                type="checkbox"
                name="switchRoundedDefault1"
                class="switch is-rounded is-rtl is-small"
                v-model="smilestore.browserPersisted.consented" />
              <label for="switchRoundedDefault1"></label>
            </div>
          </td>
          <td class="has-text-center">
            <b>Known:</b><br />
            <div class="field">
              <input
                id="switchRoundedDefault2"
                type="checkbox"
                name="switchRoundedDefault2"
                class="switch is-rounded is-rtl is-small"
                v-model="smilestore.browserPersisted.knownUser" />
              <label for="switchRoundedDefault2"></label>
            </div>
          </td>
          <td class="has-text-center">
            <b>Done:</b><br />
            <div class="field">
              <input
                id="switchRoundedDefault3"
                type="checkbox"
                name="switchRoundedDefault3"
                class="switch is-rounded is-rtl is-small"
                v-model="smilestore.browserPersisted.done" />
              <label for="switchRoundedDefault3"></label>
            </div>
          </td>
          <td class="has-text-center">
            <b>Withdrew:</b><br />
            <div class="field">
              <input
                id="switchRoundedDefault4"
                type="checkbox"
                name="switchRoundedDefault4"
                class="switch is-rounded is-rtl is-small"
                v-model="smilestore.browserPersisted.withdrawn" />
              <label for="switchRoundedDefault4"></label>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
    <table class="is-hoverable is-striped is-fullwidth table">
      <tbody>
        <tr>
          <th width="30%"></th>
          <th></th>
        </tr>
        <tr>
          <td class="has-text-left" colspan="1"><b>Service:</b></td>
          <td class="has-text-left is-family-code" colspan="3">
            <div class="is-flex is-align-items-center">
              <template v-if="!showServiceSelect">
                <span class="mr-2">{{ smilestore.data.recruitmentService }}</span>

                <FAIcon icon="fa-solid fa-pen-to-square" @click="showServiceSelect = true" />
              </template>
              <div v-else class="control select is-small">
                <select
                  id="recruitment"
                  v-model="smilestore.data.recruitmentService"
                  class="select is-small"
                  @change="showServiceSelect = false"
                  @blur="showServiceSelect = false">
                  <option v-for="(cond, key) in smilestore.browserEphemeral.urls" :key="cond">
                    {{ key }}
                  </option>
                </select>
              </div>
            </div>
          </td>
        </tr>
        <tr class="is-hidden-small">
          <td class="has-text-left"><b>Last route:</b></td>
          <td class="has-text-left is-family-code">
            {{ "/" + api.store.browserPersisted.lastRoute }}
          </td>
        </tr>
        <tr class="is-hidden-small">
          <td class="has-text-left"><b>Mode:</b></td>
          <td class="has-text-left is-family-code">
            {{ mode }}
          </td>
        </tr>
        <tr class="is-hidden-small">
          <td class="has-text-left"><b>Project:</b></td>
          <td class="has-text-left is-family-code">
            {{ projectId }}
          </td>
        </tr>
        <tr>
          <td class="has-text-left"><b>DocRef:</b></td>
          <td class="has-text-left is-family-code">
            {{ api.store.browserPersisted.docRef }}&nbsp;&nbsp;<a
              v-if="consoleUrl"
              :href="consoleUrl"
              target="_blank"
              rel="noopener"
              data-smile="console-link"
              ><FAIcon icon="fa-solid fa-square-up-right"
            /></a>
          </td>
        </tr>
        <tr class="is-hidden-small">
          <td class="has-text-left"><b>Writes:</b></td>
          <td class="has-text-left is-family-code" data-smile="writes">
            {{ api.store.browserPersisted.totalWrites }} out of {{ maxWrites }} max
          </td>
        </tr>
        <tr class="is-hidden-small">
          <td class="has-text-left"><b>Last write:</b></td>
          <td class="has-text-left is-family-code">
            {{ lastWriteAgo }}
          </td>
        </tr>
        <tr class="is-hidden-small">
          <td class="has-text-left"><b>Auto save:</b></td>
          <td class="has-text-left is-family-code">
            {{ autoSave }}
          </td>
        </tr>
        <tr class="is-hidden-small">
          <td class="has-text-left"><b>Size:</b></td>
          <td class="has-text-left is-family-code" data-smile="data-size">
            {{ api.store.browserPersisted.approxDataSize }} / 1,048,576 max ({{ dataSizePercent }}%)
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
  .table td {
    padding: 1 0 1 1;
    font-size: 0.6em;
  }
  .table th {
    padding: 0;
    margin: 0;
  }

  .is-hidden-small {
    @media screen and (max-height: 900px) {
      display: none !important;
    }
  }

  .table {
    margin-bottom: 0px;
    padding-bottom: 0px;
    border-top: none;
    padding-top: 0px;
  }
  .database-info-sidebar-panel {
    height: fit-content;
    padding-top: 0px;
    padding-bottom: 0px;
    padding-right: 0px;
    padding-left: 0px;
    margin: 0px;
    background-color: #fff;
  }
  .step-title {
    font-size: 0.8em;
    font-weight: bold;
  }

  .steps {
    padding-top: 10px;
  }
  .step-details {
    font-size: 0.65em;
    padding: 0px;
  }

  @media screen and (max-width: 1024px) {
    .step-details {
      padding: 0px;
    }
  }

  .info {
    margin: 20px;
  }
  .statusinfo {
    padding: 10px;
    font-size: 2em;
    border: 1px solid #d5d5d5;
    border-radius: 0.8em;
    background-color: #f7f7f7;
  }

  .connected {
    color: #00c42e;
  }
  .warning {
    color: #d5d808;
  }
  .outofsync {
    color: red;
  }
  .insync {
    color: rgb(13, 206, 13);
  }
  .disconnected {
    color: #f60909;
  }
  .connected {
    color: #00d1b2;
  }
  .divider {
    border: 0.1px solid;
    margin: 10px 0;
  }
  .bignumber {
    font-size: 5em;
    padding: 0;
  }
  .contentpanel {
    padding-left: 0px;
    height: 100%;
  }
  .isdark {
    background: #414141;
    color: #fff;
  }
  .islight {
    background: #828282;
    color: #fff;
  }
  .islighter {
    background: #b0adad;
    color: #fff;
  }
  .colcontent {
    height: 100%;
    user-select: none;
  }
  .edge {
    border-right: 1px solid #e9e9e9;
    margin: 0px;
  }

  @media screen and (max-width: 599px) {
    .steps .step-item::before {
      display: none;
    }

    .steps {
      display: flex;
      flex-direction: row;
    }
    .step-details {
      width: 100%;
      padding: 0px;
      padding-left: 0px;
      padding-right: 0px;
      margin-left: auto;
      margin-right: auto;
    }

    .info {
      overflow-y: scroll;
      height: 100%;
      margin: 0px;
      padding-top: 20px;
    }
  }
</style>
