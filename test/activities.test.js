import test from "node:test";
import assert from "node:assert/strict";
import { getActivityReadiness, predictionMatchesInputs, recordActivityRun } from "../src/domain/activities.js";
import { SIMULATIONS } from "../src/data/simulations.js";

test("each guided experiment has three checkpoints aligned to its steps and controls", () => {
  for (const simulation of SIMULATIONS) {
    assert.equal(simulation.activity.steps.length, 3);
    assert.equal(simulation.activity.checkpoints.length, 3);
    assert.ok(simulation.activity.checkpoints.some((checkpoint) => checkpoint.requiresPrediction) === ["projectile", "pendulum"].includes(simulation.id));
    for (const checkpoint of simulation.activity.checkpoints) {
      for (const [key, value] of Object.entries(checkpoint.inputs)) {
        const control = simulation.controls.find((entry) => entry.key === key);
        assert.ok(control);
        assert.ok(value >= control.min && value <= control.max);
      }
    }
  }
});

test("projectile comparisons require all angles at the same launch speed", () => {
  const simulation = SIMULATIONS[0];
  let observations = {};
  const firstTrial = { speed: 20, angle: 30, height: 0 };
  const savedPrediction = { value: 35, inputs: { ...firstTrial } };
  const stalePrediction = { value: 40, inputs: { speed: 20, angle: 45, height: 0 } };
  observations = recordActivityRun(simulation, observations, firstTrial, { range: 35.3 });
  assert.equal(observations["thirty-degree"], undefined);
  observations = recordActivityRun(simulation, observations, firstTrial, { range: 35.3 }, stalePrediction);
  assert.equal(observations["thirty-degree"], undefined);
  observations = recordActivityRun(simulation, observations, firstTrial, { range: 35.3 }, savedPrediction);
  observations = recordActivityRun(simulation, observations, { speed: 20, angle: 45, height: 0 }, { range: 40.8 }, savedPrediction);
  observations = recordActivityRun(simulation, observations, { speed: 25, angle: 60, height: 0 }, { range: 55.2 }, savedPrediction);

  assert.equal(getActivityReadiness(simulation, observations).ready, false);
  observations = recordActivityRun(simulation, observations, { speed: 20, angle: 60, height: 0 }, { range: 35.3 }, savedPrediction);
  assert.equal(getActivityReadiness(simulation, observations).ready, true);
});

test("predictions only match the input values they were made for", () => {
  const prediction = { value: 40, inputs: { speed: 20, angle: 45, height: 0 } };
  assert.equal(predictionMatchesInputs(prediction, { speed: 20, angle: 45, height: 0 }), true);
  assert.equal(predictionMatchesInputs(prediction, { speed: 20, angle: 60, height: 0 }), false);
  assert.equal(predictionMatchesInputs({ value: 40 }, { speed: 20, angle: 45, height: 0 }), false);
});

test("force and pendulum activities unlock only after the guided input pairs are run", () => {
  for (const [simulation, runs] of [
    [SIMULATIONS[1], [
      { values: { force: 12, mass: 4 }, result: { acceleration: 3 } },
      { values: { force: 12, mass: 8 }, result: { acceleration: 1.5 } },
      { values: { force: 24, mass: 8 }, result: { acceleration: 3 } }
    ]],
    [SIMULATIONS[2], [
      {
        values: { length: 1, mass: 1, angle: 10 },
        result: { period: 2 },
        prediction: { value: 2, inputs: { length: 1, mass: 1, angle: 10 } }
      },
      { values: { length: 1, mass: 3, angle: 10 }, result: { period: 2 } },
      { values: { length: 2, mass: 1, angle: 10 }, result: { period: 2.8 } }
    ]]
  ]) {
    let observations = {};
    assert.equal(getActivityReadiness(simulation, observations).ready, false);
    for (const run of runs) {
      observations = recordActivityRun(simulation, observations, run.values, run.result, run.prediction);
    }
    assert.equal(getActivityReadiness(simulation, observations).ready, true);
  }
});