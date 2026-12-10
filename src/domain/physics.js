/** @typedef {{ time: number, x: number, y: number }} ProjectilePoint */
/** @typedef {{ horizontalSpeed: number, verticalSpeed: number, flightTime: number, maxHeight: number, range: number, points: ProjectilePoint[] }} ProjectileResult */
/** @typedef {{ acceleration: number, finalVelocity: number, displacement: number, force: number, mass: number, duration: number }} NetForceResult */
/** @typedef {{ time: number, angle: number }} PendulumPoint */
/** @typedef {{ length: number, mass: number, angle: number, gravity: number, angularFrequency: number, period: number, maxSpeed: number, points: PendulumPoint[] }} PendulumResult */

/** @param {string} name @param {number} value @param {number} min @param {number} max */
function requireNumber(name, value, min, max) {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new RangeError(
      `${name} must be a finite number between ${min} and ${max}.`,
    );
  }
}

/**
 * Calculates ideal two-dimensional projectile motion without air resistance.
 * @param {{ speed: number, angle: number, height?: number, gravity?: number, steps?: number }} input - SI inputs and graph resolution.
 * @returns {ProjectileResult} Model outputs and sampled trajectory points.
 */
export function simulateProjectile({
  speed,
  angle,
  height = 0,
  gravity = 9.81,
  steps = 48,
}) {
  requireNumber("speed", speed, 0, 100);
  requireNumber("angle", angle, 0, 90);
  requireNumber("height", height, 0, 1000);
  requireNumber("gravity", gravity, 0.01, 30);
  requireNumber("steps", steps, 2, 200);

  if (!Number.isInteger(steps)) {
    throw new RangeError("steps must be an integer.");
  }

  const radians = (angle * Math.PI) / 180;
  const horizontalSpeed = speed * Math.cos(radians);
  const verticalSpeed = speed * Math.sin(radians);
  const flightTime =
    (verticalSpeed + Math.sqrt(verticalSpeed ** 2 + 2 * gravity * height)) /
    gravity;
  const maxHeight = height + verticalSpeed ** 2 / (2 * gravity);
  const range = horizontalSpeed * flightTime;
  const points = Array.from({ length: steps + 1 }, (_, index) => {
    const time = flightTime * (index / steps);
    return {
      time,
      x: horizontalSpeed * time,
      y: Math.max(0, height + verticalSpeed * time - 0.5 * gravity * time ** 2),
    };
  });

  return {
    horizontalSpeed,
    verticalSpeed,
    flightTime,
    maxHeight,
    range,
    points,
  };
}

/**
 * Calculates constant-net-force motion from rest in one dimension.
 * @param {{ force: number, mass: number, duration: number }} input - Net force, mass, and elapsed seconds.
 * @returns {NetForceResult} Signed acceleration, velocity, and displacement.
 */
export function simulateNetForce({ force, mass, duration }) {
  requireNumber("force", force, -1000, 1000);
  requireNumber("mass", mass, 0.1, 1000);
  requireNumber("duration", duration, 0, 60);

  const acceleration = force / mass;
  const finalVelocity = acceleration * duration;
  const displacement = 0.5 * acceleration * duration ** 2;

  return { acceleration, finalVelocity, displacement, force, mass, duration };
}

/**
 * Calculates a small-angle simple pendulum and one sampled period.
 * @param {{ length: number, mass: number, angle: number, gravity?: number, steps?: number }} input - SI inputs and graph resolution.
 * @returns {PendulumResult} Period, angular frequency, speed, and sampled angles.
 */
export function simulatePendulum({
  length,
  mass,
  angle,
  gravity = 9.81,
  steps = 64,
}) {
  requireNumber("length", length, 0.1, 100);
  requireNumber("mass", mass, 0.1, 1000);
  requireNumber("angle", angle, 0, 20);
  requireNumber("gravity", gravity, 0.01, 30);
  requireNumber("steps", steps, 2, 200);

  if (!Number.isInteger(steps)) {
    throw new RangeError("steps must be an integer.");
  }

  const amplitude = (angle * Math.PI) / 180;
  const angularFrequency = Math.sqrt(gravity / length);
  const period = (2 * Math.PI) / angularFrequency;
  const maxSpeed = Math.sqrt(2 * gravity * length * (1 - Math.cos(amplitude)));
  const points = Array.from({ length: steps + 1 }, (_, index) => {
    const time = period * (index / steps);
    return { time, angle: angle * Math.cos(angularFrequency * time) };
  });

  return {
    length,
    mass,
    angle,
    gravity,
    angularFrequency,
    period,
    maxSpeed,
    points,
  };
}
