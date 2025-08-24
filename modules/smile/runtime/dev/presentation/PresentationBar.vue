<script setup lang="ts">
  /**
   * The controls a presentation-mode visitor gets in the shell's status
   * region: back to the landing page with a clean slate, and a QR code for
   * the site. None of the developer chrome is involved.
   */
  import ResetButton from "../developer/ResetButton.vue";
  import QRCodeButton from "./QRCodeButton.vue";
</script>

<template>
  <div class="flex items-center gap-1" data-smile="presentation-bar">
    <UBadge color="neutral" variant="subtle" size="sm" icon="i-lucide-presentation">
      PRESENTATION
    </UBadge>
    <ResetButton home />
    <QRCodeButton />
  </div>
</template>
