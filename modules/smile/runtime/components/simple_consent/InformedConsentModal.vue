<script setup>
  import { resolveComponent } from "vue";

  const open = defineModel("open", { type: Boolean, default: false });

  // The study provides its consent text as a component named
  // InformedConsentText, which Nuxt registers from app/components; without
  // one the dialog says what is missing instead of rendering nothing.
  const consentText = resolveComponent("InformedConsentText");
  const hasConsentText = typeof consentText !== "string";
</script>

<template>
  <UModal v-model:open="open" title="Informed Consent" data-smile="consent-modal">
    <template #body>
      <div class="text-left" data-smile="consent-text">
        <component :is="consentText" v-if="hasConsentText" />
        <UAlert
          v-else
          color="error"
          title="Error: Unable to load consent form text. Please contact the study administrator."
          data-smile="consent-missing" />
      </div>
    </template>
    <template #footer>
      <div class="flex w-full justify-end">
        <UButton
          label="Thanks, take me back to the study!"
          aria-label="close"
          color="neutral"
          variant="outline"
          data-smile="consent-close"
          @click="open = false" />
      </div>
    </template>
  </UModal>
</template>
