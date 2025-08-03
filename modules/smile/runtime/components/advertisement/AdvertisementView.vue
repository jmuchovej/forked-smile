<script setup>
  // import Vue functions
  import { ref } from "vue";

  // import and initialize smile API
  const api = useViewAPI();

  const props = defineProps({
    // URL of the image shown above the headline; nothing is shown without one.
    image: { type: String, default: null },
    // URLs of the study's images and videos to warm when the participant begins.
    preload: { type: Object, default: null },
  });

  const button = ref(null); // reference to button

  function finish() {
    if (props.preload?.images?.length) api.preloadImages(props.preload.images);
    if (props.preload?.videos?.length) api.preloadVideos(props.preload.videos);
    api.goNextView();
  }
</script>

<template>
  <div class="space-y-6 pt-12 text-center select-none" data-smile="advertisement">
    <img v-if="image" :src="image" width="220" class="mx-auto" data-smile="image" />
    <slot>
      <h1 class="text-2xl font-semibold">Please help us understand the mind!</h1>
      <p>Take part in a short experiment where you play some games.</p>
    </slot>
    <UButton
      id="begintask"
      ref="button"
      icon="i-lucide-arrow-right"
      label="I'm ready!"
      color="warning"
      trailing
      data-smile="begin"
      @click="finish()" />
  </div>
</template>
