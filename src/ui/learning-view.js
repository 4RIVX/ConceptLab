import { getActivityReadiness } from "../domain/activities.js";
import { formatNumber, el } from "./dom.js";
import { renderQuiz } from "./quiz.js";

/** @typedef {import("../data/simulations.js").SimulationDefinition} SimulationDefinition */
/** @typedef {import("../domain/progress.js").ProgressData} ProgressData */
/** @typedef {import("./state.js").AppState} AppState */
/** @typedef {ReturnType<typeof import("../domain/model.js").runSimulationModel>} SimulationResult */
/** @typedef {Extract<SimulationResult, { range: number }>} ProjectileResult */
/** @typedef {Extract<SimulationResult, { force: number }>} NetForceResult */
/** @typedef {Extract<SimulationResult, { period: number }>} PendulumResult */

/** @param {string} label @param {string} value @param {string} unit @param {string} [hint] @returns {HTMLElement} */
function metric(label, value, unit, hint = "") {
  return el("article", { className: "metric-card" }, [
    el("span", { className: "metric-label" }, [label]),
    el("strong", { className: "metric-value" }, [
      value,
      el("small", {}, [unit]),
    ]),
    hint ? el("span", { className: "metric-hint" }, [hint]) : null,
  ]);
}

/** @param {SimulationDefinition} simulation @param {SimulationResult} result @returns {HTMLElement[]} */
export function renderMetrics(simulation, result) {
  if (simulation.id === "projectile")
    return projectileMetrics(/** @type {ProjectileResult} */ (result));
  if (simulation.id === "forces")
    return forceMetrics(/** @type {NetForceResult} */ (result));
  return pendulumMetrics(/** @type {PendulumResult} */ (result));
}

/** @param {ProjectileResult} result */
function projectileMetrics(result) {
  return [
    metric("Horizontal range", formatNumber(result.range), "m"),
    metric("Maximum height", formatNumber(result.maxHeight), "m"),
    metric("Flight time", formatNumber(result.flightTime), "s"),
  ];
}

/** @param {NetForceResult} result */
function forceMetrics(result) {
  return [
    metric(
      "Acceleration",
      formatNumber(result.acceleration),
      "m/s²",
      "Fₙₑₜ ÷ m",
    ),
    metric("Final velocity", formatNumber(result.finalVelocity), "m/s"),
    metric("Displacement", formatNumber(result.displacement), "m", "From rest"),
  ];
}

/** @param {PendulumResult} result */
function pendulumMetrics(result) {
  return [
    metric("Period", formatNumber(result.period), "s", "2π√(L/g)"),
    metric(
      "Maximum speed",
      formatNumber(result.maxSpeed),
      "m/s",
      "At the lowest point",
    ),
    metric("Angular frequency", formatNumber(result.angularFrequency), "rad/s"),
  ];
}

/** @param {SimulationDefinition} simulation @param {SimulationResult} result @returns {string} */
export function explanationFor(simulation, result) {
  if (simulation.id === "projectile")
    return projectileExplanation(/** @type {ProjectileResult} */ (result));
  if (simulation.id === "forces")
    return forceExplanation(/** @type {NetForceResult} */ (result));
  return "For small release angles, period is approximately T = 2π√(L/g), so bob mass does not affect swing time. Increasing length makes the period longer. The bob reaches its greatest speed at the bottom, where gravitational potential energy has become kinetic energy.";
}

/** @param {ProjectileResult} result */
function projectileExplanation(result) {
  return `Horizontal speed is ${formatNumber(result.horizontalSpeed)} m/s and vertical speed is ${formatNumber(result.verticalSpeed)} m/s. Gravity changes vertical velocity while horizontal velocity stays constant in this ideal model. The object lands after ${formatNumber(result.flightTime)} s. At level launch and landing, 45° maximizes range; a raised launch point can shift that optimum.`;
}

/** @param {NetForceResult} result */
function forceExplanation(result) {
  const direction =
    result.force === 0
      ? "With zero net force, acceleration is zero."
      : `The sign of ${formatNumber(result.force, 1)} N sets direction: acceleration is ${formatNumber(result.acceleration)} m/s².`;
  return `${direction} Newton’s second law gives a = Fₙₑₜ/m, so changing force scales acceleration directly and changing mass scales it inversely. From rest under constant acceleration, velocity changes linearly and displacement follows Δx = ½at².`;
}

/** @param {SimulationDefinition} simulation @param {AppState} state @param {ProgressData} progress @returns {HTMLElement} */
export function renderActivitySection(simulation, state, progress) {
  const observations = state.activityObservations[simulation.id] ?? {};
  const readiness = getActivityReadiness(simulation, observations);
  const done = progress.completedActivities.includes(simulation.id);
  const steps = simulation.activity.steps.map((step, index) =>
    renderActivityStep(simulation, state, step, index),
  );
  return el(
    "section",
    { className: "activity-section", "aria-labelledby": "activity-title" },
    [
      renderActivityCopy(simulation, steps, readiness, done),
      renderFormulaCard(simulation),
    ],
  );
}

/** @param {SimulationDefinition} simulation @param {HTMLElement[]} steps @param {{ ready: boolean, message: string }} readiness @param {boolean} done */
function renderActivityCopy(simulation, steps, readiness, done) {
  const button = el(
    "button",
    {
      className: `button ${done ? "button-complete" : "button-dark"}`,
      type: "button",
      "data-action": "complete-activity",
      "data-focus-key": "complete",
      disabled: done || !readiness.ready,
    },
    [activityButtonText(done, readiness.ready)],
  );
  const message = done
    ? "Your completion is saved on this device."
    : readiness.message;
  return el("div", { className: "activity-copy" }, [
    el("span", { className: "eyebrow" }, ["GUIDED EXPERIMENT · 3 STEPS"]),
    el("h2", { id: "activity-title" }, [simulation.activity.title]),
    el("p", {}, [simulation.activity.goal]),
    el("ol", { className: "activity-steps" }, steps),
    button,
    el(
      "p",
      {
        className: "activity-feedback",
        id: "activity-feedback",
        role: "status",
      },
      [message],
    ),
  ]);
}

/** @param {boolean} done @param {boolean} ready */
function activityButtonText(done, ready) {
  if (done) return "Activity completed ✓";
  return ready ? "Mark activity complete →" : "Run guided steps to unlock";
}

/** @param {SimulationDefinition} simulation */
function renderFormulaCard(simulation) {
  return el("aside", { className: "formula-card" }, [
    el("span", { className: "panel-kicker" }, ["THE MODEL"]),
    el("p", { className: "formula" }, [simulation.formula]),
    el("p", {}, [
      "These are deterministic calculations. Change one input at a time to see cause and effect.",
    ]),
  ]);
}

/** @param {SimulationDefinition} simulation @param {AppState} state @param {string} step @param {number} index */
function renderActivityStep(simulation, state, step, index) {
  const checkpoint = simulation.activity.checkpoints[index];
  if (!checkpoint) return el("li", {}, [step]);
  const observation =
    state.activityObservations[simulation.id]?.[checkpoint.id];
  const label = activityCheckpointText(simulation, checkpoint, observation);
  return el("li", {}, [
    step,
    el(
      "span",
      {
        className: `activity-checkpoint-status${observation ? " checkpoint-recorded" : ""}`,
        "data-activity-check": checkpoint.id,
      },
      [label],
    ),
  ]);
}

/** @param {SimulationDefinition} simulation @param {import("../data/simulations.js").ActivityCheckpoint} checkpoint @param {{ resultValue: number } | undefined} observation */
function activityCheckpointText(simulation, checkpoint, observation) {
  if (observation)
    return `✓ Trial recorded: ${formatNumber(observation.resultValue)} ${simulation.prediction.unit}`;
  return checkpoint.requiresPrediction
    ? "○ Save a prediction, then run these settings"
    : "○ Run this setup to record it";
}

/** @param {SimulationDefinition} simulation @param {AppState} state @param {ProgressData} progress @returns {HTMLElement} */
export function renderAssessment(simulation, state, progress) {
  const best = progress.bestQuizzes[simulation.id];
  const score = best ? `${best.correct} / ${best.total}` : "—";
  const accuracy = best ? Math.round((best.correct / best.total) * 100) : 0;
  return el("section", { className: "assessment-section" }, [
    renderQuiz(
      simulation,
      state.quizResults[simulation.id],
      state.selectedAnswers[simulation.id] ?? {},
    ),
    el("aside", { className: "learning-progress-card" }, [
      el("span", { className: "panel-kicker" }, ["YOUR LEARNING"]),
      el("strong", {}, [score]),
      el("span", {}, ["Best knowledge check"]),
      el(
        "progress",
        {
          className: "mini-progress",
          max: 100,
          value: accuracy,
          "aria-label": "Best knowledge check accuracy",
        },
        [`${accuracy}%`],
      ),
      el("a", { href: "#progress" }, ["View all progress →"]),
    ]),
  ]);
}
