/** @param {number} value @param {number} min @param {number} max @param {number} step */
function hasFiniteRange(value, min, max, step) {
  return (
    [value, min, max, step].every(Number.isFinite) && min <= max && step > 0
  );
}

/** @param {number} value @param {number} min @param {number} max */
function isWithinRange(value, min, max) {
  return value >= min && value <= max;
}

/** @param {number} value @param {number} min @param {number} step */
function alignsToStep(value, min, step) {
  const steps = (value - min) / step;
  return (
    Math.abs(steps - Math.round(steps)) <= 1e-8 * Math.max(1, Math.abs(steps))
  );
}

/**
 * Checks finiteness, bounds, and alignment to an input step.
 * @param {number} value - Candidate value.
 * @param {number} min - Inclusive lower bound.
 * @param {number} max - Inclusive upper bound.
 * @param {number} step - Positive step size anchored at `min`.
 * @returns {boolean} Whether the candidate is valid.
 */
export function isSteppedValueInRange(value, min, max, step) {
  return (
    hasFiniteRange(value, min, max, step) &&
    isWithinRange(value, min, max) &&
    alignsToStep(value, min, step)
  );
}
