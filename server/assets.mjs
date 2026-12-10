import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { dirname, extname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const publicDirectories = ["src"];
const rootAssets = [
  "index.html",
  "styles.css",
  "favicon.svg",
  "404.html",
  ".well-known/security.txt",
];
const allowedExtensions = new Set([
  ".html",
  ".css",
  ".js",
  ".svg",
  ".json",
  ".txt",
]);
const mediaTypes = new Map([
  [".html", "text/html; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".svg", "image/svg+xml"],
  [".json", "application/json; charset=utf-8"],
  [".txt", "text/plain; charset=utf-8"],
]);

/** @typedef {{ body: Buffer, etag: string }} Representation */
/** @typedef {{ body: Buffer, contentType: string, cacheControl: string, etag: string, compressible: boolean, variants: Record<string, Representation> }} PublicAsset */

/** @param {Buffer} body @returns {string} */
function strongEtag(body) {
  const digest = createHash("sha256").update(body).digest("hex");
  return `"sha256-${digest}"`;
}

/** @param {string} contentType @returns {boolean} */
function isCompressible(contentType) {
  return (
    contentType.startsWith("text/") ||
    contentType.startsWith("application/json")
  );
}

/** @param {string} relativePath @returns {string} */
function publicUrl(relativePath) {
  return `/${relativePath.split(sep).join("/")}`;
}

/** @param {string} directory @param {string} relativeDirectory @returns {Promise<string[]>} */
async function collectPublicSourceFiles(directory, relativeDirectory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relativePath = join(relativeDirectory, entry.name);
    if (entry.isDirectory()) {
      files.push(
        ...(await collectPublicSourceFiles(
          join(directory, entry.name),
          relativePath,
        )),
      );
    } else if (
      entry.isFile() &&
      allowedExtensions.has(extname(entry.name).toLowerCase())
    ) {
      files.push(relativePath);
    }
  }
  return files;
}

/** @param {string} relativePath @returns {Promise<PublicAsset>} */
async function readPublicAsset(relativePath) {
  const body = await readFile(join(projectRoot, relativePath));
  const extension = extname(relativePath).toLowerCase();
  const contentType = mediaTypes.get(extension) ?? "application/octet-stream";
  const compressible = isCompressible(contentType);
  /** @type {Record<string, Representation>} */
  const variants = {};
  if (compressible && body.length >= 128) {
    addVariant(variants, "gzip", gzipSync(body, { level: 6 }), body.length);
    const brotli = brotliCompressSync(body, {
      params: { [constants.BROTLI_PARAM_QUALITY]: 4 },
    });
    addVariant(variants, "br", brotli, body.length);
  }
  const cacheControl =
    extension === ".html"
      ? "public, max-age=0, must-revalidate"
      : "public, max-age=3600";
  return {
    body,
    contentType,
    cacheControl,
    etag: strongEtag(body),
    compressible,
    variants,
  };
}

/** @param {Record<string, Representation>} variants @param {string} name @param {Buffer} body @param {number} originalLength */
function addVariant(variants, name, body, originalLength) {
  if (body.length >= originalLength) return;
  variants[name] = { body, etag: strongEtag(body) };
}

/**
 * Preloads the fixed public asset set and compact text encodings at server startup.
 * @returns {Promise<Map<string, PublicAsset>>} URL path to immutable in-memory asset map.
 */
export async function buildPublicAssets() {
  const sourceFiles = await Promise.all(
    publicDirectories.map((directory) =>
      collectPublicSourceFiles(join(projectRoot, directory), directory),
    ),
  );
  const paths = [...rootAssets, ...sourceFiles.flat()];
  /** @type {Array<[string, PublicAsset]>} */
  const entries = await Promise.all(
    paths.map(
      async (path) =>
        /** @type {[string, PublicAsset]} */
        ([publicUrl(path), await readPublicAsset(path)]),
    ),
  );
  const assets = new Map(entries);
  const index = assets.get("/index.html");
  if (index) assets.set("/", index);
  return assets;
}
