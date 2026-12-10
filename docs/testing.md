# Testing

## Implemented

- `node:test` covers physics golden values, seeded properties, input boundaries, progress normalization/transfers, recommendations, safe DOM helpers, and server behavior.
- Playwright covers library filtering, each lab, predictions, runs, guided completion, quizzes, saved progress, import/export/reset, corrupted-storage recovery, and a keyboard-only path.
- Axe scans six routes at 320px, 640px, and 1280px in light and dark color schemes.
- `npm run verify` runs lint, strict type-check, formatting, unit tests with coverage thresholds, and browser tests.

## Evidence

- Latest recorded run: **39 unit tests passed**, **6 Playwright tests passed**, **97.71% line coverage**, and **89.39% branch coverage** against 90%/85% thresholds.
- Re-run `npm run verify` for current results; do not treat these local metrics as an organizer score.

## Remaining gap

- The deployed Render service and a manual screen-reader session have not been tested.
