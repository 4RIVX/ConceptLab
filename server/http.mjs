/** @typedef {import("./assets.mjs").PublicAsset} PublicAsset */
const MAX_URL_LENGTH = 2048;
const LOCAL_ORIGIN = "http://localhost";
const HEALTH_BODY = JSON.stringify({ status: "ok" });

/** @param {import("node:http").ServerResponse} response @param {string} requestId @param {boolean} production @returns {void} */
export function setSecurityHeaders(response, requestId, production) {
  response.setHeader("X-Request-Id", requestId);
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
  response.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  response.setHeader("X-Permitted-Cross-Domain-Policies", "none");
  if (production)
    response.setHeader(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains",
    );
}

/** @param {string | undefined} requestUrl @returns {string} */
export function requestPathForLog(requestUrl) {
  return (requestUrl ?? "/").split("?", 1)[0].slice(0, MAX_URL_LENGTH) || "/";
}

/** @param {string} path @returns {boolean} */
function containsUnsafePath(path) {
  return (
    path.includes("..") ||
    path.includes("\\") ||
    path.includes("\0") ||
    /%2e/i.test(path)
  );
}

/** @param {string} requestUrl @returns {string | null} */
function resolvePublicPath(requestUrl) {
  const rawPath = requestUrl.split("?", 1)[0] || "/";
  if (containsUnsafePath(rawPath)) return null;
  try {
    const parsed = new URL(rawPath, LOCAL_ORIGIN);
    if (parsed.origin !== LOCAL_ORIGIN) return null;
    const decodedPath = decodeURIComponent(parsed.pathname);
    return containsUnsafePath(decodedPath) ? null : parsed.pathname;
  } catch {
    return null;
  }
}

/** @param {import("node:http").ServerResponse} response @param {{ status: number, body: string, method: string, contentType?: string, cacheControl?: string }} options @returns {void} */
export function sendText(
  response,
  {
    status,
    body,
    method,
    contentType = "text/plain; charset=utf-8",
    cacheControl = "no-store",
  },
) {
  response.statusCode = status;
  response.setHeader("Cache-Control", cacheControl);
  response.setHeader("Content-Type", contentType);
  response.setHeader("Content-Length", Buffer.byteLength(body));
  response.end(method === "HEAD" ? undefined : body);
}

/** @param {string} header @param {string} encoding @returns {number} */
function encodingQuality(header, encoding) {
  const entries = header.split(",").map((entry) => entry.trim().toLowerCase());
  const explicit = entries.find((entry) => entry.split(";")[0] === encoding);
  const wildcard = entries.find((entry) => entry.split(";")[0] === "*");
  const selected = explicit ?? wildcard;
  if (!selected) return 0;
  const quality = selected
    .split(";")
    .find((value) => value.trim().startsWith("q="));
  if (!quality) return 1;
  const parsed = Number(quality.trim().slice(2));
  return Number.isFinite(parsed) ? Math.min(1, Math.max(0, parsed)) : 0;
}

/** @typedef {{ name: string, body: Buffer, etag: string, quality: number }} EncodingCandidate */

/** @param {string} name @param {import("./assets.mjs").Representation | undefined} representation @param {string} header @returns {EncodingCandidate | null} */
function encodingCandidate(name, representation, header) {
  if (!representation) return null;
  const quality = encodingQuality(header, name);
  return quality > 0 ? { name, ...representation, quality } : null;
}

/** @param {string | string[] | undefined} header @param {PublicAsset} asset @returns {{ name: string, body: Buffer, etag: string } | null} */
function selectEncoding(header, asset) {
  if (!header || !asset.compressible) return null;
  const value = Array.isArray(header) ? header.join(",") : header;
  const candidates = [
    encodingCandidate("br", asset.variants.br, value),
    encodingCandidate("gzip", asset.variants.gzip, value),
  ].filter((candidate) => candidate !== null);
  if (!candidates.length) return null;
  const selected = candidates.reduce((best, candidate) =>
    candidate.quality > best.quality ? candidate : best,
  );
  return { name: selected.name, body: selected.body, etag: selected.etag };
}

/** @param {string | string[] | undefined} header @param {string} etag @returns {boolean} */
function etagMatches(header, etag) {
  const value = Array.isArray(header) ? header.join(",") : (header ?? "");
  return value
    .split(",")
    .some((candidate) => candidate.trim() === "*" || candidate.trim() === etag);
}

/** @param {import("node:http").ServerResponse} response @param {PublicAsset} asset @param {{ name: string, body: Buffer, etag: string } | null} encoded @returns {void} */
function setAssetHeaders(response, asset, encoded) {
  response.setHeader("Cache-Control", asset.cacheControl);
  response.setHeader("Content-Type", asset.contentType);
  if (asset.compressible) response.setHeader("Vary", "Accept-Encoding");
  response.setHeader("ETag", encoded?.etag ?? asset.etag);
  if (encoded) response.setHeader("Content-Encoding", encoded.name);
}

/** @param {import("node:http").ServerResponse} response */
function respondNotModified(response) {
  response.statusCode = 304;
  response.removeHeader("Content-Length");
  response.end();
}

/** @param {import("node:http").ServerResponse} response @param {import("node:http").IncomingMessage} request @param {string} method @param {PublicAsset} asset @returns {void} */
function sendAsset(response, request, method, asset) {
  const encoded = selectEncoding(request.headers["accept-encoding"], asset);
  const body = encoded?.body ?? asset.body;
  setAssetHeaders(response, asset, encoded);
  if (
    etagMatches(request.headers["if-none-match"], encoded?.etag ?? asset.etag)
  )
    return respondNotModified(response);
  response.statusCode = 200;
  response.setHeader("Content-Length", body.length);
  response.end(method === "HEAD" ? undefined : body);
}

/** @param {import("node:http").ServerResponse} response @param {string} method @param {PublicAsset | undefined} notFound */
function sendNotFound(response, method, notFound) {
  if (notFound) {
    response.statusCode = 404;
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("Content-Type", notFound.contentType);
    response.setHeader("Content-Length", notFound.body.length);
    response.end(method === "HEAD" ? undefined : notFound.body);
    return;
  }
  sendText(response, { status: 404, body: "Not found", method });
}

/** @param {import("node:http").IncomingMessage} request @param {import("node:http").ServerResponse} response @param {string} requestUrl @param {string} method @returns {boolean} */
function rejectInvalidRequest(request, response, requestUrl, method) {
  if (requestUrl.length > MAX_URL_LENGTH) {
    sendText(response, { status: 414, body: "URI too long", method });
    return true;
  }
  if (method !== "GET" && method !== "HEAD") {
    response.setHeader("Allow", "GET, HEAD");
    sendText(response, { status: 405, body: "Method not allowed", method });
    return true;
  }
  return false;
}

/** @param {{ request: import("node:http").IncomingMessage, response: import("node:http").ServerResponse, method: string, pathname: string | null, assets: Map<string, PublicAsset> }} requestContext @returns {void} */
function servePublicPath({ request, response, method, pathname, assets }) {
  if (!pathname) return sendNotFound(response, method, assets.get("/404.html"));
  if (pathname === "/healthz") {
    sendText(response, {
      status: 200,
      body: HEALTH_BODY,
      method,
      contentType: "application/json; charset=utf-8",
      cacheControl: "public, max-age=0, must-revalidate",
    });
    return;
  }
  const asset = assets.get(pathname);
  if (!asset) return sendNotFound(response, method, assets.get("/404.html"));
  sendAsset(response, request, method, asset);
}

/** @param {import("node:http").IncomingMessage} request @param {import("node:http").ServerResponse} response @param {Map<string, PublicAsset>} assets @returns {Promise<void>} */
export async function handleRequest(request, response, assets) {
  const method = request.method ?? "GET";
  const requestUrl = request.url ?? "/";
  if (rejectInvalidRequest(request, response, requestUrl, method)) return;
  servePublicPath({
    request,
    response,
    method,
    pathname: resolvePublicPath(requestUrl),
    assets,
  });
}
