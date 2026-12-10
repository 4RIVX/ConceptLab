import test from "node:test";
import assert from "node:assert/strict";
import {
  simulateNetForce,
  simulatePendulum,
  simulateProjectile,
} from "../src/domain/physics.js";

test("level-ground projectile range matches the analytic result at 45 degrees", () => {
  const result = simulateProjectile({ speed: 20, angle: 45 });
  // At 45 degrees, range is v²/g = 400/9.81 and max height is v²/(4g).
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
  // a=12/4=3, v=3×3=9, and x=½×3×3²=13.5.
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

/** @param {number} seed */
function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test("seeded projectile samples preserve nonnegative range and launch/landing energy", () => {
  const random = seededRandom(20261210);
  for (let index = 0; index < 100; index += 1) {
    const speed = 5 + random() * 35;
    const angle = 10 + random() * 70;
    const height = Math.round(random() * 20) / 2;
    const result = simulateProjectile({ speed, angle, height });
    const radians = (angle * Math.PI) / 180;
    const horizontalSpeed = speed * Math.cos(radians);
    const verticalSpeed = speed * Math.sin(radians);
    const landingVerticalSpeed = verticalSpeed - 9.81 * result.flightTime;
    const launchEnergyPerMass = speed ** 2 / 2 + 9.81 * height;
    const landingEnergyPerMass =
      (horizontalSpeed ** 2 + landingVerticalSpeed ** 2) / 2;
    assert.ok(result.range >= 0);
    assert.ok(
      Math.abs(launchEnergyPerMass - landingEnergyPerMass) <
        1e-9 * launchEnergyPerMass,
    );
  }
});

test("seeded pendulum periods scale with the square root of length", () => {
  const random = seededRandom(42);
  for (let index = 0; index < 100; index += 1) {
    const length = 0.5 + random() * 1.5;
    const longerLength = length * 1.5;
    const angle = 5 + random() * 15;
    const baseline = simulatePendulum({
      length,
      mass: 1 + random() * 4.5,
      angle,
    });
    const longer = simulatePendulum({ length: longerLength, mass: 2, angle });
    assert.ok(
      Math.abs(
        longer.period / baseline.period - Math.sqrt(longerLength / length),
      ) < 1e-12,
    );
  }
});

test("seeded net-force displacement equals the integral of velocity", () => {
  const random = seededRandom(7);
  for (let index = 0; index < 100; index += 1) {
    const force = -40 + random() * 80;
    const mass = 1 + random() * 19;
    const duration = 1 + random() * 5;
    const result = simulateNetForce({ force, mass, duration });
    const integratedVelocity = (result.finalVelocity * duration) / 2;
    assert.ok(
      Math.abs(result.displacement - integratedVelocity) <
        1e-10 * Math.max(1, Math.abs(integratedVelocity)),
    );
  }
});

function assertInvalidProjectileInputs(value) {
  assert.throws(
    () => simulateProjectile({ speed: value, angle: 45 }),
    RangeError,
  );
  assert.throws(
    () => simulateProjectile({ speed: 10, angle: 45, gravity: value }),
    RangeError,
  );
  assert.throws(
    () => simulateProjectile({ speed: 10, angle: 45, steps: value }),
    RangeError,
  );
}

function assertInvalidForceInputs(value) {
  assert.throws(
    () => simulateNetForce({ force: value, mass: 1, duration: 1 }),
    RangeError,
  );
  assert.throws(
    () => simulateNetForce({ force: 1, mass: value, duration: 1 }),
    RangeError,
  );
  assert.throws(
    () => simulateNetForce({ force: 1, mass: 1, duration: value }),
    RangeError,
  );
}

function assertInvalidPendulumInputs(value) {
  assert.throws(
    () => simulatePendulum({ length: value, mass: 1, angle: 10 }),
    RangeError,
  );
  assert.throws(
    () => simulatePendulum({ length: 1, mass: value, angle: 10 }),
    RangeError,
  );
  assert.throws(
    () => simulatePendulum({ length: 1, mass: 1, angle: value }),
    RangeError,
  );
  assert.throws(
    () => simulatePendulum({ length: 1, mass: 1, angle: 10, gravity: value }),
    RangeError,
  );
  assert.throws(
    () => simulatePendulum({ length: 1, mass: 1, angle: 10, steps: value }),
    RangeError,
  );
}

test("physics model validators reject non-finite, text, and out-of-range inputs", () => {
  for (const value of [
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    "1",
  ]) {
    assertInvalidProjectileInputs(value);
    assertInvalidForceInputs(value);
    assertInvalidPendulumInputs(value);
  }
  const zeroSpeedRange = simulateProjectile({ speed: -0, angle: 45 }).range;
  const zeroForceAcceleration = simulateNetForce({
    force: -0,
    mass: 1,
    duration: 1,
  }).acceleration;
  assert.ok(Object.is(zeroSpeedRange, 0) || Object.is(zeroSpeedRange, -0));
  assert.ok(
    Object.is(zeroForceAcceleration, 0) || Object.is(zeroForceAcceleration, -0),
  );
  const zeroAngle = simulatePendulum({ length: 1, mass: 1, angle: -0 }).angle;
  assert.ok(Object.is(zeroAngle, 0) || Object.is(zeroAngle, -0));
});
