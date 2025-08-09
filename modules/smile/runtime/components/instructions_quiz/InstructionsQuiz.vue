<script setup>
  import { computed } from "vue";

  const api = useViewAPI();

  // read in props
  const props = defineProps({
    questions: {
      type: Object,
      required: true,
    },
    returnTo: {
      type: String,
      required: false,
      default: "instructions",
    },
    randomizeQandA: {
      type: Boolean,
      required: false,
      default: true,
    },
  });
  let qs = props.questions;

  function init() {
    // randomize questions and add to stepper
    qs = props.randomizeQandA ? getRandomizedQuestions() : props.questions;

    const sections = api.steps.append([{ id: "pages" }, { id: "feedback" }]);

    sections[0].append(qs);

    sections[1].append([{ id: "success" }, { id: "retry" }]); // add to additional pages

    if (!api.persist.isDefined("attempts")) {
      api.persist.attempts = 1;
    }
  }

  function getRandomizedQuestions() {
    api.randomSeed(); // randomize seed
    return props.questions.map((page) => ({
      ...page,
      questions: api.shuffle(
        page.questions.map((q) => ({
          ...q,
          answers: api.shuffle(q.answers),
        })),
      ),
    }));
  }

  function autofill() {
    // Helper function to recursively find and update questions in states
    function updateQuestionsInState(state) {
      // Check if this state has questions
      if (state.data?.questions && Array.isArray(state.data.questions)) {
        state.data.questions = state.data.questions.map((question) => ({
          ...question,
          answer: question.multiSelect ? question.correctAnswer : question.correctAnswer[0],
        }));
      }

      // Recursively check all child states
      state._states.forEach(updateQuestionsInState);
    }

    // Start from root state and traverse all states
    updateQuestionsInState(api.steps);
  }

  api.setAutofill(autofill);

  const quizCorrect = computed(() => {
    // Get all questions from all pages using queryStepData with a path filter
    const allQuestions = api.queryStepData("pages*").flatMap((page) => page.questions || []);

    return allQuestions.every((question) => {
      if (Array.isArray(question.correctAnswer)) {
        // For multiselect, check if arrays have same values regardless of order
        const selectedAnswers = Array.isArray(question.answer)
          ? question.answer
          : [question.answer];
        return (
          question.correctAnswer.length === selectedAnswers.length &&
          question.correctAnswer.every((answer) => selectedAnswers.includes(answer))
        );
      }
      // For single select, keep existing behavior
      return question.answer === question.correctAnswer[0];
    });
  });

  const currentPageComplete = computed(() => {
    if (!api.stepData?.questions || !Array.isArray(api.stepData.questions)) {
      return false;
    }
    return api.stepData.questions.every((question) => {
      if ("answer" in question) {
        // For multiselect, ensure at least one option is selected
        if (question.multiSelect) {
          return Array.isArray(question.answer) && question.answer.length > 0;
        }
        return true;
      }
      return false;
    });
  });

  function submitQuiz() {
    api.recordData({
      phase: "INSTRUCTIONS_QUIZ",
      questions: api.queryStepData("pages*"), // Update to use randomized questions
      persist: api.persist,
    });
    if (quizCorrect.value) {
      api.goToStep("feedback/success");
    } else {
      api.goToStep("feedback/retry");
    }
  }

  function returnInstructions() {
    api.goFirstStep(); // reset the quiz
    api.clear(); // don't remember across reloads
    api.persist.attempts = api.persist.attempts + 1; // increment attempts
    navigateTo(props.returnTo); // go back to instructions
  }

  function finish() {
    api.goNextView();
  }

  init();
</script>

<template>
  <div class="select-none" data-smile="quiz">
    <div class="mx-auto w-full text-left">
      <!-- Replace the two quiz page sections with this single dynamic one -->
      <div
        class="space-y-6"
        v-if="api.stepIndex < qs.length && /^pages\/pg\d+$/.test(api.pathString)"
        data-smile="quiz-page">
        <div class="space-y-2">
          <h3 class="text-2xl font-bold">
            <UIcon name="i-lucide-square-check" class="align-text-bottom" />&nbsp;Did we explain
            things clearly?
          </h3>
          <p class="text-base">
            Using the information provided in the previous pages, please select the correct answer
            for each question. Do your best! If anything is unclear you can review the instructions
            again after you submit your response.
          </p>
        </div>
        <div class="grid grid-cols-[1fr_2fr] gap-6">
          <div>
            <div class="space-y-1">
              <h3 class="text-base font-bold">Test your understanding</h3>
              <p class="text-base">You must answer all the questions in order to move on.</p>
            </div>
          </div>
          <div>
            <UCard>
              <div
                v-for="(question, index) in api.stepData.questions"
                :key="question.id"
                class="mb-5"
                data-smile="question">
                <UFormField :label="question.question" :name="question.id">
                  <UCheckboxGroup
                    v-if="question.multiSelect"
                    v-model="api.stepData.questions[index].answer"
                    :items="question.answers"
                    data-smile="answers" />
                  <USelect
                    v-else
                    v-model="api.stepData.questions[index].answer"
                    :items="question.answers"
                    placeholder="Select option"
                    class="w-full"
                    data-smile="answers" />
                </UFormField>
              </div>
              <USeparator class="my-4" />
              <div class="flex justify-between">
                <div>
                  <UButton
                    v-if="api.stepIndex >= 1"
                    color="warning"
                    icon="i-lucide-arrow-left"
                    label="Previous page"
                    data-smile="prev"
                    @click="api.goPrevStep()" />
                </div>
                <div>
                  <UButton
                    v-if="currentPageComplete"
                    :color="api.isLastBlockStep() ? 'success' : 'warning'"
                    :icon="api.isLastBlockStep() ? undefined : 'i-lucide-arrow-right'"
                    :label="api.isLastBlockStep() ? 'Submit' : 'Next page'"
                    trailing
                    data-smile="forward"
                    @click="api.isLastBlockStep() ? submitQuiz() : api.goNextStep()" />
                </div>
              </div>
            </UCard>
          </div>
        </div>
      </div>

      <div
        class="space-y-6 text-center"
        v-else-if="api.pathString === 'feedback/success'"
        data-smile="success">
        <div class="space-y-2">
          <h3 class="text-2xl font-bold">
            <UIcon name="i-lucide-square-check" class="align-text-bottom" />&nbsp;Congrats! You
            passed.
          </h3>
          <p class="text-lg">Click here to begin the next phase of the experiment.</p>
        </div>
        <UButton color="warning" label="Let's begin." data-smile="begin" @click="finish" />
      </div>

      <div
        class="space-y-6 text-center"
        v-else-if="api.pathString === 'feedback/retry'"
        data-smile="retry">
        <div class="space-y-2">
          <h3 class="text-2xl font-bold">
            <UIcon name="i-lucide-square-check" class="align-text-bottom" />&nbsp;Sorry! You did not
            get all the answers correct.
          </h3>
          <p class="text-lg">Please re-read the instructions and try again.</p>
        </div>
        <UButton
          color="warning"
          label="Back to Instructions"
          data-smile="retry-action"
          @click="returnInstructions" />
      </div>
    </div>
  </div>
</template>
