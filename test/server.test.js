import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "../server.mjs";

async function withServer(run) {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test("static server returns the app with defensive response headers", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /text\/html/);
    assert.match(response.headers.get("content-security-policy"), /default-src 'self'/);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.equal(response.headers.get("x-frame-options"), "DENY");
  });
});

test("server serves JavaScript modules but does not expose project files", async () => {
  await withServer(async (baseUrl) => {
    assert.equal((await fetch(`${baseUrl}/src/domain/physics.js`)).status, 200);
    assert.equal((await fetch(`${baseUrl}/src/domain/activities.js`)).status, 200);
    assert.equal((await fetch(`${baseUrl}/src/domain/validation.js`)).status, 200);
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