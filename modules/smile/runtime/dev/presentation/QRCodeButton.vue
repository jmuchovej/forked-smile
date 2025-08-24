<script setup lang="ts">
  import QRCode from "qrcode-svg";
  import { onBeforeUnmount, ref, watch } from "vue";

  import { useRuntimeConfig } from "#app";

  const runtimeConfig = useRuntimeConfig();

  /** The site's root as served right now: the origin plus the app's base path. */
  const siteUrl = () => new URL(runtimeConfig.app.baseURL, window.location.origin).toString();

  const svg = ref("");
  const svgUrl = ref("");

  /** Renders the code for the site's root and offers it as a downloadable SVG. */
  const generate = () => {
    if (svg.value) return;
    svg.value = new QRCode({
      content: siteUrl(),
      padding: 4,
      width: 256,
      height: 256,
      color: "#000000",
      background: "#ffffff",
      xmlDeclaration: false,
      ecl: "M",
    }).svg();
    svgUrl.value = URL.createObjectURL(new Blob([svg.value], { type: "image/svg+xml" }));
  };

  // The code is rendered the first time the popover opens.
  const open = ref(false);
  watch(open, (isOpen) => {
    if (isOpen) generate();
  });

  onBeforeUnmount(() => {
    if (svgUrl.value) URL.revokeObjectURL(svgUrl.value);
  });
</script>
<template>
  <UPopover v-model:open="open" :content="{ align: 'end' }">
    <UTooltip text="QR code for this site">
      <UButton
        icon="i-lucide-qr-code"
        color="neutral"
        variant="ghost"
        size="sm"
        aria-label="QR code for this site"
        data-smile="qr-button" />
    </UTooltip>

    <template #content>
      <div class="dropdown-content">
        <div class="qrcontent is-right">
          <h1 class="title is-6">QR Code</h1>
          <p>
            Use the QR code to quickly access the current page from a mobile device. Can be
            downloaded as a .svg to add to posters and talks.
          </p>
          <div v-html="svg" data-smile="qr-code" />
          <div class="has-text-right">
            <UButton
              :to="svgUrl"
              download="qr.svg"
              icon="i-lucide-download"
              label="Download QR"
              color="neutral"
              variant="subtle"
              size="xs"
              data-smile="qr-download" />
          </div>
        </div>
      </div>
    </template>
  </UPopover>
</template>

<style scoped>
  .dropdown-content {
    padding: 20;
    padding-top: 8px;
    margin: 10;
    width: 300px;
    text-align: left;
    padding-bottom: 20px;
  }

  .qr {
    width: 300px;
    height: auto;
  }

  .qrcontent {
    width: 100%;
    padding: 15px;
    text-align: left;
  }
</style>
