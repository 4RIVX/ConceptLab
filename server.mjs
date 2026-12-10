import { createServer as createHttpServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const projectRoot = dirname(fileURLToPath(import.meta.url));
/** @type {Map<string, [string, string]>} */
const publicFiles = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/favicon.svg", ["favicon.svg", "image/svg+xml"]],
  ["/styles.css", ["styles.css", "text/css; charset=utf-8"]],
  ["/src/main.js", ["src/main.js", "text/javascript; charset=utf-8"]],
  [
    "/src/domain/activities.js",
    ["src/domain/activities.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/domain/physics.js",
    ["src/domain/physics.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/domain/progress.js",
    ["src/domain/progress.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/domain/validation.js",
    ["src/domain/validation.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/data/simulations.js",
    ["src/data/simulations.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/data/simulations/projectile.js",
    ["src/data/simulations/projectile.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/data/simulations/forces.js",
    ["src/data/simulations/forces.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/data/simulations/pendulum.js",
    ["src/data/simulations/pendulum.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/domain/model.js",
    ["src/domain/model.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/domain/progress-transfer.js",
    ["src/domain/progress-transfer.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/domain/progress-normalization.js",
    ["src/domain/progress-normalization.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/domain/recommendations.js",
    ["src/domain/recommendations.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/ui/about-view.js",
    ["src/ui/about-view.js", "text/javascript; charset=utf-8"],
  ],
  ["/src/ui/app.js", ["src/ui/app.js", "text/javascript; charset=utf-8"]],
  ["/src/ui/charts.js", ["src/ui/charts.js", "text/javascript; charset=utf-8"]],
  ["/src/ui/dom.js", ["src/ui/dom.js", "text/javascript; charset=utf-8"]],
  ["/src/ui/events.js", ["src/ui/events.js", "text/javascript; charset=utf-8"]],
  [
    "/src/ui/input-events.js",
    ["src/ui/input-events.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/ui/lab-parts.js",
    ["src/ui/lab-parts.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/ui/lab-view.js",
    ["src/ui/lab-view.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/ui/library-view.js",
    ["src/ui/library-view.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/ui/library-search.js",
    ["src/ui/library-search.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/ui/progress-view.js",
    ["src/ui/progress-view.js", "text/javascript; charset=utf-8"],
  ],
  ["/src/ui/quiz.js", ["src/ui/quiz.js", "text/javascript; charset=utf-8"]],
  ["/src/ui/render.js", ["src/ui/render.js", "text/javascript; charset=utf-8"]],
  ["/src/ui/router.js", ["src/ui/router.js", "text/javascript; charset=utf-8"]],
  ["/src/ui/state.js", ["src/ui/state.js", "text/javascript; charset=utf-8"]],
  [
    "/src/ui/chart-base.js",
    ["src/ui/chart-base.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/ui/controls-view.js",
    ["src/ui/controls-view.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/ui/learning-view.js",
    ["src/ui/learning-view.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/ui/prediction-view.js",
    ["src/ui/prediction-view.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/ui/recommendation-view.js",
    ["src/ui/recommendation-view.js", "text/javascript; charset=utf-8"],
  ],
  [
    "/src/ui/progress-actions.js",
    ["src/ui/progress-actions.js", "text/javascript; charset=utf-8"],
  ],
]);

/** @param {import("node:http").ServerResponse} response */
function setSecurityHeaders(response) {
  response.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'",
  );
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("X-Frame-Options", "DENY");
  response.setHeader("Referrer-Policy", "no-referrer");
  response.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  response.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  response.setHeader("Cache-Control", "no-store");
}

/** @param {import("node:http").ServerResponse} response @param {number} status @param {string} message @param {string} method */
function sendText(response, status, message, method) {
  response.statusCode = status;
  response.setHeader("Content-Type", "text/plain; charset=utf-8");
  response.end(method === "HEAD" ? undefined : message);
}

/** @param {string | undefined} requestUrl @returns {string | null} */
function pathnameFromUrl(requestUrl) {
  try {
    return new URL(requestUrl ?? "/", "http://localhost").pathname;
  } catch {
    return null;
  }
}

/** @param {import("node:http").ServerResponse} response @param {string} method @param {[string, string]} asset */
async function sendAsset(response, method, asset) {
  try {
    const body = await readFile(resolve(projectRoot, asset[0]));
    response.statusCode = 200;
    response.setHeader("Content-Type", asset[1]);
    response.setHeader("Content-Length", body.length);
    response.end(method === "HEAD" ? undefined : body);
  } catch {
    sendText(response, 500, "Unable to read application asset", method);
  }
}

/** @param {import("node:http").IncomingMessage} request @param {import("node:http").ServerResponse} response */
async function handleRequest(request, response) {
  setSecurityHeaders(response);
  const method = request.method ?? "GET";
  if (method !== "GET" && method !== "HEAD") {
    response.setHeader("Allow", "GET, HEAD");
    sendText(response, 405, "Method not allowed", method);
    return;
  }

  const pathname = pathnameFromUrl(request.url);
  if (!pathname) {
    sendText(response, 400, "Bad request", method);
    return;
  }
  const asset = publicFiles.get(pathname);
  if (!asset) {
    sendText(response, 404, "Not found", method);
    return;
  }
  await sendAsset(response, method, asset);
}

/** @returns {import("node:http").Server} */
export function createServer() {
  return createHttpServer((request, response) => {
    void handleRequest(request, response).catch(() => {
      if (response.headersSent) response.destroy();
      else
        sendText(
          response,
          500,
          "Unable to process request",
          request.method ?? "GET",
        );
    });
  });
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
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
  }
}
