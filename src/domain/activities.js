/** @typedef {import("../data/simulations.js").SimulationDefinition} SimulationDefinition */
/** @typedef {Record<string, number>} InputValues */
/** @typedef {{ value: number, inputs: InputValues } | null | undefined} Prediction */
/** @typedef {Record<string, { groupValue: number | null, resultValue: number }>} ActivityObservations */

/**
 * Checks whether a saved prediction belongs to the current control values.
 * @param {Prediction} prediction - Saved prediction, if present.
 * @param {InputValues} values - Current simulation inputs.
 * @returns {boolean} Whether all saved inputs match exactly.
 */
export function predictionMatchesInputs(prediction, values) {
  return Boolean(
    prediction?.inputs &&
    values &&
    Object.entries(prediction.inputs).every(
      ([key, value]) => values[key] === value,
    ),
  );
}

/**
 * Records a run only when it satisfies a configured guided checkpoint.
 * @param {{ simulation: SimulationDefinition, observations: ActivityObservations, values: InputValues, result: Record<string, number>, prediction?: Prediction }} run - Current simulation state and result.
 * @returns {ActivityObservations} A copy of the updated checkpoint observations.
 */
export function recordActivityRun({
  simulation,
  observations,
  values,
  result,
  prediction,
}) {
  const updated = { ...observations };

  for (const checkpoint of simulation.activity.checkpoints ?? []) {
    const matches = Object.entries(checkpoint.inputs).every(
      ([key, expected]) => values[key] === expected,
    );
    const predictionSatisfied =
      !checkpoint.requiresPrediction ||
      predictionMatchesInputs(prediction, values);
    if (matches && predictionSatisfied) {
      updated[checkpoint.id] = {
        groupValue: checkpoint.groupKey ? values[checkpoint.groupKey] : null,
        resultValue: result[simulation.prediction.key],
      };
    }
  }

  return updated;
}

/**
 * Explains whether all required guided checkpoints are complete and comparable.
 * @param {SimulationDefinition} simulation - The selected lab definition.
 * @param {ActivityObservations} [observations={}] - Completed checkpoint records.
 * @returns {{ ready: boolean, message: string }} Completion state and learner guidance.
 */
export function getActivityReadiness(simulation, observations = {}) {
  const checkpoints = simulation.activity.checkpoints ?? [];
  const missingMessage = getMissingCheckpointMessage(checkpoints, observations);
  if (missingMessage) return { ready: false, message: missingMessage };
  const groupMessage = getCheckpointGroupMessage(checkpoints, observations);
  if (groupMessage) return { ready: false, message: groupMessage };
  return {
    ready: true,
    message:
      "All guided runs are recorded. Review what changed, then complete the activity.",
  };
}

/** @param {import("../data/simulations.js").ActivityCheckpoint[]} checkpoints @param {ActivityObservations} observations @returns {string | null} */
function getMissingCheckpointMessage(checkpoints, observations) {
  const missing = checkpoints.filter(
    (checkpoint) => !observations[checkpoint.id],
  );
  if (!missing.length) return null;
  const predictionCheckpoint = missing.find(
    (checkpoint) => checkpoint.requiresPrediction,
  );
  return predictionCheckpoint
    ? `Save a prediction for the ${predictionCheckpoint.predictionLabel ?? "guided setup"}, then run that experiment.`
    : "Run each guided setup to unlock activity completion.";
}

/** @param {import("../data/simulations.js").ActivityCheckpoint[]} checkpoints @param {ActivityObservations} observations @returns {string | null} */
function getCheckpointGroupMessage(checkpoints, observations) {
  const grouped = checkpoints.filter((checkpoint) => checkpoint.groupKey);
  if (!hasDifferentGroupValues(grouped, observations)) return null;
  const label = grouped[0].groupLabel ?? "the selected variable";
  return `Keep ${label} the same across all comparison runs.`;
}

/** @param {import("../data/simulations.js").ActivityCheckpoint[]} checkpoints @param {ActivityObservations} observations @returns {boolean} */
function hasDifferentGroupValues(checkpoints, observations) {
  if (!checkpoints.length) return false;
  const expected = observations[checkpoints[0].id].groupValue;
  return checkpoints.some(
    (checkpoint) => observations[checkpoint.id].groupValue !== expected,
  );
}
