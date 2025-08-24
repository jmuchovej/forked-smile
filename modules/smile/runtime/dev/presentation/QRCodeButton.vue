<script setup lang="ts">
  import QRCode from "qrcode-svg";
  import { onBeforeUnmount, onMounted, ref } from "vue";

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

  onMounted(generate);

  onBeforeUnmount(() => {
    if (svgUrl.value) URL.revokeObjectURL(svgUrl.value);
  });
</script>
<template>
  <div class="dropdown is-hoverable is-right">
    <div class="dropdown-trigger">
      <button class="button devbar-button">
        <FAIcon icon=" fa-solid fa-qrcode" />
      </button>
    </div>
    <div class="dropdown-menu mt-0 pt-0" id="dropdown-menu" role="menu">
      <div class="dropdown-content">
        <div class="qrcontent is-right">
          <h1 class="title is-6">QR Code</h1>
          <p>
            Use the QR code to quickly access the current page from a mobile device. Can be
            downloaded as a .svg to add to posters and talks.
          </p>
          <div v-html="svg" data-smile="qr-code" />
          <br />
          <div class="has-text-right">
            <a :href="svgUrl" download="qr.svg" class="button is-small" data-smile="qr-download">
              <FAIcon icon="fa-solid fa-download" />&nbsp;
              <span>Download QR</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  </div>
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
