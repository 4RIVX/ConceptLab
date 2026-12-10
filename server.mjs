import { randomUUID } from "node:crypto";
import { createServer as createHttpServer } from "node:http";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { buildPublicAssets } from "./server/assets.mjs";
import {
  handleRequest,
  requestPathForLog,
  sendText,
  setSecurityHeaders,
} from "./server/http.mjs";

const publicAssets = await buildPublicAssets();

/** @param {import("node:http").IncomingMessage} request @param {import("node:http").ServerResponse} response @param {string} requestId @param {number} started */
function logCompletedRequest(request, response, requestId, started) {
  response.once("finish", () => {
    console.log(
      JSON.stringify({
        requestId,
        method: request.method ?? "GET",
        path: requestPathForLog(request.url),
        status: response.statusCode,
        durationMs: Number((Date.now() - started).toFixed(2)),
      }),
    );
  });
}

/** @param {import("node:http").ServerResponse} response @param {string} method */
function handleServerError(response, method) {
  if (response.headersSent) response.destroy();
  else
    sendText(response, {
      status: 500,
      body: "Unable to process request",
      method,
    });
}

/** @param {{ environment?: string }} [options] @returns {import("node:http").Server} */
export function createServer({ environment = process.env.NODE_ENV } = {}) {
  const server = createHttpServer((request, response) => {
    const requestId = randomUUID();
    const started = Date.now();
    setSecurityHeaders(response, requestId, environment === "production");
    logCompletedRequest(request, response, requestId, started);
    void handleRequest(request, response, publicAssets).catch(() => {
      handleServerError(response, request.method ?? "GET");
    });
  });
  server.headersTimeout = 10_000;
  server.requestTimeout = 30_000;
  server.keepAliveTimeout = 5_000;
  return server;
}

/** @returns {void} */
function startConfiguredServer() {
  const port = Number(process.env.PORT ?? 4173);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    console.error(
      "PORT must be 0 (choose an available port) or an integer between 1 and 65535.",
    );
  } else {
    const server = createServer();
    const host = process.env.HOST || "127.0.0.1";
    server.listen(port, host, () => {
      const address = server.address();
      if (!address || typeof address === "string") return;
      console.log(`ConceptLab is running at http://${host}:${address.port}`);
    });
    process.once("SIGTERM", () => server.close());
    process.once("SIGINT", () => server.close());
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  startConfiguredServer();
}
