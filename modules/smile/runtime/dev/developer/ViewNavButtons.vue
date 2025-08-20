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
