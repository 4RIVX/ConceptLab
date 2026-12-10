import { formatNumber, el, html } from "./dom.js";
import { predictionHelp } from "./prediction-view.js";

/** @typedef {import("../data/simulations.js").SimulationDefinition} SimulationDefinition */
/** @typedef {import("../data/simulations.js").SimulationControl} SimulationControl */
/** @typedef {import("./state.js").AppState} AppState */

/** @param {SimulationDefinition} simulation @param {SimulationControl} control @param {string} id @param {number} value */
function renderRange(simulation, control, id, value) {
  return el("input", {
    id: `${id}-range`,
    type: "range",
    min: control.min,
    max: control.max,
    step: control.step,
    value,
    "data-control": control.key,
    "data-simulation": simulation.id,
    "aria-labelledby": `${id}-label`,
    "aria-describedby": `${id}-error`,
    "aria-valuetext": `${formatNumber(value, 2)} ${control.unit}`,
  });
}

/** @param {SimulationDefinition} simulation @param {SimulationControl} control @param {string} id @param {number} value */
function renderNumberInput(simulation, control, id, value) {
  return el("input", {
    className: "number-input",
    "aria-label": `${control.label} numeric value`,
    "aria-describedby": `${id}-error`,
    type: "number",
    min: control.min,
    max: control.max,
    step: control.step,
    value,
    "data-control-number": control.key,
    "data-simulation": simulation.id,
  });
}

/** @param {SimulationDefinition} simulation @param {SimulationControl} control @param {Record<string, number>} values */
function renderControl(simulation, control, values) {
  const value = values[control.key];
  const id = `${simulation.id}-${control.key}`;
  const label = el("label", { for: `${id}-range`, id: `${id}-label` }, [
    el("span", {}, [html`${control.label}`]),
    el(
      "span",
      { className: "control-current", "data-value-for": control.key },
      [`${formatNumber(value, 2)} ${control.unit}`],
    ),
  ]);
  const scale = el("div", { className: "control-scale" }, [
    el("span", {}, [`${control.min} ${control.unit}`]),
    renderNumberInput(simulation, control, id, value),
    el("span", {}, [`${control.max} ${control.unit}`]),
  ]);
  return el("div", { className: "control-row" }, [
    label,
    renderRange(simulation, control, id, value),
    scale,
    el("p", {
      className: "field-error",
      id: `${id}-error`,
      "data-error-for": control.key,
      "aria-live": "polite",
    }),
  ]);
}

/** @param {SimulationDefinition} simulation @param {Record<string, number>} values */
function renderControlList(simulation, values) {
  return el(
    "div",
    { className: "control-list" },
    simulation.controls.map((control) =>
      renderControl(simulation, control, values),
    ),
  );
}

/** @param {SimulationDefinition} simulation @param {{ value: number, inputs: Record<string, number> } | undefined} prediction */
function renderPredictionInput(simulation, prediction) {
  return el("input", {
    id: "prediction-input",
    type: "number",
    min: 0,
    max: simulation.prediction.max,
    step: simulation.prediction.step,
    placeholder: "Your estimate",
    value: prediction ? formatNumber(prediction.value, 3) : "",
    "aria-describedby": "prediction-feedback",
  });
}

/** @returns {HTMLElement} */
function renderSavePredictionButton() {
  return el(
    "button",
    {
      className: "icon-button",
      type: "button",
      "data-action": "save-prediction",
      "aria-label": "Save your prediction",
    },
    ["↵"],
  );
}

/** @param {SimulationDefinition} simulation @param {AppState} state @param {Record<string, number>} values */
function renderPredictionBox(simulation, state, values) {
  const prediction = state.predictions[simulation.id];
  return el("div", { className: "prediction-box" }, [
    el("span", { className: "panel-kicker" }, ["BEFORE YOU RUN IT"]),
    el("label", { for: "prediction-input" }, [
      `Predict ${simulation.prediction.label.toLowerCase()}`,
    ]),
    el("div", { className: "prediction-entry" }, [
      renderPredictionInput(simulation, prediction),
      el("span", {}, [simulation.prediction.unit]),
      renderSavePredictionButton(),
    ]),
    el(
      "p",
      {
        className: "prediction-help",
        id: "prediction-feedback",
        role: "status",
      },
      [predictionHelp(simulation, prediction, values)],
    ),
  ]);
}

/** @returns {HTMLElement} */
function renderControlActions() {
  return el("div", { className: "control-actions" }, [
    el(
      "button",
      {
        className: "button button-primary button-wide",
        type: "button",
        "data-action": "run",
        "data-focus-key": "run",
      },
      ["Run experiment →"],
    ),
    el(
      "button",
      {
        className: "text-button",
        type: "button",
        "data-action": "reset",
        "data-focus-key": "reset",
      },
      ["Reset inputs"],
    ),
  ]);
}

/** @param {SimulationDefinition} simulation @param {AppState} state @param {Record<string, number>} values @returns {HTMLElement} */
export function renderControlsPanel(simulation, state, values) {
  const badge = el("span", { className: "live-badge" }, ["Live"]);
  const heading = el("div", { className: "panel-heading" }, [
    el("div", {}, [
      el("span", { className: "panel-kicker" }, ["EXPERIMENT SETUP"]),
      el("h2", { id: "controls-title" }, ["Change a variable"]),
    ]),
    badge,
  ]);
  const runText = state.runCounts[simulation.id]
    ? `Experiment run ${state.runCounts[simulation.id]} this visit.`
    : "Ready when you are.";
  return el(
    "aside",
    { className: "controls-panel", "aria-labelledby": "controls-title" },
    [
      heading,
      el("p", { className: "panel-description" }, [
        "Adjust the controls. Your results update as you explore.",
      ]),
      renderControlList(simulation, values),
      renderPredictionBox(simulation, state, values),
      renderControlActions(),
      el(
        "p",
        { className: "run-feedback", id: "run-feedback", role: "status" },
        [runText],
      ),
    ],
  );
}
