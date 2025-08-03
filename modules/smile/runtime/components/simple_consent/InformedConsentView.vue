<script setup>
  import { resolveComponent } from "vue";

  // import and initialize smile API
  const api = useViewAPI();

  function finish() {
    api.goNextView();
  }

  const anonymous = api.config.project.anonymousMode;
  if (anonymous) {
    // Skip the consent form if in anonymous mode
    finish();
  }

  // The agreement lives in the view's persisted variables so a reload keeps it.
  if (!("agree" in api.persist)) {
    api.persist.agree = false;
  }

  // Without slot content the view falls back to the study's InformedConsentText
  // component, the same one the shell's review dialog shows.
  const consentText = resolveComponent("InformedConsentText");
  const hasConsentText = typeof consentText !== "string";
</script>

<template>
  <div v-if="!anonymous" data-smile="consent">
    <div class="pagecontent">
      <div class="bg-elevated rounded-lg">
        <div class="grid grid-cols-[7fr_5fr] gap-6">
          <div class="pt-5 text-left" data-smile="consent-text">
            <slot>
              <component :is="consentText" v-if="hasConsentText" />
              <UAlert
                v-else
                color="error"
                title="Error: Unable to load consent form text. Please contact the study administrator."
                data-smile="consent-missing" />
            </slot>
          </div>
          <div class="column is-5">
            <div class="box consentbox">
              <p class="has-text-left has-text-weight-semibold">
                We first must verify that you are participating willingly and know your rights.
                Please take the time to read the consent form (you can scroll the page).
              </p>
              <hr />

              <FormKit
                v-model="api.persist.agree"
                type="checkbox"
                name="consent_toggle"
                label="I consent and am over 18 years old."
                validation="accepted"
                validation-visibility="dirty"
                label-class="has-text-left" />

              <br />

              <button
                ref="button"
                class="button is-warning is-fullwidth"
                id="finish"
                v-if="api.persist.agree"
                @click="finish()">
                Let's start &nbsp;
                <FAIcon icon="fa-solid fa-arrow-right" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
