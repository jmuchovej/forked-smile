<script setup lang="ts">
  const config = useSmileConfig();
  const smilestore = useSmileStore();

  // Warm the images the study shows while the participant reads the invitation.
  const preload = { images: ["/brain.svg", "/universitylogo.png"] };
</script>

<template>
  <SmileAdvertisementView image="/brain.svg" :preload="preload" data-smile="page-welcome">
    <h1 class="text-2xl font-semibold">Welcome</h1>
    <p class="text-muted text-sm" data-smile="participant">
      Participant {{ smilestore.getShortId }}
    </p>
    <p>
      Thank you for taking part. This session takes about
      <strong data-smile="duration">{{ config.extra("duration") }}</strong> and pays
      <strong data-smile="compensation">{{ config.extra("compensation") }}</strong
      >.
    </p>
  </SmileAdvertisementView>
</template>
