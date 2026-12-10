import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { getPlaywrightInstallArgs } from "./playwright-install-args.js";

const require = createRequire(import.meta.url);
const cli = join(dirname(require.resolve("playwright/package.json")), "cli.js");
const args = getPlaywrightInstallArgs();
const result = spawnSync(process.execPath, [cli, ...args], {
  stdio: "inherit",
});
if (result.error) {
  console.error(result.error.message);
  process.exitCode = 1;
} else if (result.status !== 0) {
  process.exitCode = result.status ?? 1;
}
