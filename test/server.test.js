import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "../server.mjs";

async function withServer(run) {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
}

function spawnConfiguredServer() {
  const serverPath = fileURLToPath(new URL("../server.mjs", import.meta.url));
  const projectRoot = dirname(serverPath);
  const child = spawn(process.execPath, [resolve(projectRoot, "server.mjs")], {
    cwd: projectRoot,
    env: { ...process.env, HOST: "0.0.0.0", PORT: "0" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const output = createInterface({ input: child.stdout });
  let stderr = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk) => {
    stderr += chunk;
  });
  const exited = new Promise((resolveExit) => child.once("exit", resolveExit));
  return { child, output, exited, getStderr: () => stderr };
}

function waitForStartupLine({ child, output, getStderr }) {
  return new Promise((resolveLine, reject) => {
    const timeout = setTimeout(
      () => reject(new Error("Server did not report that it started.")),
      5000,
    );
    timeout.unref();
    output.once("line", (value) => {
      clearTimeout(timeout);
      resolveLine(value);
    });
    child.once("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    child.once("exit", (code) => {
      clearTimeout(timeout);
      reject(new Error(`Server exited with code ${code}: ${getStderr()}`));
    });
  });
}

async function stopConfiguredServer({ child, output, exited }) {
  output.close();
  if (child.exitCode === null && child.signalCode === null) child.kill();
  await exited;
}

test("static server returns the app with defensive response headers", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /text\/html/);
    assert.match(
      response.headers.get("content-security-policy"),
      /default-src 'self'/,
    );
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.equal(response.headers.get("x-frame-options"), "DENY");
  });
});

test("server serves JavaScript modules but does not expose project files", async () => {
  await withServer(async (baseUrl) => {
    assert.equal((await fetch(`${baseUrl}/src/domain/physics.js`)).status, 200);
    assert.equal(
      (await fetch(`${baseUrl}/src/domain/activities.js`)).status,
      200,
    );
    assert.equal(
      (await fetch(`${baseUrl}/src/domain/validation.js`)).status,
      200,
    );
    assert.equal((await fetch(`${baseUrl}/favicon.svg`)).status, 200);
    assert.equal((await fetch(`${baseUrl}/package.json`)).status, 404);
    assert.equal((await fetch(`${baseUrl}/test/physics.test.js`)).status, 404);
  });
});

test("server rejects traversal paths and unsupported methods", async () => {
  await withServer(async (baseUrl) => {
    const traversal = await fetch(`${baseUrl}/%2e%2e/package.json`);
    assert.equal(traversal.status, 404);
    const method = await fetch(baseUrl, { method: "POST" });
    assert.equal(method.status, 405);
    assert.equal(method.headers.get("allow"), "GET, HEAD");
  });
});

test("server entry point honors the configured host and dynamic port", async (t) => {
  const server = spawnConfiguredServer();
  t.after(() => stopConfiguredServer(server));
  const line = await waitForStartupLine(server);
  const match = line.match(
    /^ConceptLab is running at http:\/\/0\.0\.0\.0:(\d+)$/,
  );
  assert.ok(match, `Unexpected startup output: ${line}`);
  const response = await fetch(`http://127.0.0.1:${match[1]}/`);
  assert.equal(response.status, 200);
});
