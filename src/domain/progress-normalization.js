/** @typedef {{ correct: number, total: number, attempts: number }} QuizBest */
/** @typedef {{ version: 1, completedActivities: string[], bestQuizzes: Record<string, QuizBest>, runCounts: Record<string, number>, totalRuns: number }} ProgressData */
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

/** @param {unknown} value @returns {Record<string, number>} */
function normalizeRunCounts(value) {
  /** @type {Record<string, number>} */
  const runCounts = {};
  if (!isRecord(value)) return runCounts;
  for (const [id, count] of Object.entries(value)) {
    if (!isValidQuizId(id)) continue;
    const normalizedCount = normalizeRunCount(count);
    if (normalizedCount > 0) runCounts[id] = normalizedCount;
  }
  return runCounts;
}

/** @returns {ProgressData} */
export function emptyProgress() {
  return {
    version: 1,
    completedActivities: [],
    bestQuizzes: {},
    runCounts: {},
    totalRuns: 0,
  };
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
    runCounts: normalizeRunCounts(value.runCounts),
    totalRuns: normalizeRunCount(value.totalRuns),
  };
}
