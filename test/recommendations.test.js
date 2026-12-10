import test from "node:test";
import assert from "node:assert/strict";
import { SIMULATIONS } from "../src/data/simulations.js";
import {
  emptyProgress,
  completeActivity,
  recordQuiz,
  recordRun,
} from "../src/domain/progress.js";
import { getNextBestStep } from "../src/domain/recommendations.js";

test("recommendations continue an in-progress activity before starting another lab", () => {
  const progress = recordRun(emptyProgress(), "projectile");
  const next = getNextBestStep(progress);
  assert.equal(next?.simulationId, "projectile");
  assert.equal(next?.action, "finish");
  assert.match(next?.reason ?? "", /guided comparison/);
});

test("recommendations suggest untouched labs, then an unattempted quiz", () => {
  const progress = completeActivity(emptyProgress(), "projectile");
  assert.equal(getNextBestStep(progress)?.simulationId, "forces");
  assert.equal(getNextBestStep(progress)?.action, "start");
  const complete = SIMULATIONS.reduce(
    (current, simulation) => completeActivity(current, simulation.id),
    progress,
  );
  assert.equal(getNextBestStep(complete)?.action, "quiz");
});

test("recommendations retry the weakest quiz deterministically and recognize perfect scores", () => {
  const completed = SIMULATIONS.reduce(
    (current, simulation) => completeActivity(current, simulation.id),
    emptyProgress(),
  );
  const scored = recordQuiz(
    recordQuiz(recordQuiz(completed, "projectile", 2, 2), "forces", 1, 2),
    "pendulum",
    1,
    2,
  );
  const weakest = getNextBestStep(scored);
  assert.equal(weakest?.simulationId, "forces");
  assert.equal(weakest?.action, "quiz");
  const perfect = SIMULATIONS.reduce(
    (current, simulation) => recordQuiz(current, simulation.id, 2, 2),
    scored,
  );
  assert.equal(getNextBestStep(perfect)?.action, "review");
});
