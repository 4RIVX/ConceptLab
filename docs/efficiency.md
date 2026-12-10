# Efficiency

## Implemented

- The served app has no runtime package dependencies, accounts, remote APIs, or model calls; physics results are calculated locally.
- Graph point counts are bounded. The server precomputes compressed text representations at startup, negotiates Brotli/gzip, and uses strong ETags plus conditional `304` responses.
- Input changes update only affected result nodes rather than rebuilding the entire route.

## Evidence

- `test/physics.test.js` checks fixed and seeded model invariants.
- `test/server.test.js` verifies gzip/Brotli negotiation, ETags, and conditional requests.
- Playwright verifies the complete student path and responsive reflow.

## Remaining gap

- No representative load, memory, or latency benchmark was run; no official efficiency threshold is known.
