import { el } from "./dom.js";
import { storageNoticeText } from "./state.js";
import { getNextBestStep } from "../domain/recommendations.js";
import { renderRecommendationCard } from "./recommendation-view.js";

/** @typedef {import("../data/simulations.js").SimulationDefinition} SimulationDefinition */
/** @typedef {import("../domain/progress.js").ProgressData} ProgressData */
/** @typedef {import("./state.js").AppState} AppState */

/** @param {number} completed @param {number} total @param {ProgressData} progress @param {SimulationDefinition[]} simulations */
function renderSummary(completed, total, progress, simulations) {
  const quizzes = Object.values(progress.bestQuizzes);
  const best = quizzes.reduce(
    (highest, current) => Math.max(highest, current.correct / current.total),
    0,
  );
  const accuracy = quizzes.length ? `${Math.round(best * 100)}%` : "—";
  const completedStat = el("article", { className: "progress-stat" }, [
    el("span", {}, ["ACTIVITIES COMPLETED"]),
    el("strong", {}, [`${completed} / ${total}`]),
    el("progress", {
      className: "progress-track",
      value: completed,
      max: total,
      "aria-label": "Guided activities completed",
    }),
  ]);
  const runStat = el("article", { className: "progress-stat" }, [
    el("span", {}, ["EXPERIMENT RUNS"]),
    el("strong", {}, [String(progress.totalRuns)]),
    el("p", {}, ["Models explored on this device"]),
  ]);
  const quizStat = el("article", { className: "progress-stat" }, [
    el("span", {}, ["BEST QUIZ ACCURACY"]),
    el("strong", {}, [accuracy]),
    el("p", {}, [
      quizzes.length
        ? `${quizzes.length} concept checks attempted`
        : "Complete a knowledge check to begin",
    ]),
  ]);
  return el(
    "div",
    {
      className: "progress-summary-grid",
      "data-simulation-count": simulations.length,
    },
    [completedStat, runStat, quizStat],
  );
}

/** @param {SimulationDefinition} simulation @param {ProgressData} progress */
function renderProgressRow(simulation, progress) {
  const quiz = progress.bestQuizzes[simulation.id];
  const complete = progress.completedActivities.includes(simulation.id);
  return el("article", { className: "progress-list-item" }, [
    el("span", { className: "card-icon", "aria-hidden": "true" }, [
      simulation.icon,
    ]),
    el("div", {}, [
      el("strong", {}, [simulation.title]),
      el("span", {}, [
        `${simulation.topic} · ${complete ? "Guided activity complete" : "Not completed yet"}`,
      ]),
    ]),
    el("span", { className: "progress-list-score" }, [
      quiz ? `Best quiz ${quiz.correct}/${quiz.total}` : "No quiz yet",
    ]),
    el(
      "a",
      {
        href: `#lab/${simulation.id}`,
        "aria-label": `Continue ${simulation.title}`,
      },
      ["Continue →"],
    ),
  ]);
}

function renderProgressHeader() {
  return [
    el("span", { className: "eyebrow" }, ["YOUR PERSONAL LAB NOTEBOOK"]),
    el("h1", { tabindex: "-1" }, ["Learning, one experiment at a time."]),
    el("p", { className: "page-intro" }, [
      "Your activity stays in this browser. No account, tracking, or data leaves your device.",
    ]),
  ];
}

/** @param {ProgressData} progress @returns {boolean} */
function hasAnyProgress(progress) {
  return (
    progress.completedActivities.length > 0 ||
    progress.totalRuns > 0 ||
    Object.keys(progress.bestQuizzes).length > 0
  );
}

/** @returns {HTMLElement} */
function renderEmptyProgress() {
  return el("p", { className: "empty-state" }, [
    "Your notebook is empty. Run an experiment or complete a knowledge check to start tracking learning here.",
  ]);
}

/** @returns {HTMLElement} */
function renderProgressTransfer() {
  return el("div", { className: "progress-transfer" }, [
    el("h3", {}, ["Move your notebook"]),
    el("p", {}, [
      "Import a version 1 JSON export up to 10 KB. Imported data replaces this browser’s saved progress after confirmation.",
    ]),
    el(
      "button",
      {
        className: "text-button",
        type: "button",
        "data-action": "export-progress",
      },
      ["Export progress as JSON"],
    ),
    el(
      "label",
      { className: "import-progress-label", for: "progress-import" },
      [
        "Import progress JSON",
        el("input", {
          id: "progress-import",
          type: "file",
          accept: ".json,application/json",
        }),
      ],
    ),
    el("p", { id: "progress-transfer-feedback", role: "status" }),
  ]);
}

/** @param {ProgressData} progress @param {SimulationDefinition[]} simulations @param {AppState} state */
function renderProgressList(progress, simulations, state) {
  const rows = simulations.map((simulation) =>
    renderProgressRow(simulation, progress),
  );
  const emptyState = hasAnyProgress(progress) ? null : renderEmptyProgress();
  return el("div", { className: "progress-list-section" }, [
    el("div", { className: "section-heading compact" }, [
      el("h2", {}, ["Keep exploring."]),
      el("a", { href: "#library" }, ["Browse all →"]),
    ]),
    renderRecommendationCard(getNextBestStep(progress, simulations)),
    emptyState,
    el("div", { className: "progress-list" }, rows),
    renderProgressTransfer(),
    el("p", { className: "storage-notice", id: "storage-notice" }, [
      storageNoticeText(state),
    ]),
    el(
      "button",
      {
        className: "text-button danger-button",
        type: "button",
        "data-action": "clear-progress",
        "data-focus-key": "clear-progress",
      },
      ["Reset my progress"],
    ),
  ]);
}

/** @param {ProgressData} progress @param {SimulationDefinition[]} simulations @param {AppState} state @returns {HTMLElement} */
export function renderProgressPage(progress, simulations, state) {
  const completed = progress.completedActivities.length;
  return el("section", { className: "progress-page" }, [
    ...renderProgressHeader(),
    renderSummary(completed, simulations.length, progress, simulations),
    renderProgressList(progress, simulations, state),
  ]);
}
