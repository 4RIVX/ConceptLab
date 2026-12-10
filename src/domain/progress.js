export const PROGRESS_STORAGE_KEY = "conceptlab-progress-v1";

export function emptyProgress() {
  return { version: 1, completedActivities: [], bestQuizzes: {}, totalRuns: 0 };
}

export function normalizeProgress(value) {
  if (!value || typeof value !== "object" || Array.isArray(value) || value.version !== 1) {
    return emptyProgress();
  }

  const completedActivities = Array.isArray(value.completedActivities)
    ? [...new Set(value.completedActivities.filter((id) => typeof id === "string" && /^[a-z0-9-]{1,60}$/.test(id)))].slice(0, 50)
    : [];
  const bestQuizzes = {};

  if (value.bestQuizzes && typeof value.bestQuizzes === "object" && !Array.isArray(value.bestQuizzes)) {
    for (const [id, result] of Object.entries(value.bestQuizzes)) {
      if (
        /^[a-z0-9-]{1,60}$/.test(id)
        && result
        && Number.isInteger(result.correct)
        && Number.isInteger(result.total)
        && result.total > 0
        && result.correct >= 0
        && result.correct <= result.total
        && Number.isInteger(result.attempts)
        && result.attempts >= 1
      ) {
        bestQuizzes[id] = {
          correct: Math.min(result.correct, 20),
          total: Math.min(result.total, 20),
          attempts: Math.min(result.attempts, 9999)
        };
      }
    }
  }

  return {
    version: 1,
    completedActivities,
    bestQuizzes,
    totalRuns: Number.isInteger(value.totalRuns) && value.totalRuns >= 0 ? Math.min(value.totalRuns, 9999) : 0
  };
}

export function readProgress(storage) {
  try {
    const target = storage ?? globalThis.localStorage;
    return target ? normalizeProgress(JSON.parse(target.getItem(PROGRESS_STORAGE_KEY) ?? "null")) : emptyProgress();
  } catch {
    return emptyProgress();
  }
}

export function writeProgress(progress, storage) {
  try {
    const target = storage ?? globalThis.localStorage;
    if (!target) return false;
    target.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(normalizeProgress(progress)));
    return true;
  } catch {
    return false;
  }
}

export function completeActivity(progress, activityId) {
  return normalizeProgress({
    ...progress,
    completedActivities: [...progress.completedActivities, activityId]
  });
}

export function recordRun(progress) {
  return normalizeProgress({ ...progress, totalRuns: progress.totalRuns + 1 });
}

export function recordQuiz(progress, simulationId, correct, total) {
  if (!Number.isInteger(correct) || !Number.isInteger(total) || total < 1 || correct < 0 || correct > total) {
    throw new RangeError("Quiz results must contain a valid correct and total question count.");
  }

  const previous = progress.bestQuizzes[simulationId];
  const attempts = Math.min((previous?.attempts ?? 0) + 1, 9999);
  const best = !previous || total !== previous.total || correct > previous.correct
    ? { correct, total }
    : { correct: previous.correct, total: previous.total };

  return normalizeProgress({
    ...progress,
    bestQuizzes: { ...progress.bestQuizzes, [simulationId]: { ...best, attempts } }
  });
}

export function evaluateAnswer(question, selectedIndex) {
  if (!Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex >= question.options.length) {
    return { valid: false, correct: false, explanation: "Choose an answer before checking." };
  }

  const correct = selectedIndex === question.answer;
  return { valid: true, correct, explanation: question.explanation };
}