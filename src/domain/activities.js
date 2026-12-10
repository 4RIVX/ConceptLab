export function predictionMatchesInputs(prediction, values) {
  return Boolean(
    prediction?.inputs
    && values
    && Object.entries(prediction.inputs).every(([key, value]) => values[key] === value)
  );
}

export function recordActivityRun(simulation, observations, values, result, prediction) {
  const updated = { ...observations };

  for (const checkpoint of simulation.activity.checkpoints ?? []) {
    const matches = Object.entries(checkpoint.inputs).every(([key, expected]) => values[key] === expected);
    const predictionSatisfied = !checkpoint.requiresPrediction || predictionMatchesInputs(prediction, values);
    if (matches && predictionSatisfied) {
      updated[checkpoint.id] = {
        groupValue: checkpoint.groupKey ? values[checkpoint.groupKey] : null,
        resultValue: result[simulation.prediction.key]
      };
    }
  }

  return updated;
}

export function getActivityReadiness(simulation, observations = {}) {
  const checkpoints = simulation.activity.checkpoints ?? [];
  const missing = checkpoints.filter((checkpoint) => !observations[checkpoint.id]);
  if (missing.length) {
    const predictionCheckpoint = missing.find((checkpoint) => checkpoint.requiresPrediction);
    if (predictionCheckpoint) {
      return { ready: false, message: `Save a prediction for the ${predictionCheckpoint.predictionLabel ?? "guided setup"}, then run that experiment.` };
    }
    return { ready: false, message: "Run each guided setup to unlock activity completion." };
  }

  const groupedCheckpoints = checkpoints.filter((checkpoint) => checkpoint.groupKey);
  if (groupedCheckpoints.some((checkpoint) => observations[checkpoint.id].groupValue !== observations[groupedCheckpoints[0].id].groupValue)) {
    const label = groupedCheckpoints[0].groupLabel ?? "the selected variable";
    return { ready: false, message: `Keep ${label} the same across all comparison runs.` };
  }

  return { ready: true, message: "All guided runs are recorded. Review what changed, then complete the activity." };
}