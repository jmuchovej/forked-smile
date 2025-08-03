<script setup>
  import { computed } from "vue";

  // import and initialize smile API
  const api = useViewAPI();
  const props = defineProps({
    // The box the participant must be able to see in full, in pixels.
    width: { type: Number, default: 800 },
    height: { type: Number, default: 600 },
    // Set by the shell when the viewport shrank after the participant had
    // already confirmed: the wording changes and there is nothing to confirm.
    triggered: { type: Boolean, default: false },
  });

  const sizer = computed(() => ({
    width: props.width + "px",
    height: props.height + "px",
  }));

  function finish() {
    // smilestore.setConsented()
    // smilestore.saveData()
    api.verifyVisibility(true);
    api.goNextView();
  }
</script>

<template>
  <div class="select-none" data-smile="window-sizer">
    <div class="sizer border-animation" :style="sizer" data-smile="sizer-box">
      <div class="mx-auto w-2/3 space-y-4 pt-8 text-center" v-if="!props.triggered">
        <UIcon name="i-lucide-move" class="size-10" />
        <h1 class="text-xl font-semibold">
          Please adjust the size of your browser window until <b>ALL</b> four edges of this box are
          visible.
        </h1>
        <USeparator />
        <div class="text-muted text-left text-xs">
          <b>Warning</b>: If you can't resize your window and see the entire box please click the
          red "withdraw" button at the top of the page and return the task. You need to be able view
          the entire page at once.
        </div>
        <USeparator />
        <UButton
          id="finish"
          icon="i-lucide-arrow-right"
          label="It is visible now, I'm ready"
          trailing
          data-smile="confirm"
          @click="finish()" />
      </div>
      <div class="mx-auto w-2/3 space-y-4 pt-8 text-center" v-else>
        <UIcon name="i-lucide-move" class="size-10" />
        <h1 class="text-xl font-semibold" data-smile="readjust">
          <b>We don't want you to miss anything!</b><br />Please re-adjust the size of your browser
          window until <b>ALL</b> four edges of this box are visible.
        </h1>
        <USeparator />
        <div class="text-muted text-left text-xs">
          <b>Warning</b>: If you can't resize your window and see the entire box please click the
          red "withdraw" button at the top of the page and return the task. You need to be able view
          the entire page at once.
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
  .sizer {
    background-color: rgb(208, 242, 251);
    color: rgb(18, 53, 90);
    margin-left: auto;
    margin-right: auto;
    padding: 20px;
  }

  .border-animation {
    background-image:
      linear-gradient(90deg, rgb(18, 53, 90) 50%, transparent 50%),
      linear-gradient(90deg, rgb(18, 53, 90) 50%, transparent 50%),
      linear-gradient(0deg, rgb(18, 53, 90) 50%, transparent 50%),
      linear-gradient(0deg, rgb(18, 53, 90) 50%, transparent 50%);
    background-repeat: repeat-x, repeat-x, repeat-y, repeat-y;
    background-size:
      15px 2px,
      15px 2px,
      2px 15px,
      2px 15px;
    background-position:
      left top,
      right bottom,
      left bottom,
      right top;
    animation: border-dance 0.5s infinite linear;
  }

  @keyframes border-dance {
    0% {
      background-position:
        left top,
        right bottom,
        left bottom,
        right top;
    }

    100% {
      background-position:
        left 15px top,
        right 15px bottom,
        left bottom 15px,
        right top 15px;
    }
  }
</style>
