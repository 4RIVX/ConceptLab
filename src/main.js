import { SIMULATIONS, getSimulation } from "./data/simulations.js";
import { getActivityReadiness, predictionMatchesInputs, recordActivityRun } from "./domain/activities.js";
import { simulateNetForce, simulatePendulum, simulateProjectile } from "./domain/physics.js";
import { isSteppedValueInRange } from "./domain/validation.js";
import {
  completeActivity,
  emptyProgress,
  evaluateAnswer,
  readProgress,
  recordQuiz,
  recordRun,
  writeProgress
} from "./domain/progress.js";

const app = document.querySelector("#app");
const progress = readProgress();
const state = {
  controls: {},
  predictions: {},
  activityObservations: {},
  selectedAnswers: {},
  quizResults: {},
  runCounts: {},
  storageAvailable: true,
  search: "",
  difficulty: "All levels"
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function number(value, digits = 2) {
  if (!Number.isFinite(value) || Math.abs(value) < 10 ** (-digits) / 2) return "0";
  return Number(value.toFixed(digits)).toString();
}

function route() {
  const [page, identifier] = location.hash.replace(/^#/, "").split("/");
  if (page === "lab" && getSimulation(identifier)) return { page, identifier };
  if (page === "progress" || page === "about") return { page };
  return { page: "library" };
}

function saveProgress() {
  const saved = writeProgress(progress);
  state.storageAvailable = saved;
  document.querySelectorAll("#storage-notice").forEach((notice) => {
    notice.textContent = storageNoticeText();
  });
  return saved;
}

function storageNoticeText() {
  return state.storageAvailable
    ? "Progress is stored on this device only."
    : "Progress is available for this session, but this browser did not allow local storage.";
}

function ensureControls(simulation) {
  if (!state.controls[simulation.id]) {
    state.controls[simulation.id] = Object.fromEntries(simulation.controls.map((control) => [control.key, control.value]));
  }
  return state.controls[simulation.id];
}

function controlValueIsValid(value, specification) {
  return isSteppedValueInRange(value, specification.min, specification.max, specification.step);
}

function getResult(simulation, values) {
  if (simulation.id === "projectile") return simulateProjectile({ ...values, gravity: 9.81, steps: 48 });
  if (simulation.id === "forces") return simulateNetForce(values);
  return simulatePendulum({ ...values, gravity: 9.81, steps: 64 });
}

function metric(label, value, unit, hint = "") {
  return `<article class="metric-card"><span class="metric-label">${escapeHtml(label)}</span><strong class="metric-value">${escapeHtml(value)}<small>${escapeHtml(unit)}</small></strong>${hint ? `<span class="metric-hint">${escapeHtml(hint)}</span>` : ""}</article>`;
}

function chartAxes({ width = 660, height = 330, xLabel, yLabel, xMax, yMin = 0, yMax }) {
  const left = 64;
  const right = width - 18;
  const top = 24;
  const bottom = height - 48;
  const x = (value) => left + (value / (xMax || 1)) * (right - left);
  const y = (value) => bottom - ((value - yMin) / (yMax - yMin || 1)) * (bottom - top);
  const midY = (yMin <= 0 && yMax >= 0) ? y(0) : bottom;
  return {
    x,
    y,
    markup: `<line class="chart-axis" x1="${left}" y1="${top}" x2="${left}" y2="${bottom}"/><line class="chart-axis" x1="${left}" y1="${midY}" x2="${right}" y2="${midY}"/><line class="chart-grid" x1="${left}" y1="${top}" x2="${right}" y2="${top}"/><text class="chart-tick" x="${left}" y="${height - 18}">0</text><text class="chart-tick" x="${right}" y="${height - 18}" text-anchor="end">${escapeHtml(number(xMax, 1))}</text><text class="chart-label" x="${(left + right) / 2}" y="${height - 5}" text-anchor="middle">${escapeHtml(xLabel)}</text><text class="chart-label" x="16" y="${top + 8}">${escapeHtml(yLabel)}</text>`
  };
}

function projectileChart(result) {
  const yMax = Math.max(1, result.maxHeight * 1.16);
  const axes = chartAxes({ xLabel: "Distance (m)", yLabel: "Height (m)", xMax: result.range, yMax });
  const points = result.points.map((point) => `${axes.x(point.x).toFixed(1)},${axes.y(point.y).toFixed(1)}`).join(" ");
  return `<svg class="simulation-svg chart-svg" viewBox="0 0 660 330" role="img" aria-label="Projectile path: ${escapeHtml(number(result.range))} metres horizontal range and ${escapeHtml(number(result.maxHeight))} metres maximum height">
    <title>Projectile trajectory</title><desc>Height above the ground plotted against horizontal distance. The path is calculated without air resistance.</desc>
    ${axes.markup}<polyline class="chart-line chart-line-amber" points="${points}"/><circle class="chart-endpoint" cx="${axes.x(result.range).toFixed(1)}" cy="${axes.y(0).toFixed(1)}" r="5"/><text class="chart-note" x="${Math.min(axes.x(result.range) - 8, 560)}" y="${Math.max(axes.y(result.maxHeight) - 10, 20)}">apex</text>
  </svg>`;
}

function velocityChart(result) {
  const min = Math.min(0, result.finalVelocity);
  const max = Math.max(0, result.finalVelocity);
  const padding = Math.max((max - min) * 0.18, 0.75);
  const axes = chartAxes({ xLabel: "Time (s)", yLabel: "Velocity (m/s)", xMax: result.duration, yMin: min - padding, yMax: max + padding });
  const points = `${axes.x(0)},${axes.y(0)} ${axes.x(result.duration)},${axes.y(result.finalVelocity)}`;
  return `<svg class="simulation-svg chart-svg" viewBox="0 0 660 330" role="img" aria-label="Velocity-time graph from zero to ${escapeHtml(number(result.finalVelocity))} metres per second over ${escapeHtml(number(result.duration, 1))} seconds">
    <title>Velocity over time</title><desc>A straight line shows constant acceleration from rest.</desc>
    ${axes.markup}<polyline class="chart-line chart-line-blue" points="${points}"/><circle class="chart-endpoint chart-endpoint-blue" cx="${axes.x(result.duration)}" cy="${axes.y(result.finalVelocity)}" r="5"/>
  </svg>`;
}

function pendulumChart(result) {
  const amplitude = Math.max(result.angle * 1.2, 1);
  const axes = chartAxes({
    xLabel: "Time (s)",
    yLabel: "Angle (°)",
    xMax: result.period,
    yMin: -amplitude,
    yMax: amplitude
  });
  const points = result.points.map((point) => `${axes.x(point.time).toFixed(1)},${axes.y(point.angle).toFixed(1)}`).join(" ");
  return `<svg class="simulation-svg chart-svg" viewBox="0 0 660 330" role="img" aria-label="Small-angle pendulum displacement from ${escapeHtml(number(result.angle, 1))} degrees over one ${escapeHtml(number(result.period))} second period">
    <title>Pendulum angle over one period</title><desc>A cosine curve models angular displacement in the small-angle approximation.</desc>
    ${axes.markup}<polyline class="chart-line chart-line-amber" points="${points}"/>
  </svg>`;
}

function forceDiagram(result) {
  const direction = Math.sign(result.force);
  const start = direction < 0 ? 218 : 302;
  const end = direction < 0 ? 100 : 420;
  const mid = (start + end) / 2;
  return `<svg class="simulation-svg force-diagram" viewBox="0 0 520 230" role="img" aria-label="A ${escapeHtml(number(result.mass, 1))} kilogram block with a net force of ${escapeHtml(number(result.force, 1))} newtons and acceleration of ${escapeHtml(number(result.acceleration))} metres per second squared">
    <title>Net force on a block</title><desc>The arrow direction follows the sign of the applied net force. The block starts from rest on a frictionless surface.</desc>
    <line class="ground-line" x1="52" y1="174" x2="468" y2="174"/><rect class="force-block" x="218" y="111" width="84" height="62" rx="8"/><text class="block-label" x="260" y="148" text-anchor="middle">${escapeHtml(number(result.mass, 1))} kg</text>
    ${direction === 0 ? "<text class=\"zero-force-label\" x=\"260\" y=\"85\" text-anchor=\"middle\">Balanced · no acceleration</text>" : `<line class="force-arrow" x1="${start}" y1="85" x2="${end}" y2="85"/><path class="force-arrow-head" d="${direction < 0 ? `M ${end} 85 l 13 -8 v 16 z` : `M ${end} 85 l -13 -8 v 16 z`}"/><text class="force-label" x="${mid}" y="68" text-anchor="middle">${escapeHtml(number(Math.abs(result.force), 1))} N net force</text>`}
    <text class="diagram-caption" x="260" y="207" text-anchor="middle">Constant force · starts at rest</text>
  </svg>`;
}

function getPlot(simulation, result) {
  if (simulation.id === "projectile") return projectileChart(result);
  if (simulation.id === "forces") return `<div class="force-visuals">${forceDiagram(result)}${velocityChart(result)}</div>`;
  return pendulumChart(result);
}

function getMetrics(simulation, result) {
  if (simulation.id === "projectile") {
    return [
      metric("Horizontal range", number(result.range), "m"),
      metric("Maximum height", number(result.maxHeight), "m"),
      metric("Flight time", number(result.flightTime), "s")
    ].join("");
  }
  if (simulation.id === "forces") {
    return [
      metric("Acceleration", number(result.acceleration), "m/s²", "Fₙₑₜ ÷ m"),
      metric("Final velocity", number(result.finalVelocity), "m/s"),
      metric("Displacement", number(result.displacement), "m", "From rest")
    ].join("");
  }
  return [
    metric("Period", number(result.period), "s", "2π√(L/g)"),
    metric("Maximum speed", number(result.maxSpeed), "m/s", "At the lowest point"),
    metric("Angular frequency", number(result.angularFrequency), "rad/s")
  ].join("");
}

function getExplanation(simulation, result) {
  if (simulation.id === "projectile") {
    return `The horizontal component is ${number(result.horizontalSpeed)} m/s and the vertical component is ${number(result.verticalSpeed)} m/s. Gravity changes the vertical velocity, while the horizontal velocity stays constant in this ideal model. The object lands after ${number(result.flightTime)} s. At level launch and landing, 45° maximizes range; a raised launch point can shift that optimum.`;
  }
  if (simulation.id === "forces") {
    const direction = result.force === 0 ? "With zero net force, acceleration is zero." : `The sign of ${number(result.force, 1)} N sets the direction: acceleration is ${number(result.acceleration)} m/s².`;
    return `${direction} Newton’s second law gives a = Fₙₑₜ/m, so changing force scales acceleration directly and changing mass scales it inversely. Starting from rest with constant acceleration, velocity changes linearly with time and displacement follows Δx = ½at².`;
  }
  return `For small release angles, the period is approximately T = 2π√(L/g), so bob mass does not affect the time for a swing. Increasing length makes the period longer. The bob reaches its greatest speed at the bottom, where gravitational potential energy has become kinetic energy.`;
}

function updateLiveResults(simulation) {
  const values = ensureControls(simulation);
  const result = getResult(simulation, values);
  const plot = document.querySelector("#visualization");
  const metrics = document.querySelector("#result-metrics");
  const explanation = document.querySelector("#explanation-copy");
  if (plot) plot.innerHTML = getPlot(simulation, result);
  if (metrics) metrics.innerHTML = getMetrics(simulation, result);
  if (explanation) explanation.textContent = getExplanation(simulation, result);
  const prediction = state.predictions[simulation.id];
  const predictionHelpText = document.querySelector("#prediction-feedback");
  const comparison = document.querySelector("#prediction-result");
  if (predictionHelpText) predictionHelpText.textContent = predictionHelp(simulation, prediction, values);
  if (comparison && state.runCounts[simulation.id]) {
    comparison.innerHTML = prediction
      ? predictionComparison(simulation, result, prediction, values)
      : "";
  }
}

function renderLibraryCards() {
  const cards = document.querySelector("#simulation-cards");
  if (!cards) return;
  const filtered = SIMULATIONS.filter((simulation) => {
    const matchesText = `${simulation.title} ${simulation.topic} ${simulation.description}`.toLowerCase().includes(state.search.toLowerCase());
    const matchesDifficulty = state.difficulty === "All levels" || simulation.difficulty === state.difficulty;
    return matchesText && matchesDifficulty;
  });

  cards.innerHTML = filtered.length
    ? filtered.map((simulation, index) => {
      const done = progress.completedActivities.includes(simulation.id);
      return `<article class="simulation-card">
        <div class="card-topline"><span class="card-icon" aria-hidden="true">${escapeHtml(simulation.icon)}</span><span class="card-number">0${index + 1}</span></div>
        <div class="card-meta"><span>${escapeHtml(simulation.topic)}</span><span class="meta-dot" aria-hidden="true">·</span><span>${escapeHtml(simulation.difficulty)}</span></div>
        <h3>${escapeHtml(simulation.title)}</h3><p>${escapeHtml(simulation.description)}</p>
        <div class="card-bottom"><span>${escapeHtml(simulation.duration)} <span aria-hidden="true">·</span> ${done ? "Activity complete" : "Guided experiment"}</span><a class="card-link" href="#lab/${escapeHtml(simulation.id)}" aria-label="Open ${escapeHtml(simulation.title)} lab">Open lab <span aria-hidden="true">→</span></a></div>
      </article>`;
    }).join("")
    : `<div class="empty-state"><span aria-hidden="true">⌕</span><h3>No matching experiments</h3><p>Try a different search or difficulty.</p></div>`;

  const count = document.querySelector("#result-count");
  if (count) count.textContent = `${filtered.length} ${filtered.length === 1 ? "experiment" : "experiments"}`;
}

function renderLibrary() {
  return `<section class="hero-section">
    <div class="hero-copy"><span class="eyebrow"><span class="eyebrow-line"></span> THE PHYSICS PLAYGROUND</span>
      <h1>Curiosity is a<br><span class="serif-accent">hands-on</span> subject.</h1>
      <p>Change one thing. See what happens. Build an intuition you can take beyond the screen.</p>
      <a class="button button-primary" href="#simulations">Explore experiments <span aria-hidden="true">↓</span></a>
    </div>
    <div class="hero-art" aria-label="Illustration of a physics experiment trajectory">
      <div class="art-label art-label-top">OBSERVE <span>↗</span></div>
      <svg class="hero-trajectory" viewBox="0 0 480 320" role="img" aria-label="A curved projectile path with measurement marks">
        <title>Experiment, observe, understand</title><path class="hero-path" d="M46 270 C95 55 236 28 424 270"/><path class="hero-ground" d="M32 270 H450"/><circle class="hero-start" cx="46" cy="270" r="8"/><circle class="hero-end" cx="424" cy="270" r="8"/><line class="hero-guide" x1="236" y1="82" x2="236" y2="270"/><circle class="hero-apex" cx="236" cy="82" r="5"/><text class="hero-mark" x="240" y="298">range</text><text class="hero-mark" x="245" y="185">height</text>
      </svg>
      <div class="art-label art-label-bottom">TEST <span>·</span> REFLECT <span>·</span> LEARN</div>
    </div>
    <div class="hero-footnote"><span class="status-dot" aria-hidden="true"></span> No lab equipment required <span class="footnote-separator">/</span> Works on your device</div>
  </section>
  <section class="library-section" id="simulations" aria-labelledby="library-title">
    <div class="section-heading"><div><span class="eyebrow">YOUR CONCEPT LIBRARY</span><h2 id="library-title">Choose a concept.<br><span class="serif-accent">Run an experiment.</span></h2></div><p>Three focused models. Clear variables, guided questions, and results that respond to you.</p></div>
    <div class="library-toolbar"><label class="search-field"><span class="visually-hidden">Search experiments</span><span aria-hidden="true">⌕</span><input id="search-input" type="search" placeholder="Search a concept or topic" value="${escapeHtml(state.search)}" autocomplete="off"></label>
      <label class="filter-field"><span class="visually-hidden">Filter by difficulty</span><select id="difficulty-filter"><option${state.difficulty === "All levels" ? " selected" : ""}>All levels</option><option${state.difficulty === "Beginner" ? " selected" : ""}>Beginner</option><option${state.difficulty === "Intermediate" ? " selected" : ""}>Intermediate</option></select></label>
      <span class="result-count" id="result-count">3 experiments</span></div>
    <div class="simulation-grid" id="simulation-cards"></div>
  </section>
  <section class="learning-note"><span class="note-icon" aria-hidden="true">✳</span><div><h2>Make a prediction. Then find out.</h2><p>Each lab starts with a question, not just a formula. Change the controls, compare the result, and see the reasoning behind it.</p></div><a href="#about">Our learning approach <span aria-hidden="true">→</span></a></section>`;
}

function renderControls(simulation, values) {
  return simulation.controls.map((control) => {
    const value = values[control.key];
    const labelId = `${simulation.id}-${control.key}-label`;
    return `<div class="control-row">
      <label for="${simulation.id}-${control.key}-range" id="${labelId}"><span>${escapeHtml(control.label)}</span><span class="control-current" data-value-for="${escapeHtml(control.key)}">${escapeHtml(number(value, 2))} ${escapeHtml(control.unit)}</span></label>
      <input id="${simulation.id}-${control.key}-range" type="range" min="${control.min}" max="${control.max}" step="${control.step}" value="${value}" data-control="${escapeHtml(control.key)}" data-simulation="${escapeHtml(simulation.id)}" aria-labelledby="${labelId}" aria-describedby="${simulation.id}-${control.key}-error">
      <div class="control-scale"><span>${escapeHtml(control.min)} ${escapeHtml(control.unit)}</span><input class="number-input" aria-label="${escapeHtml(control.label)} numeric value" aria-describedby="${simulation.id}-${control.key}-error" type="number" min="${control.min}" max="${control.max}" step="${control.step}" value="${value}" data-control-number="${escapeHtml(control.key)}" data-simulation="${escapeHtml(simulation.id)}"><span>${escapeHtml(control.max)} ${escapeHtml(control.unit)}</span></div>
      <p class="field-error" id="${simulation.id}-${control.key}-error" data-error-for="${escapeHtml(control.key)}" aria-live="polite"></p>
    </div>`;
  }).join("");
}

function renderQuiz(simulation) {
  const result = state.quizResults[simulation.id];
  const questions = simulation.questions.map((question, questionIndex) => `<fieldset class="quiz-question">
    <legend><span class="question-number">0${questionIndex + 1}</span>${escapeHtml(question.prompt)}</legend>
    <div class="quiz-options">${question.options.map((option, optionIndex) => `<label class="quiz-option"><input type="radio" name="answer-${escapeHtml(simulation.id)}-${questionIndex}" value="${optionIndex}" data-answer-simulation="${escapeHtml(simulation.id)}" data-answer-question="${questionIndex}"${state.selectedAnswers[simulation.id]?.[questionIndex] === optionIndex ? " checked" : ""}><span>${escapeHtml(option)}</span></label>`).join("")}</div>
    ${result ? `<p class="answer-explanation ${result.answers[questionIndex].correct ? "answer-correct" : "answer-incorrect"}"><strong>${result.answers[questionIndex].correct ? "Correct." : "Review this one."}</strong> ${escapeHtml(question.explanation)}</p>` : ""}
  </fieldset>`).join("");

  return `<section class="quiz-panel" aria-labelledby="quiz-title"><div class="panel-kicker">CHECK YOUR UNDERSTANDING</div><h2 id="quiz-title">Can you explain it?</h2><p class="quiz-intro">Choose the best answer. You’ll get a reason, not just a mark.</p>
    <form id="quiz-form" data-quiz-simulation="${escapeHtml(simulation.id)}">${questions}${result ? `<div class="quiz-summary" role="status">Best attempt: <strong>${result.correct} / ${result.total}</strong></div>` : `<button class="button button-dark" type="submit" data-focus-key="quiz-submit">Check answers <span aria-hidden="true">→</span></button>`}
    ${result ? `<button class="text-button" type="button" data-action="retry-quiz" data-focus-key="retry-quiz">Try again</button>` : ""}
    <p class="field-error" id="quiz-error" role="status"></p></form></section>`;
}

function renderLab(simulation) {
  const values = ensureControls(simulation);
  const result = getResult(simulation, values);
  const prediction = state.predictions[simulation.id];
  const previousBest = progress.bestQuizzes[simulation.id];
  const done = progress.completedActivities.includes(simulation.id);
  const activityReadiness = getActivityReadiness(simulation, state.activityObservations[simulation.id]);
  return `<section class="lab-page" aria-labelledby="lab-title">
    <a class="back-link" href="#library"><span aria-hidden="true">←</span> All experiments</a>
    <div class="lab-heading"><div><div class="breadcrumb">PHYSICS <span aria-hidden="true">/</span> ${escapeHtml(simulation.topic.toUpperCase())}</div><h1 id="lab-title">${escapeHtml(simulation.title)}</h1><p>${escapeHtml(simulation.description)}</p></div><span class="difficulty-chip">${escapeHtml(simulation.difficulty)} <span aria-hidden="true">·</span> ${escapeHtml(simulation.duration)}</span></div>
    <div class="objective-banner"><span class="objective-icon" aria-hidden="true">◎</span><div><span class="panel-kicker">TODAY’S LEARNING GOAL</span><p>${escapeHtml(simulation.objective)}</p></div></div>
    <div class="workspace-grid">
      <aside class="controls-panel" aria-labelledby="controls-title"><div class="panel-heading"><div><span class="panel-kicker">EXPERIMENT SETUP</span><h2 id="controls-title">Change a variable</h2></div><span class="live-badge"><span class="status-dot" aria-hidden="true"></span> Live</span></div>
        <p class="panel-description">Adjust the controls. Your results update as you explore.</p>
        <div class="control-list">${renderControls(simulation, values)}</div>
        <div class="prediction-box"><span class="panel-kicker">BEFORE YOU RUN IT</span><label for="prediction-input">Predict ${escapeHtml(simulation.prediction.label.toLowerCase())}</label>
          <div class="prediction-entry"><input id="prediction-input" type="number" min="0" max="${simulation.prediction.max}" step="${simulation.prediction.step}" placeholder="Your estimate" value="${prediction ? escapeHtml(number(prediction.value, 3)) : ""}" aria-describedby="prediction-feedback"><span>${escapeHtml(simulation.prediction.unit)}</span><button class="icon-button" type="button" data-action="save-prediction" aria-label="Save your prediction">↵</button></div>
          <p class="prediction-help" id="prediction-feedback" role="status">${escapeHtml(predictionHelp(simulation, prediction, values))}</p>
        </div>
        <div class="control-actions"><button class="button button-primary button-wide" type="button" data-action="run" data-focus-key="run">Run experiment <span aria-hidden="true">→</span></button><button class="text-button" type="button" data-action="reset" data-focus-key="reset">Reset inputs</button></div>
        <p class="run-feedback" id="run-feedback" role="status">${state.runCounts[simulation.id] ? `Experiment run ${state.runCounts[simulation.id]} this visit.` : "Ready when you are."}</p>
      </aside>
      <section class="results-panel" aria-labelledby="results-title"><div class="panel-heading results-heading"><div><span class="panel-kicker">LIVE MODEL</span><h2 id="results-title">See what changes</h2></div><span class="model-tag">CALCULATED · NOT AI-GENERATED</span></div>
        <div class="visualization-frame"><div class="visualization-topline"><span>${simulation.id === "projectile" ? "TRAJECTORY" : simulation.id === "forces" ? "FORCE + VELOCITY" : "PENDULUM · ONE PERIOD"}</span><span class="unit-note">${simulation.id === "projectile" ? "m · s" : simulation.id === "forces" ? "N · kg · m/s" : "s · °"}</span></div><div id="visualization">${getPlot(simulation, result)}</div></div>
        <div class="metrics-grid" id="result-metrics" aria-live="polite" aria-atomic="true">${getMetrics(simulation, result)}</div>
        <div class="explanation-card"><span class="explanation-mark" aria-hidden="true">i</span><div><strong>Why that happens</strong><p id="explanation-copy">${escapeHtml(getExplanation(simulation, result))}</p></div></div>
        <p class="model-assumption"><span aria-hidden="true">ⓘ</span> ${escapeHtml(simulation.modelNote)}</p>
        <div class="prediction-result" id="prediction-result" role="status">${state.runCounts[simulation.id] && prediction ? predictionComparison(simulation, result, prediction, values) : ""}</div>
      </section>
    </div>
    <section class="activity-section" aria-labelledby="activity-title"><div class="activity-copy"><span class="eyebrow">GUIDED EXPERIMENT <span aria-hidden="true">·</span> 3 STEPS</span><h2 id="activity-title">${escapeHtml(simulation.activity.title)}</h2><p>${escapeHtml(simulation.activity.goal)}</p>
      <ol class="activity-steps">${simulation.activity.steps.map((step, index) => {
        const checkpoint = simulation.activity.checkpoints[index];
        const observation = checkpoint ? state.activityObservations[simulation.id]?.[checkpoint.id] : null;
        const checkpointPrompt = checkpoint?.requiresPrediction ? "Save a prediction, then run these settings" : "Run this setup to record it";
        return `<li>${escapeHtml(step)}${checkpoint ? `<span class="activity-checkpoint-status${observation ? " checkpoint-recorded" : ""}" data-activity-check="${escapeHtml(checkpoint.id)}">${observation ? `✓ Trial recorded: ${escapeHtml(number(observation.resultValue))} ${escapeHtml(simulation.prediction.unit)}` : `○ ${escapeHtml(checkpointPrompt)}`}</span>` : ""}</li>`;
      }).join("")}</ol>
      <button class="button ${done ? "button-complete" : "button-dark"}" type="button" data-action="complete-activity" data-focus-key="complete"${done || !activityReadiness.ready ? " disabled" : ""}><span data-complete-label>${done ? "Activity completed" : activityReadiness.ready ? "Mark activity complete" : "Run guided steps to unlock"}</span><span aria-hidden="true">${done ? "✓" : "→"}</span></button><p class="activity-feedback" id="activity-feedback" role="status">${done ? "Your completion is saved on this device." : escapeHtml(activityReadiness.message)}</p>
    </div><aside class="formula-card"><span class="formula-icon" aria-hidden="true">ƒ</span><span class="panel-kicker">THE MODEL</span><p class="formula">${escapeHtml(simulation.formula)}</p><p>These are deterministic calculations. Change one input at a time to see cause and effect.</p></aside></section>
    <section class="assessment-section">${renderQuiz(simulation)}<aside class="learning-progress-card"><span class="panel-kicker">YOUR LEARNING</span><strong>${previousBest ? `${previousBest.correct} / ${previousBest.total}` : "—"}</strong><span>Best knowledge check</span><progress class="mini-progress" max="100" value="${previousBest ? Math.round((previousBest.correct / previousBest.total) * 100) : 0}" aria-label="Best knowledge check accuracy">${previousBest ? Math.round((previousBest.correct / previousBest.total) * 100) : 0}%</progress><a href="#progress">View all progress <span aria-hidden="true">→</span></a><p class="storage-notice" id="storage-notice">${escapeHtml(storageNoticeText())}</p></aside></section>
    <div class="lab-bottom-nav"><a href="#library">← Back to concepts</a><a href="#lab/${escapeHtml(SIMULATIONS[(SIMULATIONS.findIndex((entry) => entry.id === simulation.id) + 1) % SIMULATIONS.length].id)}">Next experiment <span aria-hidden="true">→</span></a></div>
  </section>`;
}

function predictionComparison(simulation, result, prediction, currentValues) {
  if (!predictionMatchesInputs(prediction, currentValues)) {
    return `<span class="prediction-result-icon" aria-hidden="true">↻</span><span><strong>Prediction uses different inputs</strong><small>Save a new estimate for the current settings before comparing.</small></span>`;
  }

  const actual = result[simulation.prediction.key];
  const difference = actual - prediction.value;
  const tolerance = Math.max(simulation.prediction.step, Math.abs(actual) * 0.05);
  const message = Math.abs(difference) <= tolerance
    ? "Your prediction was close — within 5% of the model."
    : `The model is ${number(Math.abs(difference))} ${simulation.prediction.unit} ${difference > 0 ? "above" : "below"} your prediction. What variable explains the gap?`;
  return `<span class="prediction-result-icon" aria-hidden="true">${Math.abs(difference) <= tolerance ? "✓" : "↗"}</span><span><strong>Prediction: ${escapeHtml(number(prediction.value, 3))} ${escapeHtml(simulation.prediction.unit)} · Model: ${escapeHtml(number(actual))} ${escapeHtml(simulation.prediction.unit)}</strong><small>${escapeHtml(message)}</small></span>`;
}

function predictionHelp(simulation, prediction, values) {
  if (!prediction) return "Make an estimate, then compare it with the model.";
  if (!predictionMatchesInputs(prediction, values)) return "Inputs changed after your prediction. Save a new estimate for these settings before comparing.";
  return `Prediction saved: ${number(prediction.value, 3)} ${simulation.prediction.unit} for these settings. Run the model to compare.`;
}

function renderProgress() {
  const completed = progress.completedActivities.length;
  const quizzes = Object.values(progress.bestQuizzes);
  const best = quizzes.reduce((highest, current) => current.correct / current.total > highest ? current.correct / current.total : highest, 0);
  return `<section class="progress-page"><span class="eyebrow">YOUR PERSONAL LAB NOTEBOOK</span><h1>Learning, <span class="serif-accent">one experiment at a time.</span></h1><p class="page-intro">Your activity stays in this browser. No account, tracking, or data leaves your device.</p>
    <div class="progress-summary-grid"><article class="progress-stat"><span>ACTIVITIES COMPLETED</span><strong>${completed}<small> / ${SIMULATIONS.length}</small></strong><progress class="progress-track" value="${completed}" max="${SIMULATIONS.length}" aria-label="Guided activities completed">${completed} / ${SIMULATIONS.length}</progress></article>
      <article class="progress-stat"><span>EXPERIMENT RUNS</span><strong>${progress.totalRuns}</strong><p>Models explored on this device</p></article><article class="progress-stat"><span>BEST QUIZ ACCURACY</span><strong>${quizzes.length ? `${Math.round(best * 100)}%` : "—"}</strong><p>${quizzes.length ? `${quizzes.length} concept check${quizzes.length === 1 ? "" : "s"} attempted` : "Complete a knowledge check to begin"}</p></article></div>
    <div class="progress-list-section"><div class="section-heading compact"><div><span class="eyebrow">CONCEPTS</span><h2>Keep exploring.</h2></div><a href="#library">Browse all <span aria-hidden="true">→</span></a></div>
      <div class="progress-list">${SIMULATIONS.map((simulation) => {
        const quiz = progress.bestQuizzes[simulation.id];
        const complete = progress.completedActivities.includes(simulation.id);
        return `<article class="progress-list-item"><span class="card-icon" aria-hidden="true">${escapeHtml(simulation.icon)}</span><div><strong>${escapeHtml(simulation.title)}</strong><span>${escapeHtml(simulation.topic)} · ${complete ? "Guided activity complete" : "Not completed yet"}</span></div><span class="progress-list-score">${quiz ? `Best quiz ${quiz.correct}/${quiz.total}` : "No quiz yet"}</span><a href="#lab/${escapeHtml(simulation.id)}" aria-label="Continue ${escapeHtml(simulation.title)}">Continue <span aria-hidden="true">→</span></a></article>`;
      }).join("")}</div>
      <p class="storage-notice" id="storage-notice">${escapeHtml(storageNoticeText())}</p><button class="text-button danger-button" type="button" data-action="clear-progress" data-focus-key="clear-progress">Clear my progress</button></div>
  </section>`;
}

function renderAbout() {
  return `<section class="about-page"><span class="eyebrow">WHY CONCEPTLAB</span><h1>Understanding comes<br>from <span class="serif-accent">trying things.</span></h1>
    <div class="about-grid"><article><span class="about-number">01</span><h2>Start with a question</h2><p>Make a prediction before the model gives you an answer. Your first idea is evidence you can compare.</p></article><article><span class="about-number">02</span><h2>Change one thing</h2><p>Move an input and watch the result respond. Each visualization is drawn from deterministic equations, not decorative motion.</p></article><article><span class="about-number">03</span><h2>Explain what you saw</h2><p>Guided experiments and short knowledge checks connect the result back to the concept and its assumptions.</p></article></div>
    <div class="about-callout"><div><span class="panel-kicker">A NOTE ON THE MODELS</span><h2>Simplified on purpose.<br>Honest about the limits.</h2></div><p>Each lab names the equations and assumptions it uses. These small models are for learning, not engineering design or real-world prediction. Values and progress remain on your device.</p></div>
    <a class="button button-primary" href="#library">Go to the concept library <span aria-hidden="true">→</span></a></section>`;
}

function render() {
  const current = route();
  document.querySelectorAll("[data-nav]").forEach((link) => {
    const selected = link.dataset.nav === current.page || (current.page === "lab" && link.dataset.nav === "library");
    if (selected) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });

  if (current.page === "lab") {
    const simulation = getSimulation(current.identifier);
    app.innerHTML = renderLab(simulation);
  } else if (current.page === "progress") {
    app.innerHTML = renderProgress();
  } else if (current.page === "about") {
    app.innerHTML = renderAbout();
  } else {
    app.innerHTML = renderLibrary();
    renderLibraryCards();
  }
  document.title = current.page === "lab"
    ? `${getSimulation(current.identifier).title} — ConceptLab`
    : current.page === "progress" ? "My progress — ConceptLab" : current.page === "about" ? "About — ConceptLab" : "ConceptLab — Learn by Experimenting";
}

function updateActivityFeedback(simulation) {
  const readiness = getActivityReadiness(simulation, state.activityObservations[simulation.id]);
  const button = document.querySelector('[data-action="complete-activity"]');
  const label = button?.querySelector("[data-complete-label]");
  const feedback = document.querySelector("#activity-feedback");
  const done = progress.completedActivities.includes(simulation.id);

  if (button) button.disabled = done || !readiness.ready;
  if (label && !done) label.textContent = readiness.ready ? "Mark activity complete" : "Run guided steps to unlock";
  if (feedback && !done) feedback.textContent = readiness.message;

  for (const checkpoint of simulation.activity.checkpoints) {
    const target = document.querySelector(`[data-activity-check="${checkpoint.id}"]`);
    const observation = state.activityObservations[simulation.id]?.[checkpoint.id];
    if (target) {
      target.textContent = observation
        ? `✓ Trial recorded: ${number(observation.resultValue)} ${simulation.prediction.unit}`
        : checkpoint.requiresPrediction ? "○ Save a prediction, then run these settings" : "○ Run this setup to record it";
      target.classList.toggle("checkpoint-recorded", Boolean(observation));
    }
  }
}

function setControlValue(simulation, key, value, source) {
  const specification = simulation.controls.find((control) => control.key === key);
  if (!specification || !controlValueIsValid(value, specification)) return false;
  state.controls[simulation.id][key] = value;

  const range = document.querySelector(`[data-control="${key}"][data-simulation="${simulation.id}"]`);
  const numeric = document.querySelector(`[data-control-number="${key}"][data-simulation="${simulation.id}"]`);
  const displayed = document.querySelector(`[data-value-for="${key}"]`);
  const error = document.querySelector(`[data-error-for="${key}"]`);
  if (range && source !== range) range.value = value;
  if (numeric && source !== numeric) numeric.value = value;
  if (numeric) numeric.setCustomValidity("");
  if (displayed) displayed.textContent = `${number(value, 2)} ${specification.unit}`;
  if (error) error.textContent = "";
  updateLiveResults(simulation);
  return true;
}

function setFocus(focusKey) {
  if (!focusKey) return;
  document.querySelector(`[data-focus-key="${focusKey}"]`)?.focus();
}

document.addEventListener("input", (event) => {
  const search = event.target.closest("#search-input");
  if (search) {
    state.search = search.value.slice(0, 100);
    renderLibraryCards();
    return;
  }

  const control = event.target.closest("[data-control], [data-control-number]");
  if (control) {
    const simulation = getSimulation(control.dataset.simulation);
    const key = control.dataset.control ?? control.dataset.controlNumber;
    const specification = simulation.controls.find((entry) => entry.key === key);
    const value = control.value === "" ? Number.NaN : Number(control.value);
    if (!controlValueIsValid(value, specification)) {
      const error = document.querySelector(`[data-error-for="${key}"]`);
      const inRange = Number.isFinite(value) && value >= specification.min && value <= specification.max;
      const message = inRange
        ? `Use steps of ${specification.step} ${specification.unit}, starting at ${specification.min}.`
        : `Enter a value from ${specification.min} to ${specification.max} ${specification.unit}.`;
      if (error) error.textContent = message;
      if (control.type === "number") control.setCustomValidity(message);
      return;
    }
    setControlValue(simulation, key, value, control);
  }
});

document.addEventListener("change", (event) => {
  const filter = event.target.closest("#difficulty-filter");
  if (filter) {
    state.difficulty = filter.value;
    renderLibraryCards();
    return;
  }

  const answer = event.target.closest("[data-answer-simulation]");
  if (answer) {
    const { answerSimulation, answerQuestion } = answer.dataset;
    const selected = Number(answer.value);
    state.selectedAnswers[answerSimulation] ??= {};
    state.selectedAnswers[answerSimulation][answerQuestion] = selected;
  }
});

document.addEventListener("submit", (event) => {
  const form = event.target.closest("#quiz-form");
  if (!form) return;
  event.preventDefault();
  const simulation = getSimulation(form.dataset.quizSimulation);
  const selected = state.selectedAnswers[simulation.id] ?? {};
  const error = document.querySelector("#quiz-error");
  if (simulation.questions.some((_, index) => !Number.isInteger(selected[index]))) {
    if (error) error.textContent = "Choose an answer for each question before checking.";
    return;
  }

  const answers = simulation.questions.map((question, index) => evaluateAnswer(question, selected[index]));
  const correct = answers.filter((answer) => answer.correct).length;
  state.quizResults[simulation.id] = { answers, correct, total: simulation.questions.length };
  Object.assign(progress, recordQuiz(progress, simulation.id, correct, simulation.questions.length));
  saveProgress();
  render();
  setFocus("retry-quiz");
});

document.addEventListener("click", (event) => {
  const actionElement = event.target.closest("[data-action]");
  if (!actionElement) return;
  const action = actionElement.dataset.action;
  const simulation = getSimulation(route().identifier);

  if (action === "save-prediction" && simulation) {
    const input = document.querySelector("#prediction-input");
    const output = document.querySelector("#prediction-feedback");
    const value = Number(input?.value);
    const predictionIsValid = isSteppedValueInRange(value, 0, simulation.prediction.max, simulation.prediction.step);
    if (!input || input.value.trim() === "" || !predictionIsValid) {
      if (input) {
        const inRange = Number.isFinite(value) && value >= 0 && value <= simulation.prediction.max;
        input.setCustomValidity(inRange
          ? `Use increments of ${simulation.prediction.step} ${simulation.prediction.unit}.`
          : `Enter a value from 0 to ${simulation.prediction.max} ${simulation.prediction.unit}.`);
        input.reportValidity();
      }
      return;
    }
    input.setCustomValidity("");
    state.predictions[simulation.id] = { value, inputs: { ...ensureControls(simulation) } };
    if (output) output.textContent = predictionHelp(simulation, state.predictions[simulation.id], ensureControls(simulation));
    updateLiveResults(simulation);
    return;
  }

  if (action === "run" && simulation) {
    state.runCounts[simulation.id] = (state.runCounts[simulation.id] ?? 0) + 1;
    Object.assign(progress, recordRun(progress));
    saveProgress();
    updateLiveResults(simulation);
    const result = getResult(simulation, ensureControls(simulation));
    state.activityObservations[simulation.id] = recordActivityRun(
      simulation,
      state.activityObservations[simulation.id] ?? {},
      ensureControls(simulation),
      result,
      state.predictions[simulation.id]
    );
    updateActivityFeedback(simulation);
    const feedback = document.querySelector("#run-feedback");
    if (feedback) feedback.textContent = `Experiment ${state.runCounts[simulation.id]} recorded. Your values are calculated from the model above.`;
    const comparison = document.querySelector("#prediction-result");
    if (comparison) comparison.innerHTML = state.predictions[simulation.id]
      ? predictionComparison(simulation, result, state.predictions[simulation.id], ensureControls(simulation))
      : "Run recorded. Make a prediction next time and compare it with the model.";
    return;
  }

  if (action === "reset" && simulation) {
    delete state.controls[simulation.id];
    delete state.predictions[simulation.id];
    delete state.activityObservations[simulation.id];
    render();
    setFocus("reset");
    return;
  }

  if (action === "complete-activity" && simulation && getActivityReadiness(simulation, state.activityObservations[simulation.id]).ready && !progress.completedActivities.includes(simulation.id)) {
    Object.assign(progress, completeActivity(progress, simulation.id));
    saveProgress();
    render();
    setFocus("complete");
    return;
  }

  if (action === "retry-quiz" && simulation) {
    delete state.quizResults[simulation.id];
    state.selectedAnswers[simulation.id] = {};
    render();
    document.querySelector("#quiz-title")?.focus();
    return;
  }

  if (action === "clear-progress") {
    if (!window.confirm("Clear all ConceptLab progress saved in this browser?")) return;
    const fresh = emptyProgress();
    progress.version = fresh.version;
    progress.completedActivities = fresh.completedActivities;
    progress.bestQuizzes = fresh.bestQuizzes;
    progress.totalRuns = fresh.totalRuns;
    state.controls = {};
    state.predictions = {};
    state.activityObservations = {};
    state.selectedAnswers = {};
    state.quizResults = {};
    state.runCounts = {};
    saveProgress();
    render();
    setFocus("clear-progress");
  }
});

window.addEventListener("hashchange", render);
render();