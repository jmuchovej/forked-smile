<script setup>
  // import Vue functions
  import { ref } from "vue";

  // import and initialize smile API
  import useViewAPI from "@/core/composables/useViewAPI";
  const api = useViewAPI();

  const button = ref(null); // reference to button

  function finish() {
    api.preloadAllImages();
    api.preloadAllVideos();
    api.goNextView();
  }
</script>

<template>
  <div class="page prevent-select">
    <br /><br /><br />
    <img ref="logo" src="@/user/assets/brain.svg" width="220" />
    <h1 ref="title" class="title is-3">Please help us understand the mind!</h1>
    <p>Take part in a short experiment where you play some games.</p>
    <br />
    <button ref="button" class="button is-warning" id="begintask" @click="finish()">
      I'm ready! &nbsp;
      <FAIcon icon="fa-solid fa-arrow-right" />
    </button>
  </div>
</template>
