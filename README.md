# ConceptLab

**Learn by Experimenting.**

ConceptLab helps students move from memorizing concepts to understanding them by experimenting and seeing results. It is a focused, browser-based Physics learning platform for school and college students, teachers, and self-learners; its deterministic models require no lab equipment, account, API key, or external runtime service.

## How this meets the brief

| Problem-statement requirement                                                        | Implementation                                                                                                            | Evidence                                                                                                          |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| “Organize simulations by subject, topic, and difficulty.”                            | The library presents three Physics labs with topic and difficulty metadata.                                               | `src/data/simulations/`; `src/ui/library-view.js`; `test/alignment.test.js`                                       |
| “Allow students to change meaningful variables.”                                     | Each lab has bounded sliders and synchronized numeric inputs with units.                                                  | `src/ui/controls-view.js`; `src/domain/validation.js`; keyboard E2E                                               |
| “Show outcomes through animations, graphs, diagrams, or calculated values.”          | Deterministic models update charts, diagrams, result metrics, visible summaries, and data tables.                         | `src/domain/physics.js`; `src/ui/charts.js`; `test/physics.test.js`                                               |
| “Give students goals, experimental steps, and questions that encourage exploration.” | Three checkpoint activities require recorded runs; the first-visit tour is skippable.                                     | `src/domain/activities.js`; `src/ui/tour-view.js`; `test/activities.test.js`; Playwright E2E                      |
| “Explain why results change and provide hints when students get stuck.”              | Formula-based explanations, misconception callouts, prediction comparisons, quiz explanations, and rule-based next steps. | `src/ui/learning-view.js`; `src/ui/prediction-view.js`; `src/domain/recommendations.js`; `test/alignment.test.js` |
| “Support standard laptop and mobile browsers without special equipment.”             | Responsive single-page app, browser-only storage, and no runtime dependencies.                                            | `styles.css`; `test-e2e/accessibility.spec.js`; Render Blueprint                                                  |

The chosen vertical is **education, focused on Physics**. Projectile motion, net force, and pendulum motion demonstrate different relationships while keeping one subject and compact, testable models. Teacher authoring and LMS integrations are intentionally outside this MVP.

## Run locally

Requires Node.js `20.20.0` as pinned in `.node-version` (supported range: `20.19.x` through Node 20). Development checks use dev-only dependencies; `npm start` serves the dependency-free app.

```powershell
npm run start
```

Open <http://127.0.0.1:4173>.

## Deploy to Render

The repository includes a `render.yaml` Blueprint for a free Node 20 web service. In the Render Dashboard, create a Blueprint from this repository and deploy the `main` branch. The build runs `npm ci --include=dev && npm run verify`; Render then starts the app with its assigned `PORT` and `HOST` settings and checks `/healthz`. The server keeps its loopback-only default for local runs.

Render free web services spin down after 15 minutes without traffic and can take about a minute to wake on the next request. ConceptLab does not write user data to the service filesystem: learning progress is stored in each student's browser `localStorage`.

## Student workflow

1. Explore the concept library by topic, difficulty, or search.
2. Read the learning objective and model assumptions.
3. Predict a result, change a meaningful input, and run the experiment.
4. Compare the prediction with the live graph, diagram, and calculated values.
5. Complete a guided investigation and answer explanation-based knowledge checks.
6. Review activity and quiz progress saved locally in the same browser.

Progress is stored in browser `localStorage`; it is not an account, secure record, or cross-device sync. The physics simulations use deterministic calculations, not AI-generated results. Each model states its simplifying assumptions in the interface.

## Simulations and models

| Lab                  | Core model                                                                     | Key outputs                                                      | Assumptions                                                                           |
| -------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Projectile motion    | Constant-acceleration kinematics with a quadratic ground-intersection solution | Path, flight time, range, maximum height                         | No air resistance; constant `g = 9.81 m/s²`; controls specify launch angle and height |
| Force & acceleration | `a = Fₙₑₜ/m`, starting from rest under constant net force                      | Acceleration, velocity, signed displacement, velocity-time graph | One-dimensional; no friction; constant net force                                      |
| Pendulum motion      | `T ≈ 2π√(L/g)`, `ω = √(g/L)`                                                   | Period, angular frequency, maximum speed, angle-time graph       | Small-angle approximation (release angle ≤20°); no pivot friction or air resistance   |

## Project structure

- `index.html`, `styles.css` — accessible single-page shell and responsive presentation.
- `src/main.js` — three-line entry point; application modules are separated under `src/ui/`.
- `src/domain/` — deterministic physics, validation, guided checkpoints, normalized progress, transfers, and recommendations.
- `src/data/simulations/` — one inspectable definition per Physics lab; `src/data/simulations.js` exports the catalog.
- `server.mjs`, `server/assets.mjs`, `server/http.mjs` — dependency-free static delivery, fixed-root asset discovery, and response/security behavior.
- `test/`, `test-e2e/` — unit/property/boundary tests and Playwright user journeys, route accessibility, and keyboard checks.
- `docs/` — concise evidence notes for the six requested evaluation dimensions.
- `SCORING_MATRIX.md` — factual six-target mapping; it does not claim official weights or a score.
- `DEMO_GUIDE.md` — concise walkthrough and verification commands.

## Architecture

```mermaid
flowchart LR
  Browser[Browser UI] --> UI[src/ui modules]
  UI --> Domain[src/domain models]
  UI --> Catalog[src/data/simulations]
  UI --> LocalStorage[Browser localStorage]
  Browser --> StaticServer[Node static server]
  StaticServer --> StaticAssets[Fixed root assets and src files]
```

## Quality checks

```powershell
npm test
npm run verify
```

The last verified run passed 39 Node tests and 6 Playwright E2E tests. `c8` measured **97.71% line coverage** and **89.39% branch coverage** against the configured minimums of 90% and 85%. Accessibility tests ran axe on 36 route/theme/viewport combinations and passed; 320px and 640px viewports represent narrow and high-zoom reflow widths, not a native browser-zoom control.

The static server serves only fixed root assets and files under `src/` with an extension allowlist. It accepts `GET` and `HEAD` only. Student inputs and learning records are not sent to or stored by the server. Browser `localStorage` is editable by the device owner and is not suitable for sensitive or authoritative records. JSON progress imports are validated and capped at 10 KB.

## Competition scoring and readiness

The six targets are the user-provided evaluation parameters: Code Quality, Security, Efficiency, Testing, Accessibility, and Problem Statement Alignment. The exact competition edition, official rubric, weights, deadline, and judging method have not been established for this brief. See `SCORING_MATRIX.md` for evidence and gaps; no organizer score or rank is claimed.

The Render Blueprint is ready, but a Render service has not been created or deployed; **no public deployment URL is available yet**. Deployment headers and behavior must still be checked on the actual hosted service. Known omissions include teacher authoring, LMS integration, live equipment, cross-device accounts, and an offline service worker.

Use the walkthrough in `DEMO_GUIDE.md` for a concise local demonstration. Confirm the exact event’s rules, submission artifacts, and official rubric before submission.
