<script setup>
  import useAPI from "@/core/composables/useAPI";

  const api = useAPI();
</script>

<template>
  <div class="field has-addons">
    <p class="control">
      <button
        class="button is-small is-jump-bar has-tooltip-arrow has-tooltip-bottom"
        v-on:click="api.autofill()"
        :data-tooltip="api.hasAutofill() ? 'Autofill Form' : 'No form to autofill'"
        :disabled="!api.hasAutofill()">
        <span>
          <FAIcon icon="fa-solid fa-pen-to-square" />
        </span>
      </button>
    </p>

    <p class="control" v-if="api.hasPrevView()">
      <button
        class="button is-small devbar-button has-tooltip-arrow has-tooltip-bottom"
        v-on:click="api.goToView(api.route?.meta?.prev)"
        data-tooltip="Previous page">
        <span>
          <FAIcon icon="fa-solid fa-angles-left" />
        </span>
      </button>
    </p>
    <p class="control" v-else>
      <button class="button is-small devbar-button" disabled>
        <span>
          <FAIcon icon="fa-solid fa-angles-left" />
        </span>
      </button>
    </p>

    <p class="control" v-if="api.hasNextView()">
      <button
        class="button is-small devbar-button has-tooltip-arrow has-tooltip-bottom"
        v-on:click="api.goNextView()"
        data-tooltip="Step page forward">
        <span>
          <FAIcon icon="fa-solid fa-angles-right" />
        </span>
      </button>
    </p>
    <p class="control" v-else>
      <button class="button is-small devbar-button" disabled>
        <span>
          <FAIcon icon="fa-solid fa-angles-right" />
        </span>
      </button>
    </p>
  </div>
</template>

<style scoped>
  .pinned {
    background-color: #ffdd57;
  }
  .is-route {
    border-top-left-radius: 0;
    border-bottom-left-radius: 0;
  }

  .dropdown {
    margin-top: 0;
  }
  .is-selected {
    background-color: rgb(219, 219, 219);
  }
  .is-jump-bar {
    font-size: 0.65rem;
    height: 2em;
    margin: 0px;
  }
  .routelabel {
    min-width: 100px;
    font-weight: 1000;
    font-family: "Courier New", Courier, monospace;
  }
</style>
