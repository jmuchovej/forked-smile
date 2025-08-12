<script setup lang="ts">
  import { QUIZ_QUESTIONS } from "../_components/quizQuestions";
</script>

<template>
  <SmileInstructionsQuiz
    :questions="QUIZ_QUESTIONS"
    return-to="/experiment/stroop/instructions/overview"
    data-smile="page-quiz" />
</template>
