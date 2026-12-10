import { evaluateAnswer } from "../domain/progress.js";
import { el, html } from "./dom.js";

/** @typedef {import("../data/simulations.js").SimulationDefinition} SimulationDefinition */
/** @typedef {{ answers: Array<{ correct: boolean }>, correct: number, total: number }} QuizResult */

/** @param {{ simulation: SimulationDefinition, questionIndex: number, option: string, optionIndex: number, selected: number | undefined }} choice */
function renderOption({
  simulation,
  questionIndex,
  option,
  optionIndex,
  selected,
}) {
  const input = el("input", {
    type: "radio",
    name: `answer-${simulation.id}-${questionIndex}`,
    value: optionIndex,
    "data-answer-simulation": simulation.id,
    "data-answer-question": questionIndex,
    checked: selected === optionIndex,
  });
  return el("label", { className: "quiz-option" }, [
    input,
    el("span", {}, [html`${option}`]),
  ]);
}

/** @param {SimulationDefinition} simulation @param {number} questionIndex @param {Record<number, number>} selected @param {QuizResult | undefined} result */
function renderQuestion(simulation, questionIndex, selected, result) {
  const question = simulation.questions[questionIndex];
  const options = question.options.map((option, optionIndex) =>
    renderOption({
      simulation,
      questionIndex,
      option,
      optionIndex,
      selected: selected[questionIndex],
    }),
  );
  const details = result
    ? el(
        "p",
        {
          className: `answer-explanation ${result.answers[questionIndex].correct ? "answer-correct" : "answer-incorrect"}`,
        },
        [
          el("strong", {}, [
            result.answers[questionIndex].correct
              ? "✓ Correct."
              : "× Review this one.",
          ]),
          ` ${question.explanation}`,
        ],
      )
    : null;
  return el("fieldset", { className: "quiz-question" }, [
    el("legend", {}, [
      el("span", { className: "question-number" }, [`0${questionIndex + 1}`]),
      html`${question.prompt}`,
    ]),
    el("div", { className: "quiz-options" }, options),
    details,
  ]);
}

/** @param {QuizResult | undefined} result */
function renderQuizActions(result) {
  const submit = result
    ? null
    : el(
        "button",
        {
          className: "button button-dark",
          type: "submit",
          "data-focus-key": "quiz-submit",
        },
        ["Check answers →"],
      );
  const retry = result
    ? el(
        "button",
        {
          className: "text-button",
          type: "button",
          "data-action": "retry-quiz",
          "data-focus-key": "retry-quiz",
        },
        ["Try again"],
      )
    : null;
  const summary = result
    ? el("div", { className: "quiz-summary", role: "status" }, [
        `Best attempt: ${result.correct} / ${result.total}`,
      ])
    : null;
  return [summary, submit, retry];
}

/** @param {SimulationDefinition} simulation @param {QuizResult | undefined} result @param {HTMLElement[]} questions */
function renderQuizForm(simulation, result, questions) {
  return el(
    "form",
    { id: "quiz-form", "data-quiz-simulation": simulation.id },
    [
      ...questions,
      ...renderQuizActions(result),
      el("p", { className: "field-error", id: "quiz-error", role: "status" }),
    ],
  );
}

/** @param {SimulationDefinition} simulation @param {QuizResult | undefined} result @param {Record<number, number>} selected @returns {HTMLElement} */
export function renderQuiz(simulation, result, selected = {}) {
  const questions = simulation.questions.map((_, index) =>
    renderQuestion(simulation, index, selected, result),
  );
  return el(
    "section",
    { className: "quiz-panel", "aria-labelledby": "quiz-title" },
    [
      el("div", { className: "panel-kicker" }, ["CHECK YOUR UNDERSTANDING"]),
      el("h2", { id: "quiz-title" }, ["Can you explain it?"]),
      el("p", { className: "quiz-intro" }, [
        "Choose the best answer. You’ll get a reason, not just a mark.",
      ]),
      renderQuizForm(simulation, result, questions),
    ],
  );
}

/** @param {SimulationDefinition} simulation @param {Record<number, number>} selected @returns {{ answers: Array<{ valid: boolean, correct: boolean, explanation: string }>, correct: number, total: number } | null} */
export function gradeQuiz(simulation, selected) {
  if (
    simulation.questions.some((_, index) => !Number.isInteger(selected[index]))
  )
    return null;
  const answers = simulation.questions.map((question, index) =>
    evaluateAnswer(question, selected[index]),
  );
  return {
    answers,
    correct: answers.filter((answer) => answer.correct).length,
    total: answers.length,
  };
}
