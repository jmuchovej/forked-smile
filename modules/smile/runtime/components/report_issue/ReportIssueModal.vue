<script setup>
  const open = defineModel("open", { type: Boolean, default: false });
</script>

<template>
  <UModal v-model:open="open" title="Report Issue" data-smile="report-modal">
    <template #body>
      <p class="text-left">Report issue form goes here.</p>
    </template>
    <template #footer>
      <div class="flex w-full justify-end">
        <UButton
          label="Nevermind, take me back to the study!"
          aria-label="close"
          color="neutral"
          variant="outline"
          data-smile="report-close"
          @click="open = false" />
      </div>
    </template>
  </UModal>
</template>
