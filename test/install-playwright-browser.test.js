import assert from "node:assert/strict";
import test from "node:test";
import { getPlaywrightInstallArgs } from "../scripts/playwright-install-args.js";

test("Playwright install omits OS dependency setup", () => {
  assert.deepEqual(getPlaywrightInstallArgs(), ["install", "chromium"]);
});
