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
  <div class="bg-default h-fit text-left" data-smile="randomization-panel">
    <div v-if="conditionNames.length > 0">
      <div class="sectitle">Random Variables</div>

      <div class="relative pt-1.5">
        <ul class="conditions-list ml-1.5">
          <li
            v-for="(value, key, index) in possibleConditions"
            :key="key"
            class="flex items-center">
            <span class="tree-branch text-muted text-xs">{{
              getBranchType(index, conditionNames.length)
            }}</span>
            <USelect
              :model-value="selected[key] as string"
              :items="value.map((cond) => ({ label: `${key}: ${cond}`, value: cond as string }))"
              size="xs"
              class="mb-1 font-mono"
              :data-smile="`condition-${key}`"
              @update:model-value="changeCondition(key, $event)" />
          </li>
        </ul>
        <div class="text-muted absolute top-0 right-1 text-[0.5rem]">see smile.config.ts</div>
      </div>
    </div>
    <div class="sectitle">Set seed</div>
    <div class="flex items-center gap-2 px-2 py-1">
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
  /* Section headings share one rule so the two stay in step. */
  .sectitle {
    padding: 0.4rem 0.5rem;
    font-size: 0.7rem;
    font-weight: 800;
    color: var(--ui-text-muted);
    background-color: var(--ui-bg-elevated);
    border-top: 1px solid var(--ui-border);
    border-bottom: 1px solid var(--ui-border);
  }

  .conditions-list {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  /* The branch glyphs only line up in a monospace face. */
  .tree-branch {
    font-family: monospace;
    white-space: pre;
  }
</style>
