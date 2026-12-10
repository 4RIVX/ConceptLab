import test from "node:test";
import assert from "node:assert/strict";
import {
  simulateNetForce,
  simulatePendulum,
  simulateProjectile,
} from "../src/domain/physics.js";

test("level-ground projectile range matches the analytic result at 45 degrees", () => {
  const result = simulateProjectile({ speed: 20, angle: 45 });
  assert.ok(Math.abs(result.range - 20 ** 2 / 9.81) < 1e-10);
  assert.ok(Math.abs(result.maxHeight - 20 ** 2 / (4 * 9.81)) < 1e-10);
  assert.equal(result.points.length, 49);
  assert.equal(result.points.at(-1).y, 0);
});

test("projectile from a raised launch point lands farther than a level launch", () => {
  const level = simulateProjectile({ speed: 15, angle: 0, height: 0 });
  const raised = simulateProjectile({ speed: 15, angle: 0, height: 5 });
  assert.equal(level.flightTime, 0);
  assert.ok(raised.flightTime > 0);
  assert.ok(raised.range > level.range);
});

test("projectile validates physical inputs and sample resolution", () => {
  assert.throws(() => simulateProjectile({ speed: -1, angle: 45 }), RangeError);
  assert.throws(() => simulateProjectile({ speed: 10, angle: 91 }), RangeError);
  assert.throws(
    () => simulateProjectile({ speed: 10, angle: 45, steps: 2.5 }),
    RangeError,
  );
  assert.throws(
    () => simulateProjectile({ speed: Number.NaN, angle: 45 }),
    RangeError,
  );
});

test("Newton's second law returns signed acceleration and motion from rest", () => {
  const forward = simulateNetForce({ force: 12, mass: 4, duration: 3 });
  assert.equal(forward.acceleration, 3);
  assert.equal(forward.finalVelocity, 9);
  assert.equal(forward.displacement, 13.5);

  const reverse = simulateNetForce({ force: -12, mass: 4, duration: 3 });
  assert.equal(reverse.acceleration, -3);
  assert.equal(reverse.finalVelocity, -9);
  assert.equal(reverse.displacement, -13.5);
});

test("net-force model rejects nonphysical mass and out-of-range time", () => {
  assert.throws(
    () => simulateNetForce({ force: 1, mass: 0, duration: 2 }),
    RangeError,
  );
  assert.throws(
    () => simulateNetForce({ force: 1, mass: 1, duration: 61 }),
    RangeError,
  );
});

test("small-angle pendulum period is mass-independent and scales with square root of length", () => {
  const baseline = simulatePendulum({ length: 1, mass: 1, angle: 10 });
  const heavier = simulatePendulum({ length: 1, mass: 3, angle: 10 });
  const longer = simulatePendulum({ length: 4, mass: 1, angle: 10 });

  assert.equal(baseline.period, heavier.period);
  assert.ok(Math.abs(longer.period / baseline.period - 2) < 1e-12);
  assert.ok(baseline.maxSpeed > 0);
  assert.equal(baseline.points.length, 65);
  assert.ok(Math.abs(baseline.points.at(-1).angle - baseline.angle) < 1e-10);
});

test("pendulum model rejects invalid length, angle, mass, and sample resolution", () => {
  assert.throws(
    () => simulatePendulum({ length: 0, mass: 1, angle: 10 }),
    RangeError,
  );
  assert.throws(
    () => simulatePendulum({ length: 1, mass: 1, angle: 21 }),
    RangeError,
  );
  assert.throws(
    () => simulatePendulum({ length: 1, mass: 0, angle: 10 }),
    RangeError,
  );
  assert.throws(
    () => simulatePendulum({ length: 1, mass: 1, angle: 10, steps: 2.5 }),
    RangeError,
  );
});
