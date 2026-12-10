# Security

## Implemented

- The server only maps fixed root assets and extension-allowed files below `src/`; paths reject traversal encodings, backslashes, NUL bytes, absolute-form URLs, and overlong requests.
- Responses include CSP, frame/content-type, referrer, permissions, opener/resource-policy, request-ID, and cross-domain-policy headers. HSTS is sent only in production.
- The server accepts `GET`/`HEAD`, uses request/time limits, avoids query strings in structured logs, and stores no student data.
- Progress imports are limited to 10 KB, version-checked, and passed through `normalizeProgress`; browser storage remains user-editable.

## Evidence

- `test/server.test.js` covers headers, production HSTS, request IDs, caching, compression, 304, `/healthz`, methods, URL length, 404, traversal, and logs.
- `test/progress-transfer.test.js` covers malformed, unsupported, oversized, and hostile progress data.
- `SECURITY.md` and `/.well-known/security.txt` describe reporting and scope; CodeQL runs on pushes to `main`.
- `npm audit` reported zero vulnerabilities in the last dependency audit.

## Remaining gap

- Render has not been deployed, so production headers and hosted behavior remain unverified. Local storage is not appropriate for sensitive or authoritative records.
