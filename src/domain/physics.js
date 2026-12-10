function requireNumber(name, value, min, max) {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new RangeError(`${name} must be a finite number between ${min} and ${max}.`);
  }
}

export function simulateProjectile({ speed, angle, height = 0, gravity = 9.81, steps = 48 }) {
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
  const flightTime = (verticalSpeed + Math.sqrt(verticalSpeed ** 2 + 2 * gravity * height)) / gravity;
  const maxHeight = height + verticalSpeed ** 2 / (2 * gravity);
  const range = horizontalSpeed * flightTime;
  const points = Array.from({ length: steps + 1 }, (_, index) => {
    const time = flightTime * (index / steps);
    return {
      time,
      x: horizontalSpeed * time,
      y: Math.max(0, height + verticalSpeed * time - 0.5 * gravity * time ** 2)
    };
  });

  return { horizontalSpeed, verticalSpeed, flightTime, maxHeight, range, points };
}

export function simulateNetForce({ force, mass, duration }) {
  requireNumber("force", force, -1000, 1000);
  requireNumber("mass", mass, 0.1, 1000);
  requireNumber("duration", duration, 0, 60);

  const acceleration = force / mass;
  const finalVelocity = acceleration * duration;
  const displacement = 0.5 * acceleration * duration ** 2;

  return { acceleration, finalVelocity, displacement, force, mass, duration };
}

export function simulatePendulum({ length, mass, angle, gravity = 9.81, steps = 64 }) {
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

  return { length, mass, angle, gravity, angularFrequency, period, maxSpeed, points };
}