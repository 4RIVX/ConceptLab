# ConceptLab

**Learn by Experimenting.**

ConceptLab is a small, responsive physics laboratory for students and self-learners. It turns three focused concepts into guided browser experiments: projectile motion, Newton’s second law, and pendulum motion.

## Run locally

Requires Node.js 20 or newer. The application has no external package dependencies, account requirement, API key, or network service.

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

Each calculation lives in `src/domain/physics.js` and is unit-tested. The learning prompts and controls live in `src/data/simulations.js` so the scientific content is inspectable separately from rendering.

## Scope selection

Physics was selected to keep all simulations in one subject while still offering different kinds of evidence: a two-dimensional projectile path, signed force-driven motion, and periodic oscillation. The deterministic models have visible variables and closed-form expectations that can be unit-tested. Electronics/Ohm’s law was considered but excluded because it would broaden the required single-subject scope; Mathematics and Computer Science offer viable alternatives, but their published examples do not establish an official judging preference. This is a product-fit decision, not a score prediction.

## Project structure

- `index.html`, `styles.css` — accessible single-page shell and responsive presentation.
- `src/main.js` — hash navigation, experiment controls, graphs/diagrams, quiz feedback, and the learning workflow.
- `src/domain/physics.js` — validated, deterministic physics functions.
- `src/domain/activities.js`, `src/domain/progress.js`, `src/domain/validation.js` — evidence-based guided activity checkpoints, bounded local progress, quiz grading, and stepped input validation.
- `src/data/simulations.js` — three lab definitions, activities, assumptions, and checks.
- `server.mjs` — minimal loopback static server with an explicit public-file allowlist and defensive headers.
- `test/` — physics, learning/progress, and static-server tests.
- `SCORING_MATRIX.md` — criteria-to-feature-to-evidence alignment and rubric-source limitations.
- `DEMO_GUIDE.md` — concise walkthrough and verification commands.

## Quality checks

```powershell
npm test
npm run verify
```

The server serves only the application shell, stylesheet, and explicitly listed ES modules. It accepts `GET` and `HEAD` only. No student inputs are transmitted to a server. Local storage can be edited by the device owner, so it must not be used for sensitive or authoritative records.

## Competition scoring and readiness

The exact competition edition and its official rules were not included with the supplied **Interactive Experiential Learning Platform** brief, and public searches did not establish an exact official event-page match. The six dimensions in `SCORING_MATRIX.md` are the dimensions you asked us to target; official PromptWars Virtual Challenge 3 and 4 explainers publish them for different briefs, not this education task. We have not located official weights for this brief and do not claim an organizer score or expected rank.

PromptWars In-person Pune (April 25, 2026) is a plausible related event: its official archive lists an adaptive-learning-assistant podium, and the event page describes a 2–3 hour Antigravity build and live demos. Its judging language is problem-solving, prompt quality/architectural elegance, and live pitch—not the Virtual Challenge 3/4 six dimensions—and it does not publish weights or scores. The available sources do not prove this supplied brief is that Pune challenge, and the archive does not provide a scored top-ten cohort or verified submission repositories. No unsubmitted/zero-score projects were treated as leaders. Historical findings inform general engineering choices only; they do not show that any ConceptLab feature causes a score increase.

Before submitting, confirm the exact event’s current rubric, weights, deadline, attempt rules, deployment and presentation requirements. Then test the deployed URL on the target browsers, capture evidence for each criterion, and rehearse the steps in `DEMO_GUIDE.md`. Automated browser E2E and deployed-host verification are not included in this repository yet.
