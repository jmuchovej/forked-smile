<script setup lang="ts">
  /**
   * The withdraw page at `/experiment/{name}/withdraw`: where the status bar
   * sends a participant who has withdrawn. A framework page, so it never
   * enters the experiment's timeline.
   */
  definePageMeta({ layout: "smile" });
</script>

<template>
  <SmileWithdrawView />
</template>
