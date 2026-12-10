import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./test-e2e",
  use: {
    baseURL: "http://127.0.0.1:4191",
    browserName: "chromium",
  },
  webServer: {
    command: "node server.mjs",
    url: "http://127.0.0.1:4191",
    reuseExistingServer: false,
    env: { HOST: "127.0.0.1", PORT: "4191" },
    timeout: 30_000,
  },
});
