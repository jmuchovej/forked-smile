<script setup>
  import { reactive, computed } from "vue";

  // import and initialize smile API
  const api = useViewAPI();

  api.steps.append([{ id: "device_page1" }, { id: "device_page2" }]);

  // persists the form info in local storage, otherwise initialize
  if (!api.persist.isDefined("forminfo")) {
    api.persist.forminfo = reactive({
      device_type: "", // type of device (e.g., desktop, laptop, tablet, phone)
      connection: "", // type of internet connection (e.g., wifi, ethernet, cellular)
      connection_quality: "", // self-reported connection quality
      browser: "", // self-reported browser
      pointer: "", // self-reported pointing device (mouse, trackpad, touchscreen)
      assistive_technology: "", // self-reported assistive technology
      tools: "", // self-report of tools
    });
  }

  const page_one_complete = computed(
    () =>
      api.persist.forminfo.device_type !== "" &&
      api.persist.forminfo.connection !== "" &&
      api.persist.forminfo.connection_quality !== "" &&
      api.persist.forminfo.browser !== "",
  );

  const page_two_complete = computed(
    () =>
      api.persist.forminfo.pointer !== "" &&
      api.persist.forminfo.assistive_technology !== "" &&
      api.persist.forminfo.tools !== "",
  );

  function autofill() {
    api.persist.forminfo.device_type = "Desktop Computer";
    api.persist.forminfo.connection = "Wifi";
    api.persist.forminfo.connection_quality = "Fast";
    api.persist.forminfo.browser = "ARC";
    api.persist.forminfo.pointer = "Mouse";
    api.persist.forminfo.assistive_technology = "No";
    api.persist.forminfo.tools = "No";
  }

  api.setAutofill(autofill);

  function finish() {
    api.recordForm("deviceForm", api.persist.forminfo);
    api.goNextView();
  }
</script>

<template>
  <div class="select-none" data-smile="device-survey">
    <div class="mx-auto w-4/5 pb-10 text-left">
      <h3 class="text-2xl font-bold">
        <UIcon name="i-lucide-monitor" class="align-text-bottom" /> Computer/Device Information
      </h3>
      <p class="text-base">
        We request some basic information about the computer you are using right now. We also can
        use this information to improve the quality of our experiments in the future.
      </p>

      <div class="mt-10" v-if="api.pathString === 'device_page1'" data-smile="page-one">
        <div class="grid grid-cols-[1fr_2fr] gap-6">
          <div>
            <div class="text-muted text-left">
              <h3 class="text-base font-bold">Important Note</h3>
              <p class="text-base">
                If this is a paid study your answers to these questions will have
                <b>no effect on your final payment</b>. We are just interested in your honest
                answers.
              </p>
            </div>
          </div>
          <div>
            <UCard class="space-y-4 text-left">
              <UFormField
                label="What best describes the computer you are using right now?"
                name="device_type"
                help="Enter your computer type (choose the best match)">
                <USelect
                  v-model="api.persist.forminfo.device_type"
                  placeholder="Select an option"
                  :items="[
                    'Laptop Computer',
                    'Desktop Computer',
                    'iPad/Tablet',
                    'Smartphone',
                    'Television',
                    'Other',
                    'I\'m not sure',
                    'I\'d rather not say',
                  ]"
                  class="w-full"
                  data-smile="device-type" />
              </UFormField>
              <UFormField
                label="What type of Internet connection are you using right now?"
                name="connection"
                help="Enter your internet connection type">
                <USelect
                  v-model="api.persist.forminfo.connection"
                  placeholder="Select an option"
                  :items="[
                    'Ethernet',
                    'Wifi',
                    'Cellular (5G)',
                    'Cellular (4G/LTE)',
                    'Cellular (3G)',
                    'DSL',
                    'Dialup Modem',
                    'Other',
                    'I\'m not sure',
                    'I\'d rather not say',
                  ]"
                  class="w-full"
                  data-smile="connection" />
              </UFormField>
              <UFormField
                label="How would you rate you Internet connection quality today?"
                name="connection_quality"
                help="How would you rate your Internet connection">
                <USelect
                  v-model="api.persist.forminfo.connection_quality"
                  placeholder="Select an option"
                  :items="[
                    'Fast',
                    'Moderate',
                    'Slow but reliable',
                    'Very slow, unreliable',
                    'I\'m not sure',
                    'I\'d rather not say',
                  ]"
                  class="w-full"
                  data-smile="connection-quality" />
              </UFormField>
              <UFormField
                label="What web browser are you using?"
                name="browser"
                help="Enter your internet browser type">
                <USelect
                  v-model="api.persist.forminfo.browser"
                  placeholder="Select an option"
                  :items="[
                    'Safari (Mac)',
                    'Chrome',
                    'Firefox',
                    'Opera',
                    'Microsoft Edge',
                    'Microsoft Internet Explorer',
                    'UC Browser',
                    'Samsung Internet',
                    'ARC',
                    'Chromium',
                    'Other',
                    'I\'m not sure',
                    'I\'d rather not say',
                  ]"
                  class="w-full"
                  data-smile="browser" />
              </UFormField>
              <USeparator />
              <div class="flex justify-end">
                <UButton
                  v-if="page_one_complete"
                  id="finish"
                  color="warning"
                  icon="i-lucide-arrow-right"
                  label="Continue"
                  trailing
                  data-smile="continue"
                  @click="api.goNextStep()" />
              </div>
            </UCard>
          </div>
        </div>
      </div>

      <div class="mt-10" v-else-if="api.pathString === 'device_page2'" data-smile="page-two">
        <div class="grid grid-cols-[1fr_2fr] gap-6">
          <div>
            <div class="text-muted text-left">
              <h3 class="text-base font-bold">Important Note</h3>
              <p class="text-base">
                If this is a paid study your answers to these questions will have
                <b>no effect on your final payment</b>. We are just interested in your honest
                answers.
              </p>
            </div>
          </div>
          <div>
            <UCard class="space-y-4 text-left">
              <UFormField
                label="What best descries how you moved the cursor, clicked, or scrolled things during this experiment?"
                name="pointer"
                help="Enter your input type">
                <USelect
                  v-model="api.persist.forminfo.pointer"
                  placeholder="Select an option"
                  :items="[
                    'Mouse',
                    'Trackpad',
                    'Scrollwheel',
                    'Touchscreen/Finger',
                    'Trackpoint/pointing stick',
                    'Stylus/Pen/Pencil',
                    'Keyboard Only',
                    'Game Controller',
                    'Other',
                    'I\'m not sure',
                    'I\'d rather not say',
                  ]"
                  class="w-full"
                  data-smile="pointer" />
              </UFormField>
              <UFormField
                label="Are you using any assistive technologies?"
                name="assistive_technology"
                help="Examples include screen readers, screen magnifiers, or voice input systems.">
                <USelect
                  v-model="api.persist.forminfo.assistive_technology"
                  placeholder="Select an option"
                  :items="['No', 'Yes', 'I\'m not sure', 'I\'d rather not say']"
                  class="w-full"
                  data-smile="assistive-technology" />
              </UFormField>
              <UFormField
                label="Did you use any tools to help you complete this experiment?"
                name="tools"
                help="Examples include browser extensions that help you fill forms, enter text, or navigate the web or copying answers from AI/Large Language Models.">
                <USelect
                  v-model="api.persist.forminfo.tools"
                  placeholder="Select an option"
                  :items="['No', 'Yes', 'I\'m not sure', 'I\'d rather not say']"
                  class="w-full"
                  data-smile="tools" />
              </UFormField>
              <USeparator />
              <div class="flex justify-between">
                <UButton
                  id="finish"
                  color="warning"
                  icon="i-lucide-arrow-left"
                  label="Previous"
                  data-smile="previous"
                  @click="api.goPrevStep()" />
                <UButton
                  v-if="page_two_complete"
                  id="finish"
                  color="success"
                  label="I'm done!"
                  data-smile="finish"
                  @click="finish()" />
              </div>
            </UCard>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
