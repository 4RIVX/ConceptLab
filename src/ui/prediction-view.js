import { formatNumber, el } from "./dom.js";

/** @typedef {import("../data/simulations.js").SimulationDefinition} SimulationDefinition */
/** @typedef {ReturnType<typeof import("../domain/model.js").runSimulationModel>} SimulationResult */
/** @typedef {Extract<SimulationResult, { range: number }>} ProjectileResult */
/** @typedef {Extract<SimulationResult, { force: number }>} NetForceResult */
/** @typedef {Extract<SimulationResult, { period: number }>} PendulumResult */
/** @typedef {{ value: number, inputs: Record<string, number> } | undefined} SavedPrediction */

/** @param {SavedPrediction} prediction @param {Record<string, number>} values @returns {boolean} */
function predictionIsStale(prediction, values) {
  return Boolean(
    prediction &&
    Object.entries(prediction.inputs).some(
      ([key, value]) => values[key] !== value,
    ),
  );
}

/** @param {SimulationDefinition} simulation @param {SavedPrediction} prediction @param {Record<string, number>} values @returns {string} */
export function predictionHelp(simulation, prediction, values) {
  if (!prediction) return "Make an estimate, then compare it with the model.";
  if (predictionIsStale(prediction, values))
    return "Inputs changed after your prediction. Save a new estimate for these settings before comparing.";
  return `Prediction saved: ${formatNumber(prediction.value, 3)} ${simulation.prediction.unit} for these settings. Run the model to compare.`;
}

/** @param {SimulationDefinition} simulation @param {SimulationResult} result @returns {number} */
export function getPredictionValue(simulation, result) {
  if (simulation.id === "projectile")
    return /** @type {ProjectileResult} */ (result).range;
  if (simulation.id === "forces")
    return /** @type {NetForceResult} */ (result).acceleration;
  return /** @type {PendulumResult} */ (result).period;
}

/**
 * Creates prediction/model comparison feedback for the current inputs.
 * @param {SimulationDefinition} simulation - Current lab definition.
 * @param {SimulationResult} result - Current deterministic model output.
 * @param {SavedPrediction} prediction - Learner's saved estimate, if any.
 * @param {Record<string, number>} values - Inputs used to calculate the result.
 * @returns {HTMLElement} Safe comparison feedback.
 */
export function renderPredictionComparison(
  simulation,
  result,
  prediction,
  values,
) {
  if (!prediction)
    return el("span", {}, [
      "Run recorded. Make a prediction next time and compare it with the model.",
    ]);
  if (predictionIsStale(prediction, values))
    return renderChangedInputs(simulation, prediction, values);
  const actual = getPredictionValue(simulation, result);
  const difference = actual - prediction.value;
  const tolerance = Math.max(
    simulation.prediction.step,
    Math.abs(actual) * 0.05,
  );
  const message = comparisonMessage(
    difference,
    tolerance,
    simulation.prediction.unit,
  );
  return el("span", {}, [
    el("strong", {}, [
      `Prediction: ${formatNumber(prediction.value, 3)} ${simulation.prediction.unit} · Model: ${formatNumber(actual)} ${simulation.prediction.unit}`,
    ]),
    el("small", {}, [message]),
  ]);
}

/** @param {SimulationDefinition} simulation @param {NonNullable<SavedPrediction>} prediction @param {Record<string, number>} values @returns {HTMLElement} */
function renderChangedInputs(simulation, prediction, values) {
  const changes = simulation.controls
    .filter((control) => prediction.inputs[control.key] !== values[control.key])
    .map((control) =>
      el("li", {}, [
        `${control.label}: ${formatNumber(prediction.inputs[control.key], 2)} ${control.unit} → ${formatNumber(values[control.key], 2)} ${control.unit}`,
      ]),
    );
  return el("div", { className: "changed-input-comparison" }, [
    el("strong", {}, ["What changed since the saved prediction?"]),
    el("ul", {}, changes),
    el("small", {}, [
      "These settings differ, so this is not a like-for-like estimate. Save a new prediction to compare fairly.",
    ]),
  ]);
}

/** @param {number} difference @param {number} tolerance @param {string} unit @returns {string} */
function comparisonMessage(difference, tolerance, unit) {
  if (Math.abs(difference) <= tolerance)
    return "Your prediction was close — within 5% of the model.";
  const direction = difference > 0 ? "above" : "below";
  return `The model is ${formatNumber(Math.abs(difference))} ${unit} ${direction} your prediction. What variable explains the gap?`;
}
