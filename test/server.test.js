import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { request as rawHttpRequest } from "node:http";
import { createInterface } from "node:readline";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync, brotliDecompressSync } from "node:zlib";
import { createServer } from "../server.mjs";

async function withServer(run, options = {}) {
  const server = createServer(options);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    await run(`http://127.0.0.1:${port}`, server);
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
}

function rawRequest(baseUrl, path, options = {}) {
  const base = new URL(baseUrl);
  return new Promise((resolveRequest, rejectRequest) => {
    const request = rawHttpRequest(
      {
        hostname: base.hostname,
        port: Number(base.port),
        path,
        method: options.method ?? "GET",
        headers: options.headers ?? {},
      },
      (response) => {
        const chunks = [];
        response.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
        response.on("end", () =>
          resolveRequest({
            status: response.statusCode,
            headers: response.headers,
            body: Buffer.concat(chunks),
          }),
        );
      },
    );
    request.on("error", rejectRequest);
    if (options.body) request.write(options.body);
    request.end();
  });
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

test("static responses include request IDs and defensive security headers", async () => {
  await withServer(async (baseUrl) => {
    const response = await rawRequest(baseUrl, "/", {
      headers: { "accept-encoding": "identity" },
    });
    assert.equal(response.status, 200);
    assert.match(response.headers["content-type"], /text\/html/);
    assert.match(
      response.headers["content-security-policy"],
      /default-src 'self'/,
    );
    assert.equal(response.headers["x-content-type-options"], "nosniff");
    assert.equal(response.headers["x-frame-options"], "DENY");
    assert.equal(response.headers["referrer-policy"], "no-referrer");
    assert.equal(
      response.headers["permissions-policy"],
      "camera=(), microphone=(), geolocation=()",
    );
    assert.equal(response.headers["cross-origin-opener-policy"], "same-origin");
    assert.equal(
      response.headers["cross-origin-resource-policy"],
      "same-origin",
    );
    assert.equal(response.headers["x-permitted-cross-domain-policies"], "none");
    assert.match(response.headers["x-request-id"], /^[\da-f-]{36}$/i);
    assert.equal(
      response.headers["cache-control"],
      "public, max-age=0, must-revalidate",
    );
    assert.equal(response.headers["strict-transport-security"], undefined);
  });
});

test("production server adds HSTS and health/security files are available", async () => {
  await withServer(
    async (baseUrl) => {
      const app = await rawRequest(baseUrl, "/");
      assert.equal(
        app.headers["strict-transport-security"],
        "max-age=31536000; includeSubDomains",
      );
      const health = await fetch(`${baseUrl}/healthz`);
      assert.deepEqual(await health.json(), { status: "ok" });
      assert.equal(
        health.headers.get("cache-control"),
        "public, max-age=0, must-revalidate",
      );
      const security = await fetch(`${baseUrl}/.well-known/security.txt`);
      assert.equal(security.status, 200);
      assert.match(await security.text(), /Contact:/);
    },
    { environment: "production" },
  );
});

test("server serves source modules but not project files and honors HEAD", async () => {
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
    assert.equal(
      (await fetch(`${baseUrl}/src/ui/library-search.js`)).status,
      200,
    );
    assert.equal((await fetch(`${baseUrl}/package.json`)).status, 404);
    assert.equal((await fetch(`${baseUrl}/test/physics.test.js`)).status, 404);
    const head = await rawRequest(baseUrl, "/index.html", { method: "HEAD" });
    assert.equal(head.status, 200);
    assert.equal(head.body.length, 0);
    assert.ok(Number(head.headers["content-length"]) > 0);
  });
});

test("assets use strong ETags, conditional 304s, and compression negotiation", async () => {
  await withServer(async (baseUrl) => {
    const first = await rawRequest(baseUrl, "/src/main.js", {
      headers: { "accept-encoding": "identity" },
    });
    const etag = first.headers.etag;
    assert.match(etag, /^"sha256-[a-f\d]{64}"$/);
    assert.equal(first.headers["cache-control"], "public, max-age=3600");
    const unchanged = await rawRequest(baseUrl, "/src/main.js", {
      headers: { "accept-encoding": "identity", "if-none-match": etag },
    });
    assert.equal(unchanged.status, 304);
    assert.equal(unchanged.body.length, 0);
    const gzip = await rawRequest(baseUrl, "/styles.css", {
      headers: { "accept-encoding": "gzip" },
    });
    assert.equal(gzip.headers["content-encoding"], "gzip");
    assert.match(gzip.headers.vary, /Accept-Encoding/i);
    assert.match(gunzipSync(gzip.body).toString("utf8"), /:root/);
    const br = await rawRequest(baseUrl, "/styles.css", {
      headers: { "accept-encoding": "br" },
    });
    assert.equal(br.headers["content-encoding"], "br");
    assert.match(brotliDecompressSync(br.body).toString("utf8"), /:root/);
  });
});

test("server rejects traversal and oversized URLs and returns a no-store 404 page", async () => {
  await withServer(async (baseUrl) => {
    for (const path of [
      "/../package.json",
      "/%2e%2e/package.json",
      "//etc/passwd",
    ]) {
      assert.equal((await rawRequest(baseUrl, path)).status, 404);
    }
    const tooLong = await rawRequest(baseUrl, `/${"x".repeat(2050)}`);
    assert.equal(tooLong.status, 414);
    const missing = await rawRequest(baseUrl, "/missing");
    assert.equal(missing.status, 404);
    assert.equal(missing.headers["cache-control"], "no-store");
    assert.match(missing.body.toString("utf8"), /Page not found/);
    const method = await rawRequest(baseUrl, "/", { method: "POST" });
    assert.equal(method.status, 405);
    assert.equal(method.headers.allow, "GET, HEAD");
  });
});

test("timeouts are configured and request logs omit query strings", async () => {
  await withServer(async (baseUrl, server) => {
    assert.equal(server.headersTimeout, 10_000);
    assert.equal(server.requestTimeout, 30_000);
    assert.equal(server.keepAliveTimeout, 5_000);
    const logs = [];
    const originalLog = console.log;
    console.log = (line) => logs.push(line);
    try {
      const response = await fetch(`${baseUrl}/?secret=not-logged`);
      const requestId = response.headers.get("x-request-id");
      await response.text();
      await new Promise((resolve) => setTimeout(resolve, 0));
      assert.equal(logs.length, 1);
      const log = JSON.parse(logs[0]);
      assert.equal(log.path, "/");
      assert.equal(log.status, 200);
      assert.equal(log.requestId, requestId);
      assert.equal(logs[0].includes("not-logged"), false);
    } finally {
      console.log = originalLog;
    }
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
