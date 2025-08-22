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
  <nav class="devbar">
    <div class="devbar-brand">
      <div class="devbar-title">
        <div class="devbar-fulltitle">👩‍💻&nbsp;<b>DEVELOPER MODE</b></div>
        <div class="devbar-subtitle">👩‍💻&nbsp;<b>DEV MODE</b></div>
      </div>
    </div>

    <div class="devbar-menu">
      <div class="devbar-start">
        <div class="devmode">
          <DocsDropDown></DocsDropDown>
        </div>
      </div>

      <div class="devbar-end">
        <div class="devbar-item devbar-buttonpanel">
          <div class="buttons">
            <!-- reload button -->
            <div class="devbar-resetbutton">
              <ReloadButton></ReloadButton>
            </div>

            <!-- reset button -->
            <div class="devbar-resetbutton">
              <ResetButton></ResetButton>
            </div>

            <!-- database info button -->
            <DataBarButton></DataBarButton>
            <!-- responsive hides this if the page is too small-->
            <div class="devbar-stepper">
              <Stepper></Stepper>
            </div>
            <!-- route info buttons -->
            <div class="devbar-routeinfodropdown">
              <RouteInfoButton></RouteInfoButton>
            </div>

            <!-- view button -->
            <ViewButton></ViewButton>
          </div>
        </div>
      </div>
    </div>
  </nav>
</template>

<style>
  .devbar {
    display: flex;
    flex-flow: row nowrap;
    align-items: stretch;
    position: relative;
    z-index: 1000;
  }
  .devbar-fulltitle {
    padding-top: 0px;
    font-size: 0.92em;
  }

  .devbar-subtitle {
    padding-top: 0px;
    padding-right: 20px;
    display: none;
    white-space: nowrap;
    font-size: 0.92em;
  }

  .devbar-menu {
    flex-grow: 1;
    flex-shrink: 0;
    align-items: stretch;
    display: flex;
    z-index: 999;
  }

  .devbar {
    font-size: 13px;
    background: var(--dev-bar-light-grey); /*rgb(63, 160, 149);*/
    color: var(--dev-bar-text);
    border-bottom: var(--dev-bar-lines);
    min-height: 32px;
    max-height: 32px;
  }

  .devbar-start {
    justify-content: flex-start;
    margin-inline-end: auto;
    display: flex;
    align-items: stretch;
    flex-shrink: 3;
  }

  @media screen and (max-width: 830px) {
    .devbar-start {
      display: none;
    }
  }

  .devbar-title {
    padding-top: 8px;
    font-weight: 500;
    padding-left: 10px;
  }

  .devbar-end {
    justify-content: flex-end;
    margin-inline-start: auto;
    display: flex;
    align-items: stretch;
  }

  .devbar-item {
    align-items: center;
    display: flex;
  }

  .devbar-buttonpanel {
    padding-top: 0px;
    padding-left: 10px;
    padding-right: 10px;
    border-left: var(--dev-bar-lines);
    background-color: var(--dev-bar-mild-grey); /*rgb(63, 160, 149);*/
  }

  .devbar-button {
    font-size: 0.65rem;
    height: 2em;
  }

  @media screen and (max-width: 725px) {
    .devbar-fulltitle {
      display: none;
    }
    .devbar-buttonpanel {
      border-left: none;
      background-color: #eeeeee; /*rgb(63, 160, 149);*/
    }
    .devbar {
      border-left: 0.01em solid #b5b5b5;
      background-color: #eeeeee; /*rgb(63, 160, 149);*/
    }
    .devbar-subtitle {
      display: inline;
    }
    .devbar-stepper {
      display: none;
    }
  }

  @media screen and (max-width: 520px) {
    .devbar-randomizationdropdown {
      display: none;
    }
  }

  @media screen and (max-width: 474px) {
    .devbar-routeinfodropdown {
      display: none;
    }
  }
</style>

<style scoped>
  a:hover {
    color: #10dffa;
  }

  .jumper {
    padding-top: 4px;
    background-color: #dddddd;
  }

  .navbar {
    font-size: 13px;
    background: #f7f7f7; /*rgb(63, 160, 149);*/
    color: #000;
    border-bottom: 0.01em solid #b5b5b5;
    height: 0px;
    padding: 0px;
    padding-left: 10px;
    margin: 0px;
    min-height: 32px;
    text-align: center;
  }

  .field {
    margin: 0px;
    margin-top: 3px;
  }
  .is-jump-bar {
    font-size: 0.65rem;
    height: 2em;
    margin: 0px;
  }

  .devmode-title {
    padding-top: 8px;
    font-weight: 500;
    padding-left: 10px;
  }

  .devmode {
    padding-top: 8px;
    font-weight: 400;
    padding-left: 10px;
  }

  .mainstate {
    padding-top: 8px;
    border-left: 0.01em solid #b5b5b5;
    background-color: #eeeeee; /*rgb(63, 160, 149);*/
  }
</style>
