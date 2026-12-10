import { getSimulation } from "../data/simulations.js";
import {
  getActivityReadiness,
  recordActivityRun,
} from "../domain/activities.js";
import {
  completeActivity,
  emptyProgress,
  recordQuiz,
  recordRun,
} from "../domain/progress.js";
import { runSimulationModel } from "../domain/model.js";
import { isSteppedValueInRange } from "../domain/validation.js";
import { getPredictionValue } from "./lab-parts.js";
import { refreshLabResults } from "./lab-view.js";
import { gradeQuiz } from "./quiz.js";
import { resolveRoute } from "./router.js";
import { formatNumber } from "./dom.js";
import {
  advanceTour,
  clearSessionState,
  ensureControls,
  saveProgress,
  skipTour,
} from "./state.js";
import { handleChange, handleInput } from "./input-events.js";
import { downloadProgress } from "./progress-actions.js";

/** @typedef {import("./state.js").AppState} AppState */
/** @typedef {import("../domain/progress.js").ProgressData} ProgressData */
/** @typedef {{ app: HTMLElement, state: AppState, progress: ProgressData, render: (focusHeading?: boolean) => void }} EventContext */
/** @typedef {(context: EventContext, simulation: import("../data/simulations.js").SimulationDefinition | null) => void} ActionHandler */

/** @param {EventContext} context @returns {void} */
export function bindEvents(context) {
  document.addEventListener("input", (event) => handleInput(event, context));
  document.addEventListener("change", (event) => handleChange(event, context));
  document.addEventListener("submit", (event) => handleSubmit(event, context));
  document.addEventListener("click", (event) => handleClick(event, context));
}

/** @param {Event} event @param {EventContext} context */
function handleSubmit(event, context) {
  if (
    !(event.target instanceof HTMLFormElement) ||
    event.target.id !== "quiz-form"
  )
    return;
  event.preventDefault();
  const simulation = getSimulation(event.target.dataset.quizSimulation);
  if (!simulation) return;
  const selected = context.state.selectedAnswers[simulation.id] ?? {};
  const result = gradeQuiz(simulation, selected);
  if (!result)
    return setQuizError("Choose an answer for each question before checking.");
  context.state.quizResults[simulation.id] = result;
  Object.assign(
    context.progress,
    recordQuiz(context.progress, simulation.id, result.correct, result.total),
  );
  saveProgress(context.progress, context.state);
  context.render();
  focusElement('[data-focus-key="retry-quiz"]');
}

/** @param {string} message */
function setQuizError(message) {
  const error = document.querySelector("#quiz-error");
  if (error) error.textContent = message;
}

/** @param {Event} event @param {EventContext} context */
function handleClick(event, context) {
  if (!(event.target instanceof Element)) return;
  const actionElement = event.target.closest("[data-action]");
  if (!actionElement) return;
  const action = actionElement.getAttribute("data-action");
  if (!action) return;
  const route = resolveRoute(window.location.hash);
  const simulation =
    route.page === "lab" ? getSimulation(route.identifier) : null;
  const handler = ACTIONS.get(action);
  handler?.(context, simulation);
}

/** @param {EventContext} context @param {import("../data/simulations.js").SimulationDefinition | null} simulation */
function savePrediction(context, simulation) {
  if (!simulation) return;
  const input = document.querySelector("#prediction-input");
  if (!(input instanceof HTMLInputElement)) return;
  const value = input.value.trim() ? Number(input.value) : Number.NaN;
  if (
    !isSteppedValueInRange(
      value,
      0,
      simulation.prediction.max,
      simulation.prediction.step,
    )
  ) {
    input.setCustomValidity(
      "Enter a valid prediction within the displayed range and step size.",
    );
    input.reportValidity();
    return;
  }
  input.setCustomValidity("");
  context.state.predictions[simulation.id] = {
    value,
    inputs: { ...ensureControls(simulation, context.state) },
  };
  refreshLabResults(simulation, context.state);
}

/** @param {EventContext} context @param {import("../data/simulations.js").SimulationDefinition | null} simulation */
function runExperiment(context, simulation) {
  if (!simulation) return;
  const values = ensureControls(simulation, context.state);
  const result = runSimulationModelForCurrent(simulation, values);
  context.state.runCounts[simulation.id] =
    (context.state.runCounts[simulation.id] ?? 0) + 1;
  Object.assign(context.progress, recordRun(context.progress, simulation.id));
  context.state.activityObservations[simulation.id] = recordActivityRun({
    simulation,
    observations: context.state.activityObservations[simulation.id] ?? {},
    values,
    result: {
      [simulation.prediction.key]: getPredictionValue(simulation, result),
    },
    prediction: context.state.predictions[simulation.id],
  });
  saveProgress(context.progress, context.state);
  refreshLabResults(simulation, context.state);
  updateActivityState(simulation, context);
  const feedback = document.querySelector("#run-feedback");
  if (feedback)
    feedback.textContent = `Experiment ${context.state.runCounts[simulation.id]} recorded. Your values are calculated from the model above.`;
}

/** @param {import("../data/simulations.js").SimulationDefinition} simulation @param {Record<string, number>} values */
function runSimulationModelForCurrent(simulation, values) {
  return runSimulationModel(simulation, values);
}

/** @param {import("../data/simulations.js").SimulationDefinition} simulation @param {EventContext} context */
function updateActivityState(simulation, context) {
  const observations = context.state.activityObservations[simulation.id] ?? {};
  const readiness = getActivityReadiness(simulation, observations);
  const completed = context.progress.completedActivities.includes(
    simulation.id,
  );
  const button = document.querySelector('[data-action="complete-activity"]');
  if (button instanceof HTMLButtonElement) {
    button.disabled = completed || !readiness.ready;
    button.textContent = completed
      ? "Activity completed ✓"
      : readiness.ready
        ? "Mark activity complete →"
        : "Run guided steps to unlock";
  }
  const feedback = document.querySelector("#activity-feedback");
  if (feedback && !completed) feedback.textContent = readiness.message;
  updateCheckpointLabels(simulation, observations);
}

/** @param {import("../data/simulations.js").SimulationDefinition} simulation @param {Record<string, { groupValue: number | null, resultValue: number }>} observations */
function updateCheckpointLabels(simulation, observations) {
  for (const checkpoint of simulation.activity.checkpoints) {
    const target = document.querySelector(
      `[data-activity-check="${checkpoint.id}"]`,
    );
    const observation = observations[checkpoint.id];
    if (!target) continue;
    target.textContent = observation
      ? `✓ Trial recorded: ${formatNumber(observation.resultValue)} ${simulation.prediction.unit}`
      : checkpoint.requiresPrediction
        ? "○ Save a prediction, then run these settings"
        : "○ Run this setup to record it";
  }
}

/** @param {EventContext} context @param {import("../data/simulations.js").SimulationDefinition | null} simulation */
function resetExperiment(context, simulation) {
  if (!simulation) return;
  delete context.state.controls[simulation.id];
  delete context.state.predictions[simulation.id];
  delete context.state.activityObservations[simulation.id];
  context.render();
  focusElement('[data-focus-key="reset"]');
}

/** @param {EventContext} context @param {import("../data/simulations.js").SimulationDefinition | null} simulation */
function markActivityComplete(context, simulation) {
  if (
    !simulation ||
    context.progress.completedActivities.includes(simulation.id)
  )
    return;
  const observations = context.state.activityObservations[simulation.id] ?? {};
  if (!getActivityReadiness(simulation, observations).ready) return;
  Object.assign(
    context.progress,
    completeActivity(context.progress, simulation.id),
  );
  saveProgress(context.progress, context.state);
  context.render();
  focusElement('[data-focus-key="complete"]');
}

/** @param {EventContext} context @param {import("../data/simulations.js").SimulationDefinition | null} simulation */
function retryQuiz(context, simulation) {
  if (!simulation) return;
  delete context.state.quizResults[simulation.id];
  context.state.selectedAnswers[simulation.id] = {};
  context.render();
  focusElement("#quiz-title");
}

/** @param {EventContext} context */
function clearProgress(context) {
  if (!window.confirm("Reset all ConceptLab progress saved in this browser?"))
    return;
  Object.assign(context.progress, emptyProgress());
  clearSessionState(context.state);
  saveProgress(context.progress, context.state);
  context.render();
  focusElement('[data-focus-key="clear-progress"]');
}

/** @param {string} selector */
function focusElement(selector) {
  const element = document.querySelector(selector);
  if (element instanceof HTMLElement) element.focus();
}

/** @param {EventContext} context @returns {void} */
function advanceFirstVisitTour(context) {
  advanceTour(context.state);
  context.render();
  focusElement(
    context.state.tourStep < 0 ? "#search-input" : '[data-action="next-tour"]',
  );
}

/** @param {EventContext} context @returns {void} */
function skipFirstVisitTour(context) {
  skipTour(context.state);
  context.render();
  focusElement("#search-input");
}

/** @type {Map<string, ActionHandler>} */
const ACTIONS = new Map([
  ["save-prediction", savePrediction],
  ["run", runExperiment],
  ["reset", resetExperiment],
  ["complete-activity", markActivityComplete],
  ["retry-quiz", retryQuiz],
  ["clear-progress", (context) => clearProgress(context)],
  ["export-progress", (context) => downloadProgress(context.progress)],
  ["next-tour", (context) => advanceFirstVisitTour(context)],
  ["skip-tour", (context) => skipFirstVisitTour(context)],
]);
