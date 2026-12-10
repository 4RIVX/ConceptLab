export const PROGRESS_STORAGE_KEY = "conceptlab-progress-v1";

/** @typedef {{ correct: number, total: number, attempts: number }} QuizBest */
/** @typedef {{ version: 1, completedActivities: string[], bestQuizzes: Record<string, QuizBest>, totalRuns: number }} ProgressData */
/** @typedef {{ getItem(key: string): string | null, setItem(key: string, value: string): void }} ProgressStorage */
/** @typedef {Record<string, unknown>} UnknownRecord */

/** @param {unknown} value @returns {value is UnknownRecord} */
function isRecord(value) {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

/** @param {unknown} value @returns {value is UnknownRecord & { version: 1 }} */
function hasSupportedVersion(value) {
  return isRecord(value) && value.version === 1;
}

/** @param {unknown} value @returns {string[]} */
function normalizeActivityIds(value) {
  if (!Array.isArray(value)) return [];
  return [
    ...new Set(
      value.filter(
        (id) => typeof id === "string" && /^[a-z0-9-]{1,60}$/.test(id),
      ),
    ),
  ].slice(0, 50);
}

/** @param {string} id @returns {boolean} */
function isValidQuizId(id) {
  return /^[a-z0-9-]{1,60}$/.test(id);
}

/** @param {number} correct @param {number} total @returns {boolean} */
function hasValidQuizScores(correct, total) {
  return (
    Number.isInteger(correct) &&
    Number.isInteger(total) &&
    total > 0 &&
    correct >= 0 &&
    correct <= total
  );
}

/** @param {number} attempts @returns {boolean} */
function hasValidAttemptCount(attempts) {
  return Number.isInteger(attempts) && attempts >= 1;
}

/** @param {unknown} result @returns {result is UnknownRecord & QuizBest} */
function isValidQuizResult(result) {
  if (!isRecord(result)) return false;
  const { correct, total, attempts } = result;
  if (
    typeof correct !== "number" ||
    typeof total !== "number" ||
    typeof attempts !== "number"
  )
    return false;
  return hasValidQuizScores(correct, total) && hasValidAttemptCount(attempts);
}

/** @param {unknown} value @returns {Record<string, QuizBest>} */
function normalizeQuizResults(value) {
  /** @type {Record<string, QuizBest>} */
  const bestQuizzes = {};
  if (!isRecord(value)) return bestQuizzes;
  for (const [id, result] of Object.entries(value)) {
    if (!isValidQuizId(id) || !isValidQuizResult(result)) continue;
    bestQuizzes[id] = {
      correct: Math.min(result.correct, 20),
      total: Math.min(result.total, 20),
      attempts: Math.min(result.attempts, 9999),
    };
  }
  return bestQuizzes;
}

/** @param {unknown} value @returns {number} */
function normalizeRunCount(value) {
  return typeof value === "number" && Number.isInteger(value) && value >= 0
    ? Math.min(value, 9999)
    : 0;
}

/** @returns {ProgressData} */
export function emptyProgress() {
  return { version: 1, completedActivities: [], bestQuizzes: {}, totalRuns: 0 };
}

/**
 * Converts untrusted persisted data into the bounded progress schema.
 * @param {unknown} value - Parsed data from browser storage or an import.
 * @returns {ProgressData} Safe version-one progress, or an empty record.
 */
export function normalizeProgress(value) {
  if (!hasSupportedVersion(value)) return emptyProgress();
  return {
    version: 1,
    completedActivities: normalizeActivityIds(value.completedActivities),
    bestQuizzes: normalizeQuizResults(value.bestQuizzes),
    totalRuns: normalizeRunCount(value.totalRuns),
  };
}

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

/** @param {ProgressData} progress @returns {ProgressData} */
export function recordRun(progress) {
  return normalizeProgress({ ...progress, totalRuns: progress.totalRuns + 1 });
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
