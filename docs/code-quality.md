# Code Quality

## Implemented

- `src/main.js` is a three-line bootstrap; UI components, routing, state, charts, quizzes, and event handlers are separated under `src/ui/`.
- Physics and progress rules are deterministic domain modules; each simulation definition is kept under `src/data/simulations/`.
- ESLint enforces the requested complexity, function/file-size, parameter, depth, and unsafe-DOM limits. `tsconfig.json` enables strict `checkJs`; Prettier verifies project-owned source and documentation.

## Evidence

- `npm run lint`
- `npm run typecheck`
- `npm run format:check`
- `test/dom.test.js` checks escaped interpolation and safe node/attribute creation.

## Remaining gap

- These repository checks do not substitute for an organizer's code-quality evaluator or an independent source review.
