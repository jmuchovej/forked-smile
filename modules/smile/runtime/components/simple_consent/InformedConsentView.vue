<script setup>
  import { ref } from "vue";

  //import InformedConsentText from '@/user/components/InformedConsentText.vue'
  const props = defineProps({
    informedConsentText: {
      type: Object,
      required: true,
    },
  });
  // import and initialize smile API
  const api = useViewAPI();

  function finish() {
    api.goNextView();
  }

  if (api.config.project.anonymousMode) {
    // Skip the consent form if in anonymous mode
    finish();
  }

  const name = ref("enter your name");

  // The agreement lives in the view's persisted variables so a reload keeps it.
  if (!("agree" in api.persist)) {
    api.persist.agree = false;
  }
</script>

<template>
  <div class="page">
    <div class="pagecontent">
      <div class="has-background-light bumper">
        <div class="columns">
          <div class="column is-7">
            <div class="consenttext pt-5">
              <component :is="informedConsentText" />
            </div>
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
              <div class="hname">
                Required! Please enter your name:
                <input type="text" name="your_name" label="enter your name" v-model="name" />
              </div>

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
