<script setup>
  import { useClipboard } from "@vueuse/core";
  import Base64url from "crypto-js/enc-base64";
  import sha256 from "crypto-js/sha256";
  import stringify from "json-stable-stringify";
  import { computed } from "vue";

  const api = useAPI();

  api.saveData(true); // force a data save

  /// / https://app.prolific.co/submissions/complete?cc=16K4HJM1
  // prolific offers another code for non-completion

  // compute completion code
  function computeCompletionCode() {
    // stringify the data
    const data = stringify(api.data);
    const hashDigest = Base64url.stringify(sha256(data));

    const codes = {
      withdrew: "xx",
      completed: "oo",
    };
    let end_code = "";
    if (api.store.browserPersisted.withdrawn) {
      end_code = codes["withdrew"];
    } else if (api.store.browserPersisted.done) {
      end_code = codes["completed"];
    }
    return hashDigest.slice(0, 20) + end_code; // only use first 20 characters, may need to update to shortest possible code
  }

  const completionCode = computeCompletionCode();
  api.setCompletionCode(completionCode);

  // The citizen-science submit link points at the lab unless the deployment is anonymous.
  const anonymousMode = api.config.project.anonymousMode;

  // copy the completion code through the browser's clipboard
  const clipboard = useClipboard({ source: completionCode });
  async function copy() {
    await clipboard.copy(completionCode);
    api.log.debug(`code copied to clipboard ${completionCode}`);
  }

  const service = computed(() => api.getRecruitmentService());
  // CloudResearch and Mechanical Turk both take the code through their own form.
  const copiesCode = computed(() => service.value == "cloudresearch" || service.value == "mturk");
</script>

<template>
  <div class="space-y-6 select-none" data-smile="thanks">
    <h1 class="text-2xl font-semibold">
      <UIcon name="i-lucide-square-check" class="size-8" />
    </h1>

    <div class="mx-auto w-3/5 space-y-4" v-if="service == 'prolific'" data-smile="prolific">
      <h1 class="text-2xl font-semibold">Thanks, let's begin the payment process!</h1>
      <p class="pb-5 text-left">
        Please click the button below to begin the process of payment. This will notify Prolific you
        successfully completed the task. Your work will be approved within several hours and any
        performance related bonuses will be assigned at that time. We really appreciate your time.
      </p>
      <USeparator />
      <UButton
        :to="`https://app.prolific.co/submissions/complete?cc=${completionCode}`"
        external
        color="info"
        icon="i-lucide-arrow-right"
        label="Submit my work to Prolific"
        trailing
        data-smile="prolific-submit" />
    </div>
    <div class="mx-auto w-3/5 space-y-4" v-if="copiesCode" data-smile="copy-code">
      <h1 class="text-2xl font-semibold">Thanks, let's begin the payment process!</h1>
      <p class="pb-5 text-left" v-if="service == 'cloudresearch'">
        Please copy the code displayed below (or click the button) and paste it into the Mechanical
        Turk window to begin the process of payment. Your work will be approved within several hours
        and any performance related bonuses will be assigned at that time. We really appreciate your
        time.
      </p>
      <p class="pb-5 text-left" v-else>
        Please verify the code displayed below is visible in the form on the Mechanical Turk
        website. If it is not click the button to copy it to your clipboard and paste it into the
        Mechanical Turk window to begin the process of payment. Your work will be approved within
        several hours and any performance related bonuses will be assigned at that time. We really
        appreciate your time.
      </p>
      <USeparator />
      <h1 class="text-lg font-semibold">Unique completion code:</h1>
      <div class="flex items-center justify-center gap-5">
        <UBadge color="neutral" variant="outline" size="xl" class="font-mono" data-smile="code">
          {{ completionCode }}
        </UBadge>
        <UButton
          id="copy_code"
          color="info"
          icon="i-lucide-clipboard"
          label="Copy Code"
          trailing
          data-smile="copy"
          @click="copy()" />
      </div>
    </div>
    <div class="mx-auto w-3/5 space-y-4" v-if="service == 'citizensci'" data-smile="citizensci">
      <h1 class="text-2xl font-semibold">Thanks, let's begin the payment process!</h1>
      <p class="pb-5 text-left">This still needs to be implemented</p>
      <USeparator />
      <UButton
        :to="!anonymousMode ? 'http://gureckislab.org' : 'http://google.com'"
        external
        color="info"
        icon="i-lucide-arrow-right"
        label="Submit my work"
        trailing
        data-smile="citizensci-submit" />
    </div>
    <div class="mx-auto w-3/5 space-y-4" v-if="service == 'web'" data-smile="web">
      <h1 class="text-2xl font-semibold">Thanks for your contribution to science!</h1>
      <p>
        Your data have been successfully recorded and you can close this window or navigate to
        another page.
      </p>
    </div>
  </div>
</template>
