import { emptyProgress, normalizeProgress } from "./progress-normalization.js";

export { emptyProgress, normalizeProgress };

export const PROGRESS_STORAGE_KEY = "conceptlab-progress-v1";

/** @typedef {{ correct: number, total: number, attempts: number }} QuizBest */
/** @typedef {{ version: 1, completedActivities: string[], bestQuizzes: Record<string, QuizBest>, runCounts: Record<string, number>, totalRuns: number }} ProgressData */
/** @typedef {{ getItem(key: string): string | null, setItem(key: string, value: string): void }} ProgressStorage */

/**
 * Reads and normalizes progress without allowing storage failures to break the app.
 * @param {ProgressStorage | Storage} [storage] - Optional storage adapter for tests.
 * @returns {ProgressData} Normalized saved progress.
 */
export function readProgress(storage) {
  try {
    const target = storage ?? globalThis.localStorage;
    return target
      ? normalizeProgress(
          JSON.parse(target.getItem(PROGRESS_STORAGE_KEY) ?? "null"),
        )
      : emptyProgress();
  } catch {
    return emptyProgress();
  }
}

/**
 * Writes only normalized progress and reports storage availability.
 * @param {ProgressData} progress - Progress state to persist.
 * @param {ProgressStorage | Storage} [storage] - Optional storage adapter for tests.
 * @returns {boolean} Whether the write succeeded.
 */
export function writeProgress(progress, storage) {
  try {
    const target = storage ?? globalThis.localStorage;
    if (!target) return false;
    target.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify(normalizeProgress(progress)),
    );
    return true;
  } catch {
    return false;
  }
}

/** @param {ProgressData} progress @param {string} activityId @returns {ProgressData} */
export function completeActivity(progress, activityId) {
  return normalizeProgress({
    ...progress,
    completedActivities: [...progress.completedActivities, activityId],
  });
}

/** @param {string} simulationId @returns {boolean} */
function isValidSimulationId(simulationId) {
  return /^[a-z0-9-]{1,60}$/.test(simulationId);
}

/** @param {ProgressData} progress @param {string} simulationId @returns {ProgressData} */
export function recordRun(progress, simulationId) {
  if (!isValidSimulationId(simulationId))
    throw new RangeError("A valid simulation ID is required.");
  const currentCount = progress.runCounts[simulationId] ?? 0;
  return normalizeProgress({
    ...progress,
    runCounts: { ...progress.runCounts, [simulationId]: currentCount + 1 },
    totalRuns: progress.totalRuns + 1,
  });
}

/** @param {QuizBest | undefined} previous @param {number} correct @param {number} total @returns {QuizBest} */
function selectBestQuiz(previous, correct, total) {
  const attempts = Math.min((previous?.attempts ?? 0) + 1, 9999);
  const best =
    !previous || total !== previous.total || correct > previous.correct
      ? { correct, total }
      : { correct: previous.correct, total: previous.total };
  return { ...best, attempts };
}

/**
 * Stores the best quiz result while counting each valid attempt.
 * @param {ProgressData} progress - Current progress record.
 * @param {string} simulationId - Simulation whose quiz was answered.
 * @param {number} correct - Number of correct answers.
 * @param {number} total - Number of questions.
 * @returns {ProgressData} Updated normalized progress.
 */
export function recordQuiz(progress, simulationId, correct, total) {
  if (
    !Number.isInteger(correct) ||
    !Number.isInteger(total) ||
    total < 1 ||
    correct < 0 ||
    correct > total
  ) {
    throw new RangeError(
      "Quiz results must contain a valid correct and total question count.",
    );
  }

  const quiz = selectBestQuiz(
    progress.bestQuizzes[simulationId],
    correct,
    total,
  );

  return normalizeProgress({
    ...progress,
    bestQuizzes: { ...progress.bestQuizzes, [simulationId]: quiz },
  });
}

/**
 * Grades one selected answer against the checked question data.
 * @param {import("../data/simulations.js").KnowledgeQuestion} question - Question and correct option.
 * @param {number} selectedIndex - Zero-based selected option.
 * @returns {{ valid: boolean, correct: boolean, explanation: string }} Validation and feedback.
 */
export function evaluateAnswer(question, selectedIndex) {
  if (
    !Number.isInteger(selectedIndex) ||
    selectedIndex < 0 ||
    selectedIndex >= question.options.length
  ) {
    return {
      valid: false,
      correct: false,
      explanation: "Choose an answer before checking.",
    };
  }

  const correct = selectedIndex === question.answer;
  return { valid: true, correct, explanation: question.explanation };
}
