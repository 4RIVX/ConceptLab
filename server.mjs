import { createServer as createHttpServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const projectRoot = dirname(fileURLToPath(import.meta.url));
const publicFiles = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/favicon.svg", ["favicon.svg", "image/svg+xml"]],
  ["/styles.css", ["styles.css", "text/css; charset=utf-8"]],
  ["/src/main.js", ["src/main.js", "text/javascript; charset=utf-8"]],
  ["/src/domain/activities.js", ["src/domain/activities.js", "text/javascript; charset=utf-8"]],
  ["/src/domain/physics.js", ["src/domain/physics.js", "text/javascript; charset=utf-8"]],
  ["/src/domain/progress.js", ["src/domain/progress.js", "text/javascript; charset=utf-8"]],
  ["/src/domain/validation.js", ["src/domain/validation.js", "text/javascript; charset=utf-8"]],
  ["/src/data/simulations.js", ["src/data/simulations.js", "text/javascript; charset=utf-8"]]
]);

function setSecurityHeaders(response) {
  response.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'");
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("X-Frame-Options", "DENY");
  response.setHeader("Referrer-Policy", "no-referrer");
  response.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  response.setHeader("Cache-Control", "no-store");
}

function sendText(response, status, message, method) {
  response.statusCode = status;
  response.setHeader("Content-Type", "text/plain; charset=utf-8");
  response.end(method === "HEAD" ? undefined : message);
}

export function createServer() {
  return createHttpServer(async (request, response) => {
    setSecurityHeaders(response);
    const method = request.method ?? "GET";

    if (method !== "GET" && method !== "HEAD") {
      response.setHeader("Allow", "GET, HEAD");
      sendText(response, 405, "Method not allowed", method);
      return;
    }

    let pathname;
    try {
      pathname = new URL(request.url ?? "/", "http://localhost").pathname;
    } catch {
      sendText(response, 400, "Bad request", method);
      return;
    }

    const asset = publicFiles.get(pathname);
    if (!asset) {
      sendText(response, 404, "Not found", method);
      return;
    }

    const filePath = resolve(projectRoot, asset[0]);
    try {
      const body = await readFile(filePath);
      response.statusCode = 200;
      response.setHeader("Content-Type", asset[1]);
      response.setHeader("Content-Length", body.length);
      response.end(method === "HEAD" ? undefined : body);
    } catch {
      sendText(response, 500, "Unable to read application asset", method);
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 4173);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    console.error("PORT must be 0 (choose an available port) or an integer between 1 and 65535.");
  } else {
    const server = createServer();
    const host = process.env.HOST || "127.0.0.1";
    server.listen(port, host, () => {
      console.log(`ConceptLab is running at http://${host}:${server.address().port}`);
    });
  }
}