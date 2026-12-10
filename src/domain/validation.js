export function isSteppedValueInRange(value, min, max, step) {
  if (
    !Number.isFinite(value)
    || !Number.isFinite(min)
    || !Number.isFinite(max)
    || !Number.isFinite(step)
    || min > max
    || step <= 0
    || value < min
    || value > max
  ) {
    return false;
  }

  const steps = (value - min) / step;
  return Math.abs(steps - Math.round(steps)) <= 1e-8 * Math.max(1, Math.abs(steps));
}