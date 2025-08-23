<script setup lang="ts">
  import DatabaseButton from "./DatabaseButton.vue";
  import PanelsButton from "./PanelsButton.vue";
  import ResetButton from "./ResetButton.vue";
  import StepperControls from "./StepperControls.vue";
  import { useDevPanels, type DevPanelLayout } from "./useDevPanels";
  import ViewNavButtons from "./ViewNavButtons.vue";

  const api = useAPI();
  const timeline = useTimeline();
  const panels = useDevPanels();
  const toast = useToast();

  /** A short notice naming the key command and what it did. */
  const notify = (command: string, action: string) => {
    toast.add({ title: command, description: action, duration: 1500 });
  };

  const PANEL_NOTICES: Record<DevPanelLayout, string> = {
    sidebar: "Showing Sidebar",
    console: "Showing Console",
    both: "Showing Both Panels",
    none: "Hiding All Panels",
  };

  /**
   * Developer mode keyboard shortcuts, ignored while a text input has focus.
   *
   * Navigation:
   * - ArrowUp: Go to previous view
   * - ArrowDown: Go to next view
   *
   * Panel Controls:
   * - Ctrl+1: Cycle the sidebar and console panels
   * - Ctrl+3: Reset local state
   * - Ctrl+4: Connect to database
   */
  defineShortcuts({
    arrowup: () => {
      timeline.goPrev();
    },
    arrowdown: () => {
      timeline.goNext();
    },
    ctrl_1: () => {
      notify("Ctrl + 1", PANEL_NOTICES[panels.cycle()]);
    },
    ctrl_3: () => {
      notify("Ctrl + 3", "Resetting Local State");
      setTimeout(() => {
        api.resetLocalState();
      }, 200);
    },
    ctrl_4: async () => {
      if (!api.store.browserPersisted.knownUser) {
        await api.connectDB();
        notify("Ctrl + 4", "Connected to Database");
      }
    },
  });
</script>

<template>
  <nav
    class="devbar bg-elevated border-default relative flex h-8 items-stretch border-b text-[13px]"
    data-smile="dev-bar">
    <div class="flex items-center pl-2.5">
      <UBadge color="neutral" variant="subtle" size="sm" icon="i-lucide-code" data-smile="mode">
        <span class="devbar-fulltitle">DEVELOPER MODE</span>
        <span class="devbar-subtitle">DEV</span>
      </UBadge>
    </div>

    <div class="flex grow items-stretch">
      <div class="devbar-start me-auto flex items-center">
        <UButton
          to="https://smile.gureckislab.org"
          target="_blank"
          icon="i-lucide-book-open"
          label="Docs"
          color="neutral"
          variant="ghost"
          size="xs"
          data-smile="docs" />
      </div>

      <div class="ms-auto flex items-stretch">
        <div class="border-default bg-accented flex items-center gap-2 border-l px-2.5">
          <ResetButton />
          <DatabaseButton />
          <div class="devbar-stepper">
            <StepperControls />
          </div>
          <ViewNavButtons />
          <PanelsButton />
        </div>
      </div>
    </div>
  </nav>
</template>

<style scoped>
  /* The bar sheds its docs link, full title and stepper as the window narrows. */
  .devbar-subtitle {
    display: none;
  }

  @media screen and (max-width: 830px) {
    .devbar-start {
      display: none;
    }
  }

  @media screen and (max-width: 725px) {
    .devbar-fulltitle,
    .devbar-stepper {
      display: none;
    }
    .devbar-subtitle {
      display: inline;
    }
  }
</style>
