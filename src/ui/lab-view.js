import { getPlot } from "./charts.js";
import { el } from "./dom.js";
import {
  explanationFor,
  predictionHelp,
  renderActivitySection,
  renderAssessment,
  renderControlsPanel,
  renderMetrics,
  renderPredictionComparison,
} from "./lab-parts.js";
import { ensureControls } from "./state.js";
import { runSimulationModel } from "../domain/model.js";

/** @typedef {import("../data/simulations.js").SimulationDefinition} SimulationDefinition */
/** @typedef {import("../domain/progress.js").ProgressData} ProgressData */
/** @typedef {import("./state.js").AppState} AppState */
/** @typedef {ReturnType<typeof runSimulationModel>} SimulationResult */

/** @param {SimulationDefinition} simulation */
function renderLabHeading(simulation) {
  return el("div", { className: "lab-heading" }, [
    el("div", {}, [
      el("div", { className: "breadcrumb" }, [
        `PHYSICS / ${simulation.topic.toUpperCase()}`,
      ]),
      el("h1", { id: "lab-title", tabindex: "-1" }, [simulation.title]),
      el("p", {}, [simulation.description]),
    ]),
    el("span", { className: "difficulty-chip" }, [
      `${simulation.difficulty} · ${simulation.duration}`,
    ]),
  ]);
}

/** @returns {HTMLElement} */
function renderResultsHeading() {
  return el("div", { className: "panel-heading results-heading" }, [
    el("div", {}, [
      el("span", { className: "panel-kicker" }, ["LIVE MODEL"]),
      el("h2", { id: "results-title" }, ["See what changes"]),
    ]),
    el("span", { className: "model-tag" }, ["CALCULATED · NOT AI-GENERATED"]),
  ]);
}

/** @param {SimulationDefinition} simulation @param {SimulationResult} result */
function renderVisualization(simulation, result) {
  const label =
    simulation.id === "projectile"
      ? "TRAJECTORY · m · s"
      : simulation.id === "forces"
        ? "FORCE + VELOCITY · N · kg · m/s"
        : "PENDULUM · s · °";
  return el("div", { className: "visualization-frame" }, [
    el("div", { className: "visualization-topline" }, [label]),
    el("div", { id: "visualization" }, [getPlot(simulation, result)]),
  ]);
}

/** @param {SimulationDefinition} simulation @param {SimulationResult} result */
function renderExplanation(simulation, result) {
  return el("div", { className: "explanation-card" }, [
    el("span", { className: "explanation-mark", "aria-hidden": "true" }, ["i"]),
    el("div", {}, [
      el("strong", {}, ["Why that happens"]),
      el("p", { id: "explanation-copy" }, [explanationFor(simulation, result)]),
    ]),
  ]);
}

/** @param {SimulationDefinition} simulation @returns {HTMLElement} */
function renderMisconception(simulation) {
  return el("aside", { className: "misconception-callout" }, [
    el("strong", {}, ["A common misconception"]),
    el("p", {}, [simulation.misconception]),
  ]);
}

/** @param {SimulationDefinition} simulation @param {SimulationResult} result @param {AppState} state @param {Record<string, number>} values */
function renderPredictionResult(simulation, result, state, values) {
  const prediction = state.predictions[simulation.id];
  const content = state.runCounts[simulation.id]
    ? renderPredictionComparison(simulation, result, prediction, values)
    : "";
  return el(
    "div",
    { className: "prediction-result", id: "prediction-result" },
    [content],
  );
}

/** @param {SimulationDefinition} simulation @param {SimulationResult} result @param {AppState} state @param {Record<string, number>} values */
function renderResultsPanel(simulation, result, state, values) {
  return el(
    "section",
    { className: "results-panel", "aria-labelledby": "results-title" },
    [
      renderResultsHeading(),
      renderVisualization(simulation, result),
      el(
        "div",
        { className: "metrics-grid", id: "result-metrics" },
        renderMetrics(simulation, result),
      ),
      renderExplanation(simulation, result),
      renderMisconception(simulation),
      el("p", { className: "model-assumption" }, [simulation.modelNote]),
      renderPredictionResult(simulation, result, state, values),
    ],
  );
}

/** @param {SimulationDefinition} simulation @param {AppState} state @param {Record<string, number>} values @param {SimulationResult} result */
function renderWorkspace(simulation, state, values, result) {
  return el("div", { className: "workspace-grid" }, [
    renderControlsPanel(simulation, state, values),
    renderResultsPanel(simulation, result, state, values),
  ]);
}

/** @param {SimulationDefinition} simulation @param {AppState} state @param {ProgressData} progress @returns {HTMLElement} */
export function renderLabPage(simulation, state, progress) {
  const values = ensureControls(simulation, state);
  const result = runSimulationModel(simulation, values);
  const next = `#lab/${simulation.id === "projectile" ? "forces" : simulation.id === "forces" ? "pendulum" : "projectile"}`;
  return el(
    "section",
    { className: "lab-page", "aria-labelledby": "lab-title" },
    [
      el("a", { className: "back-link", href: "#library" }, [
        "← All experiments",
      ]),
      renderLabHeading(simulation),
      el("div", { className: "objective-banner" }, [
        el("span", { className: "objective-icon", "aria-hidden": "true" }, [
          "◎",
        ]),
        el("div", {}, [
          el("span", { className: "panel-kicker" }, ["TODAY’S LEARNING GOAL"]),
          el("p", {}, [simulation.objective]),
        ]),
      ]),
      renderWorkspace(simulation, state, values, result),
      renderActivitySection(simulation, state, progress),
      renderAssessment(simulation, state, progress),
      el("div", { className: "lab-bottom-nav" }, [
        el("a", { href: "#library" }, ["← Back to concepts"]),
        el("a", { href: next }, ["Next experiment →"]),
      ]),
    ],
  );
}

/** @param {SimulationDefinition} simulation @param {AppState} state @returns {void} */
export function refreshLabResults(simulation, state) {
  const values = ensureControls(simulation, state);
  const result = runSimulationModel(simulation, values);
  const plot = document.querySelector("#visualization");
  const metrics = document.querySelector("#result-metrics");
  const explanation = document.querySelector("#explanation-copy");
  const comparison = document.querySelector("#prediction-result");
  const feedback = document.querySelector("#prediction-feedback");
  if (plot) plot.replaceChildren(getPlot(simulation, result));
  if (metrics) metrics.replaceChildren(...renderMetrics(simulation, result));
  if (explanation) explanation.textContent = explanationFor(simulation, result);
  if (comparison && state.runCounts[simulation.id])
    comparison.replaceChildren(
      renderPredictionComparison(
        simulation,
        result,
        state.predictions[simulation.id],
        values,
      ),
    );
  if (feedback)
    feedback.textContent = predictionHelp(
      simulation,
      state.predictions[simulation.id],
      values,
    );
}
