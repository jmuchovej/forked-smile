<script setup>
  import { reactive } from "vue";

  // import and initialize smile API
  const api = useAPI();
  // get access to the global store
  const emit = defineEmits(["submitWithdraw"]);
  const props = defineProps({
    // Shown in the email field so a recruited participant need not type it.
    prefillEmail: { type: String, default: "" },
  });
  const open = defineModel("open", { type: Boolean, default: false });

  // The reasons a participant can pick; the chosen strings are what gets recorded.
  const REASONS = [
    "I couldn't adjust the size of my browser to make everything visible",
    "This task is too hard.",
    "This task is too time consuming.",
    "This task is boring.",
    "I do not understand what I am supposed to do.",
    "I am uncomfortable answering the questions.",
    "The content of the task is upsetting to me.",
    "I am having technical issues.",
  ];

  const forminfo = reactive({
    reason_select: [],
    reason_comments: "",
    email: props.prefillEmail,
  });

  function withdraw() {
    api.setWithdrawn(forminfo); // set withdraw data fields
    api.saveData(true); // force a data save
    emit("submitWithdraw");
  }
</script>

<template>
  <UModal v-model:open="open" title="Withdraw from study" data-smile="withdraw-modal">
    <template #body>
      <p class="text-left">
        <b>
          You are free to withdraw from this study at any time. Withdrawing from the study may
          affect the total amount of your compensation. Please complete the following form to
          complete your withdraw. We will follow up with you about partial compensation. You do not
          have to answer any particular question but we appreciate understanding the reasons for
          your withdraw.
        </b>
      </p>
      <div class="mt-4 space-y-4 text-left">
        <UFormField
          label="Why are you withdrawing from the study? (Optional)"
          help="Select all that apply.">
          <UCheckboxGroup v-model="forminfo.reason_select" :items="REASONS" data-smile="reasons" />
        </UFormField>
        <UFormField
          label="Additional comments. (Optional)"
          help="Please let us know any additional information you would like to share.">
          <UTextarea
            v-model="forminfo.reason_comments"
            :rows="5"
            placeholder="Enter your comments here."
            class="w-full"
            data-smile="comments" />
        </UFormField>
        <UFormField
          label="Contact email. (Optional)"
          help="Please enter your email address so we can follow up with you.  This is optional and we otherwise will try to figure out how to reach you.  However, this can help avoid any potential problems.  Feel free to use an anonymized email like your Prolific contact email, Hide my email (Apple), or create a free alias on SimpleLogin.  We will not associate this email with your data nor use it for any purpose other than contacting you to resolve the issue.">
          <UInput
            v-model="forminfo.email"
            type="email"
            placeholder="participant@gmail.com"
            class="w-full"
            data-smile="email" />
        </UFormField>
      </div>
    </template>
    <template #footer>
      <div class="flex w-full justify-end gap-3">
        <UButton
          id="nevermind"
          label="Nevermind, take me back to the study!"
          color="neutral"
          variant="outline"
          data-smile="nevermind"
          @click="open = false" />
        <UButton
          id="finish"
          label="Withdraw"
          color="error"
          data-smile="withdraw"
          @click="withdraw()" />
      </div>
    </template>
  </UModal>
</template>
