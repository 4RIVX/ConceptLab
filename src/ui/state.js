import { readProgress, writeProgress } from "../domain/progress.js";

/** @typedef {import("../data/simulations.js").SimulationDefinition} SimulationDefinition */
/** @typedef {import("../domain/progress.js").ProgressData} ProgressData */
/** @typedef {{ value: number, inputs: Record<string, number> }} SavedPrediction */
/** @typedef {Record<string, { groupValue: number | null, resultValue: number }>} Observations */
/** @typedef {{ answers: Array<{ correct: boolean }>, correct: number, total: number }} QuizResult */
/** @typedef {{ controls: Record<string, Record<string, number>>, predictions: Record<string, SavedPrediction | undefined>, activityObservations: Record<string, Observations | undefined>, selectedAnswers: Record<string, Record<number, number> | undefined>, quizResults: Record<string, QuizResult | undefined>, runCounts: Record<string, number>, storageAvailable: boolean, search: string, difficulty: string, tourStep: number }} AppState */

const TOUR_STORAGE_KEY = "conceptlab-tour-seen-v1";

/** @returns {boolean} */
function hasSeenTour() {
  try {
    return globalThis.localStorage?.getItem(TOUR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

/** @param {AppState} state @returns {void} */
function rememberTourSeen(state) {
  state.tourStep = -1;
  try {
    globalThis.localStorage?.setItem(TOUR_STORAGE_KEY, "1");
  } catch {
    state.tourStep = -1;
  }
}

/** @returns {{ state: AppState, progress: ProgressData }} */
export function createAppState() {
  const progress = readProgress();
  return {
    state: {
      controls: {},
      predictions: {},
      activityObservations: {},
      selectedAnswers: {},
      quizResults: {},
      runCounts: { ...progress.runCounts },
      storageAvailable: true,
      search: "",
      difficulty: "All levels",
      tourStep: hasSeenTour() ? -1 : 0,
    },
    progress,
  };
}

/** @param {SimulationDefinition} simulation @param {AppState} state @returns {Record<string, number>} */
export function ensureControls(simulation, state) {
  if (!state.controls[simulation.id]) {
    state.controls[simulation.id] = Object.fromEntries(
      simulation.controls.map((control) => [control.key, control.value]),
    );
  }
  return state.controls[simulation.id];
}

/** @param {AppState} state @returns {string} */
export function storageNoticeText(state) {
  return state.storageAvailable
    ? "Progress is stored on this device only."
    : "Progress is available for this session, but this browser did not allow local storage.";
}

/** @param {ProgressData} progress @param {AppState} state @returns {boolean} */
export function saveProgress(progress, state) {
  state.storageAvailable = writeProgress(progress);
  document.querySelectorAll("#storage-notice").forEach((notice) => {
    notice.textContent = storageNoticeText(state);
  });
  return state.storageAvailable;
}

/** @param {AppState} state @returns {void} */
export function clearSessionState(state) {
  state.controls = {};
  state.predictions = {};
  state.activityObservations = {};
  state.selectedAnswers = {};
  state.quizResults = {};
  state.runCounts = {};
}

/** @param {AppState} state @returns {void} */
export function advanceTour(state) {
  if (state.tourStep >= 2) rememberTourSeen(state);
  else if (state.tourStep >= 0) state.tourStep += 1;
}

/** @param {AppState} state @returns {void} */
export function skipTour(state) {
  rememberTourSeen(state);
}
