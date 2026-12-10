import test from "node:test";
import assert from "node:assert/strict";
import {
  completeActivity,
  emptyProgress,
  evaluateAnswer,
  normalizeProgress,
  readProgress,
  recordQuiz,
  recordRun,
  writeProgress,
} from "../src/domain/progress.js";
import { SIMULATIONS } from "../src/data/simulations.js";

test("all library entries have guided activities and answerable checks", () => {
  assert.equal(SIMULATIONS.length, 3);
  for (const simulation of SIMULATIONS) {
    assert.ok(simulation.activity.steps.length >= 3);
    assert.ok(simulation.questions.length >= 2);
    for (const question of simulation.questions) {
      assert.ok(
        question.answer >= 0 && question.answer < question.options.length,
      );
    }
  }
});

test("progress updates preserve unique completed activities and best quiz results", () => {
  let progress = emptyProgress();
  progress = completeActivity(progress, "projectile");
  progress = completeActivity(progress, "projectile");
  progress = recordRun(progress, "projectile");
  progress = recordQuiz(progress, "projectile", 1, 2);
  progress = recordQuiz(progress, "projectile", 2, 2);
  progress = recordQuiz(progress, "projectile", 0, 2);

  assert.deepEqual(progress.completedActivities, ["projectile"]);
  assert.equal(progress.totalRuns, 1);
  assert.deepEqual(progress.runCounts, { projectile: 1 });
  assert.deepEqual(progress.bestQuizzes.projectile, {
    correct: 2,
    total: 2,
    attempts: 3,
  });
});

test("untrusted or malformed stored progress is normalized to safe bounded data", () => {
  const result = normalizeProgress({
    version: 1,
    completedActivities: ["projectile", "../secret", 7, "projectile"],
    totalRuns: 1000000,
    runCounts: { projectile: 100000, "../bad": 5, forces: -1 },
    bestQuizzes: {
      "<script>": { correct: 100, total: 2, attempts: 1 },
      forces: { correct: 1, total: 2, attempts: 2 },
    },
  });

  assert.deepEqual(result.completedActivities, ["projectile"]);
  assert.equal(result.totalRuns, 9999);
  assert.deepEqual(result.runCounts, { projectile: 9999 });
  assert.deepEqual(result.bestQuizzes, {
    forces: { correct: 1, total: 2, attempts: 2 },
  });
  assert.deepEqual(normalizeProgress(null), emptyProgress());
});

test("progress storage survives writes and safely falls back when storage fails", () => {
  let stored = null;
  const storage = {
    getItem: () => stored,
    setItem: (key, value) => {
      stored = value;
    },
  };
  const progress = { ...emptyProgress(), totalRuns: 3 };
  assert.equal(writeProgress(progress, storage), true);
  assert.deepEqual(readProgress(storage), progress);

  const unavailableStorage = {
    getItem: () => {
      throw new Error("storage unavailable");
    },
    setItem: () => {
      throw new Error("storage unavailable");
    },
  };
  assert.deepEqual(readProgress(unavailableStorage), emptyProgress());
  assert.equal(writeProgress(progress, unavailableStorage), false);
});

test("quiz feedback distinguishes invalid, correct, and incorrect answers", () => {
  const question = SIMULATIONS[0].questions[0];
  assert.equal(evaluateAnswer(question, -1).valid, false);
  assert.equal(evaluateAnswer(question, question.answer).correct, true);
  assert.equal(evaluateAnswer(question, 0).correct, false);
  assert.match(evaluateAnswer(question, 0).explanation, /45°/);
  assert.throws(
    () => recordQuiz(emptyProgress(), "projectile", 3, 2),
    RangeError,
  );
});
