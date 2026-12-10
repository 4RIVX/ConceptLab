import { normalizeProgress } from "./progress.js";

/** @typedef {import("./progress.js").ProgressData} ProgressData */
export const MAX_PROGRESS_IMPORT_BYTES = 10 * 1024;

/**
 * Serializes a progress record using the same normalized versioned shape as storage.
 * @param {ProgressData} progress - Local progress to export.
 * @returns {string} A JSON export.
 */
export function exportProgress(progress) {
  return JSON.stringify(normalizeProgress(progress), null, 2);
}

/** @param {unknown} value @returns {value is { version: 1 }} */
function hasVersionOne(value) {
  return Boolean(
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    "version" in value &&
    value.version === 1,
  );
}

/**
 * Parses a bounded version-one export and normalizes all imported fields.
 * @param {unknown} content - File text or any other untrusted value.
 * @returns {ProgressData} Safe normalized progress.
 * @throws {TypeError | RangeError} For non-text, oversized, malformed, or unsupported data.
 */
export function importProgress(content) {
  if (typeof content !== "string")
    throw new TypeError("Progress import must be text.");
  if (
    new TextEncoder().encode(content).byteLength > MAX_PROGRESS_IMPORT_BYTES
  ) {
    throw new RangeError("Progress import must not exceed 10 KB.");
  }
  let parsed;
  try {
    parsed = /** @type {unknown} */ (JSON.parse(content));
  } catch {
    throw new TypeError("Progress import is not valid JSON.");
  }
  if (!hasVersionOne(parsed))
    throw new TypeError("Progress import must use version 1.");
  return normalizeProgress(parsed);
}
