import test from "node:test";
import assert from "node:assert/strict";
import {
  completeActivity,
  emptyProgress,
  recordQuiz,
  recordRun,
} from "../src/domain/progress.js";
import {
  exportProgress,
  importProgress,
  MAX_PROGRESS_IMPORT_BYTES,
} from "../src/domain/progress-transfer.js";

test("progress export and import preserve normalized learning data", () => {
  const progress = recordQuiz(
    recordRun(completeActivity(emptyProgress(), "projectile"), "projectile"),
    "projectile",
    1,
    2,
  );
  assert.deepEqual(importProgress(exportProgress(progress)), progress);
});

test("progress imports reject hostile encodings and sanitize excess fields", () => {
  assert.throws(() => importProgress(null), TypeError);
  assert.throws(() => importProgress("not-json"), TypeError);
  assert.throws(
    () => importProgress(JSON.stringify({ version: 2 })),
    TypeError,
  );
  assert.throws(
    () => importProgress("x".repeat(MAX_PROGRESS_IMPORT_BYTES + 1)),
    RangeError,
  );
  const imported = importProgress(
    JSON.stringify({
      version: 1,
      completedActivities: ["projectile", "<script>", "../private"],
      bestQuizzes: {
        projectile: { correct: 1, total: 2, attempts: 1 },
        "<script>": { correct: 2, total: 2, attempts: 1 },
      },
      runCounts: { projectile: 4, "../private": 500 },
      totalRuns: 7,
      extra: "ignored",
    }),
  );
  assert.deepEqual(imported.completedActivities, ["projectile"]);
  assert.deepEqual(imported.runCounts, { projectile: 4 });
  assert.equal(imported.totalRuns, 7);
  assert.deepEqual(Object.keys(imported.bestQuizzes), ["projectile"]);
});
