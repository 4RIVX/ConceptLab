import test from "node:test";
import assert from "node:assert/strict";
import { SIMULATIONS } from "../src/data/simulations.js";

test("each library lab covers the experiential-learning MVP", () => {
  assert.equal(SIMULATIONS.length, 3);
  for (const simulation of SIMULATIONS) {
    assert.ok(simulation.topic.length > 0);
    assert.ok(simulation.difficulty.length > 0);
    assert.ok(simulation.objective.length > 0);
    assert.ok(simulation.controls.length >= 2);
    assert.ok(simulation.prediction.key.length > 0);
    assert.ok(simulation.misconception.length > 0);
    assert.ok(simulation.activity.goal.length > 0);
    assert.ok(simulation.activity.steps.length >= 3);
    assert.ok(
      simulation.questions.length >= 2 && simulation.questions.length <= 3,
    );
    for (const question of simulation.questions) {
      assert.ok(question.explanation.length > 0);
      assert.ok(
        question.answer >= 0 && question.answer < question.options.length,
      );
    }
  }
});
