import test from "node:test";
import assert from "node:assert/strict";
import { isSteppedValueInRange } from "../src/domain/validation.js";

test("stepped input validation accepts aligned values and range boundaries", () => {
  assert.equal(isSteppedValueInRange(1.5, 1, 20, 0.5), true);
  assert.equal(isSteppedValueInRange(0, 0, 10, 0.1), true);
  assert.equal(isSteppedValueInRange(10, 0, 10, 0.5), true);
  assert.equal(isSteppedValueInRange(0.3, 0, 1, 0.1), true);
});

test("stepped input validation rejects off-step, out-of-range, and invalid bounds", () => {
  assert.equal(isSteppedValueInRange(1.25, 1, 20, 0.5), false);
  assert.equal(isSteppedValueInRange(20.5, 1, 20, 0.5), false);
  assert.equal(isSteppedValueInRange(Number.NaN, 0, 10, 1), false);
  assert.equal(isSteppedValueInRange(1, 0, 10, 0), false);
  assert.equal(isSteppedValueInRange(1, 10, 0, 1), false);
  assert.equal(
    isSteppedValueInRange(Number.POSITIVE_INFINITY, 0, 10, 1),
    false,
  );
  assert.equal(
    isSteppedValueInRange(Number.NEGATIVE_INFINITY, 0, 10, 1),
    false,
  );
  assert.equal(isSteppedValueInRange(-0, 0, 10, 1), true);
  assert.equal(isSteppedValueInRange("1", 0, 10, 1), false);
  assert.equal(isSteppedValueInRange(1, 0, Number.POSITIVE_INFINITY, 1), false);
  assert.equal(
    isSteppedValueInRange(1, 0, 10, Number.POSITIVE_INFINITY),
    false,
  );
  assert.equal(isSteppedValueInRange(1, 0, 10, -1), false);
});
