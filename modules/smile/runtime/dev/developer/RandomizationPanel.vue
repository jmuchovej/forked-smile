<script setup lang="ts">
  import { computed, ref, watch } from "vue";

  import { useRouter } from "#app";

  const api = useAPI();
  const router = useRouter();
  const smilestore = useSmileStore();
  const seed = ref(smilestore.browserPersisted.seedID);

  /** Every random variable with the values it can take. */
  const possibleConditions = computed(
    () => smilestore.browserPersisted.possibleConditions as Record<string, unknown[]>,
  );
  const conditionNames = computed(() => Object.keys(possibleConditions.value));

  function applySeed() {
    api.log.debug("Setting seed to ", seed.value);
    smilestore.setSeedID(seed.value);
    // Force a reload to resample conditions and variables
    router.go(0);
  }

  // The selectors edit the persisted conditions in place.
  const selected = smilestore.browserPersisted.conditions;

  // when a selector changes, change the condition in the data
  function changeCondition(key: string, cond: unknown) {
    smilestore.setCondition(key, cond);
    // Force a reload to resample conditions and variables
    router.go(0);
  }

  // when a condition is set in the data, update the selectors
  watch(
    () => smilestore.data.conditions,
    (newConds) => {
      Object.keys(newConds).forEach((key) => {
        selected[key] = newConds[key];
      });
    },
  );

  // Same branch glyphs as the stepper tree.
  const getBranchType = (index: number, total: number) => {
    if (index === 0) {
      return "┌─ ";
    } else if (index === total - 1) {
      return "└─ ";
    } else {
      return "├─ ";
    }
  };
</script>
<template>
  <div class="randomization-info-sidebar-panel" data-smile="randomization-panel">
    <div class="subsection" v-if="conditionNames.length > 0">
      <div class="sectitle">Random Variables</div>

      <div class="randomization-conditions-list-container">
        <ul class="conditions-list">
          <li v-for="(value, key, index) in possibleConditions" :key="key">
            <span class="tree-branch">{{ getBranchType(index, conditionNames.length) }}</span>
            <USelect
              :model-value="selected[key] as string"
              :items="value.map((cond) => ({ label: `${key}: ${cond}`, value: cond as string }))"
              size="xs"
              class="mb-1 font-mono"
              :data-smile="`condition-${key}`"
              @update:model-value="changeCondition(key, $event)" />
          </li>
        </ul>
        <div class="randomization-note">see smile.config.ts</div>
      </div>
    </div>
    <div class="sectitle">Set seed</div>
    <div class="randomization-seed-container flex items-center gap-2 px-2 py-1">
      <UTooltip text="Use fixed seed">
        <USwitch v-model="smilestore.browserPersisted.useSeed" size="xs" data-smile="use-seed" />
      </UTooltip>
      <UInput
        v-model="seed"
        placeholder="Current seed"
        size="xs"
        class="flex-1 font-mono"
        :ui="{ trailing: 'pe-0' }"
        data-smile="seed">
        <template #trailing>
          <UTooltip text="Set new seed">
            <UButton
              icon="i-lucide-arrow-right"
              color="neutral"
              variant="link"
              size="xs"
              aria-label="Set new seed"
              data-smile="apply-seed"
              @click="applySeed()" />
          </UTooltip>
        </template>
      </UInput>
    </div>
  </div>
</template>

<style scoped>
  .randomization-info-sidebar-panel {
    height: fit-content;
    padding: 0px 0 0 0;
    margin: 0;
    background-color: #fff;
  }
  .randomization-conditions-list-container {
    position: relative;
    margin: 0;
    padding: 0;
    padding-top: 6px;
  }
  .randomization-note {
    font-size: 0.4em;
    color: #666;
    position: absolute;
    top: 0;
    right: 0.3rem;
  }
  .randomization-seed-container {
    margin-top: 0px;
    padding: 0px;
    z-index: 2000;
  }
  .sectitle {
    font-size: 0.7em;
    text-align: left;
    font-weight: 800;
    color: #484e4e;
    background-color: #f0f0f0;
    padding: 0.4rem 0.5rem;
    margin: 0rem 0rem 0px 0;
    border-top: 1px solid #d2d2d2;
    border-bottom: 1px solid #d2d2d2;
  }
  .select select {
    font-size: 0.9em;
    font-family: monospace;
    font-weight: bold;
    color: #3b7e7e;
  }
  .collabel {
    font-size: 0.7em;
  }

  .textinput {
    border: 0.1em solid #d2d2d2;
    border-radius: var(--bulma-radius-small);
    width: 180px;
    display: inline-block;
    position: relative;
    font-size: 0.7em;
    margin-left: 4px;
    margin-right: auto;
    margin-bottom: 0.5rem;
  }
  .textinput input {
    border: none;
    padding-right: 30px;
    font-family: var(--bulma-code);
    font-size: 0.85em;
    min-height: 20px;
  }
  .textinput button {
    position: absolute;
    right: 2px;
    top: 0px;
    padding: 6px;
    margin-right: 0px;
    margin-left: auto;
    border: none;
    box-shadow: none;
    background: #fff;
  }

  /* Add this new style for columns spacing */
  .columns.mb-0 {
    margin-bottom: 0 !important;
  }

  .conditions-list {
    list-style: none;
    padding: 0;
    margin: 0;
    text-align: left;
    margin-left: 0.4rem;
  }

  .conditions-list li {
    display: flex;
    align-items: center;
    margin-bottom: 0rem;
    margin-left: 0.2rem;
  }

  .tree-branch {
    font-family: monospace;
    font-size: 0.9em;
    color: #666;
    white-space: pre;
    margin-right: 0rem;
  }
</style>
