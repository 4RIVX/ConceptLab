import { SIMULATIONS } from "../data/simulations.js";

/** @typedef {import("./progress.js").ProgressData} ProgressData */
/** @typedef {import("../data/simulations.js").SimulationDefinition} SimulationDefinition */
/** @typedef {{ simulationId: string, title: string, action: "finish" | "start" | "quiz" | "review", reason: string }} NextStep */

/** @param {ProgressData} progress @param {SimulationDefinition[]} simulations @returns {NextStep | null} */
export function getNextBestStep(progress, simulations = SIMULATIONS) {
  const completed = new Set(progress.completedActivities);
  return (
    recommendActivityStep(progress, simulations, completed) ??
    recommendQuizStep(progress, simulations)
  );
}

/** @param {ProgressData} progress @param {SimulationDefinition[]} simulations @param {Set<string>} completed @returns {NextStep | null} */
function recommendActivityStep(progress, simulations, completed) {
  const inProgress = simulations.find(
    (simulation) =>
      !completed.has(simulation.id) &&
      (progress.runCounts[simulation.id] ?? 0) > 0,
  );
  if (inProgress)
    return recommendation(
      inProgress,
      "finish",
      `You have run this lab ${progress.runCounts[inProgress.id]} time(s); complete its guided comparison next.`,
    );

  const untouched = simulations.find(
    (simulation) =>
      !completed.has(simulation.id) && !progress.runCounts[simulation.id],
  );
  if (untouched)
    return recommendation(
      untouched,
      "start",
      `This lab is still untouched. Start its experiment to explore ${untouched.topic.toLowerCase()}.`,
    );
  return null;
}

/** @param {ProgressData} progress @param {SimulationDefinition[]} simulations @returns {NextStep | null} */
function recommendQuizStep(progress, simulations) {
  const unattemptedQuiz = simulations.find(
    (simulation) => !progress.bestQuizzes[simulation.id],
  );
  if (unattemptedQuiz)
    return recommendation(
      unattemptedQuiz,
      "quiz",
      `Your guided activity is complete; try the ${unattemptedQuiz.title} knowledge check next.`,
    );

  const weakest = findWeakestQuiz(progress, simulations);
  if (!weakest) return null;
  if (weakest.accuracy >= 1)
    return recommendation(
      weakest.simulation,
      "review",
      "All saved knowledge checks are perfect. Revisit a model and explain its assumptions.",
    );
  return recommendation(
    weakest.simulation,
    "quiz",
    `This is your lowest saved quiz result (${weakest.correct}/${weakest.total}). Retry it and review the explanations.`,
  );
}

/** @param {SimulationDefinition} simulation @param {NextStep["action"]} action @param {string} reason @returns {NextStep} */
function recommendation(simulation, action, reason) {
  return {
    simulationId: simulation.id,
    title: simulation.title,
    action,
    reason,
  };
}

/** @param {ProgressData} progress @param {SimulationDefinition[]} simulations @returns {{ simulation: SimulationDefinition, correct: number, total: number, accuracy: number } | null} */
function findWeakestQuiz(progress, simulations) {
  const attempted = simulations
    .map((simulation) => ({
      simulation,
      result: progress.bestQuizzes[simulation.id],
    }))
    .filter((entry) => entry.result);
  if (!attempted.length) return null;
  const weakest = attempted.reduce((current, entry) => {
    const currentAccuracy = current.result.correct / current.result.total;
    const entryAccuracy = entry.result.correct / entry.result.total;
    return entryAccuracy < currentAccuracy ? entry : current;
  });
  return {
    simulation: weakest.simulation,
    correct: weakest.result.correct,
    total: weakest.result.total,
    accuracy: weakest.result.correct / weakest.result.total,
  };
}
