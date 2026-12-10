import { getSimulation, SIMULATIONS } from "../data/simulations.js";
import {
  MAX_PROGRESS_IMPORT_BYTES,
  importProgress,
} from "../domain/progress-transfer.js";
import { isSteppedValueInRange } from "../domain/validation.js";
import { formatNumber } from "./dom.js";
import { updateLibraryCards } from "./library-view.js";
import { refreshLabResults } from "./lab-view.js";
import { clearSessionState, ensureControls, saveProgress } from "./state.js";

/** @typedef {import("./state.js").AppState} AppState */
/** @typedef {import("../domain/progress.js").ProgressData} ProgressData */
/** @typedef {{ app: HTMLElement, state: AppState, progress: ProgressData, render: (focusHeading?: boolean) => void }} InputContext */

/** @param {Event} event @param {InputContext} context @returns {void} */
export function handleInput(event, context) {
  if (!(event.target instanceof HTMLInputElement)) return;
  if (event.target.id === "search-input") {
    context.state.search = event.target.value.slice(0, 100);
    updateLibraryCards(
      context.app,
      context.state,
      SIMULATIONS,
      context.progress,
    );
    return;
  }
  if (event.target.matches("[data-control], [data-control-number]"))
    handleControlInput(event.target, context);
}

/** @param {HTMLInputElement} input @param {InputContext} context */
function handleControlInput(input, context) {
  const simulation = getSimulation(input.dataset.simulation);
  const key = input.dataset.control ?? input.dataset.controlNumber;
  const control = simulation?.controls.find((entry) => entry.key === key);
  if (!simulation || !control || !key) return;
  const value = input.value === "" ? Number.NaN : Number(input.value);
  if (!isSteppedValueInRange(value, control.min, control.max, control.step)) {
    showControlError(input, key, control, value);
    return;
  }
  setControlValue({ simulation, key, value, source: input, context });
}

/** @param {HTMLInputElement} input @param {string} key @param {import("../data/simulations.js").SimulationControl} control @param {number} value */
function showControlError(input, key, control, value) {
  const error = document.querySelector(`[data-error-for="${key}"]`);
  const inRange =
    Number.isFinite(value) && value >= control.min && value <= control.max;
  const message = inRange
    ? `Use steps of ${control.step} ${control.unit}, starting at ${control.min}.`
    : `Enter a value from ${control.min} to ${control.max} ${control.unit}.`;
  if (error) error.textContent = message;
  if (input.type === "number") input.setCustomValidity(message);
}

/** @param {{ simulation: import("../data/simulations.js").SimulationDefinition, key: string, value: number, source: HTMLInputElement, context: InputContext }} update */
function setControlValue({ simulation, key, value, source, context }) {
  ensureControls(simulation, context.state)[key] = value;
  syncControlInputs(simulation, key, value, source);
  syncControlLabel(simulation, key, value);
  clearControlError(key);
  refreshLabResults(simulation, context.state);
}

/** @param {import("../data/simulations.js").SimulationDefinition} simulation @param {string} key @param {number} value @param {HTMLInputElement} source */
function syncControlInputs(simulation, key, value, source) {
  const range = document.querySelector(
    `[data-control="${key}"][data-simulation="${simulation.id}"]`,
  );
  const numeric = document.querySelector(
    `[data-control-number="${key}"][data-simulation="${simulation.id}"]`,
  );
  if (range instanceof HTMLInputElement)
    syncInput(
      range,
      source,
      value,
      simulation.controls.find((control) => control.key === key)?.unit ?? "",
    );
  if (numeric instanceof HTMLInputElement)
    syncInput(numeric, source, value, "");
}

/** @param {HTMLInputElement} input @param {HTMLInputElement} source @param {number} value @param {string} unit */
function syncInput(input, source, value, unit) {
  if (input !== source) input.value = String(value);
  if (input.type === "range")
    input.setAttribute("aria-valuetext", `${formatNumber(value, 2)} ${unit}`);
  if (input.type === "number") input.setCustomValidity("");
}

/** @param {import("../data/simulations.js").SimulationDefinition} simulation @param {string} key @param {number} value */
function syncControlLabel(simulation, key, value) {
  const displayed = document.querySelector(`[data-value-for="${key}"]`);
  const unit =
    simulation.controls.find((control) => control.key === key)?.unit ?? "";
  if (displayed) displayed.textContent = `${formatNumber(value, 2)} ${unit}`;
  const range = document.querySelector(`[data-control="${key}"]`);
  if (range instanceof HTMLInputElement)
    range.setAttribute("aria-valuetext", `${formatNumber(value, 2)} ${unit}`);
}

/** @param {string} key */
function clearControlError(key) {
  const error = document.querySelector(`[data-error-for="${key}"]`);
  if (error) error.textContent = "";
}

/** @param {Event} event @param {InputContext} context @returns {void} */
export function handleChange(event, context) {
  if (
    event.target instanceof HTMLInputElement &&
    event.target.id === "progress-import"
  ) {
    importSelectedProgress(event.target, context);
    return;
  }
  if (!(
    event.target instanceof HTMLInputElement ||
    event.target instanceof HTMLSelectElement
  ))
    return;
  if (event.target.id === "difficulty-filter") {
    context.state.difficulty = event.target.value;
    updateLibraryCards(
      context.app,
      context.state,
      SIMULATIONS,
      context.progress,
    );
    return;
  }
  const answer = event.target.closest("[data-answer-simulation]");
  if (answer instanceof HTMLInputElement)
    saveSelectedAnswer(answer, context.state);
}

/** @param {HTMLInputElement} input @param {InputContext} context @returns {void} */
function importSelectedProgress(input, context) {
  const file = input.files?.[0];
  if (file) void readAndImportProgress(file, context);
}

/** @param {File} file @param {InputContext} context @returns {Promise<void>} */
async function readAndImportProgress(file, context) {
  const feedback = document.querySelector("#progress-transfer-feedback");
  try {
    if (file.size > MAX_PROGRESS_IMPORT_BYTES)
      throw new RangeError("Choose a progress file no larger than 10 KB.");
    const imported = importProgress(await file.text());
    if (
      !window.confirm(
        "Replace the progress saved in this browser with this imported notebook?",
      )
    )
      return;
    Object.assign(context.progress, imported);
    clearSessionState(context.state);
    context.state.runCounts = { ...imported.runCounts };
    saveProgress(context.progress, context.state);
    context.render();
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to read this progress file.";
    if (feedback) feedback.textContent = message;
  }
}

/** @param {HTMLInputElement} answer @param {AppState} state */
function saveSelectedAnswer(answer, state) {
  const simulationId = answer.dataset.answerSimulation;
  const questionId = Number(answer.dataset.answerQuestion);
  if (!simulationId || !Number.isInteger(questionId)) return;
  state.selectedAnswers[simulationId] ??= {};
  state.selectedAnswers[simulationId][questionId] = Number(answer.value);
}
