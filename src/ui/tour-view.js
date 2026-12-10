import { el } from "./dom.js";

/** @typedef {import("./state.js").AppState} AppState */

const TOUR_STEPS = [
  {
    title: "Choose a concept",
    description:
      "Browse focused Physics labs by topic and difficulty, then open a concept that interests you.",
  },
  {
    title: "Experiment with a prediction",
    description:
      "Change a meaningful input, save an estimate, and run the deterministic model to see the result.",
  },
  {
    title: "Explain what you learned",
    description:
      "Compare outcomes, complete the guided steps, and use the explained knowledge check to reflect.",
  },
];

/** @param {AppState} state @returns {HTMLElement | null} */
export function renderFirstVisitTour(state) {
  const step = TOUR_STEPS[state.tourStep];
  if (!step) return null;
  const isLast = state.tourStep === TOUR_STEPS.length - 1;
  return el(
    "aside",
    { className: "guided-tour", "aria-labelledby": "tour-title" },
    [
      el("div", {}, [
        el("span", { className: "panel-kicker" }, [
          `FIRST-VISIT TOUR · STEP ${state.tourStep + 1} OF ${TOUR_STEPS.length}`,
        ]),
        el("h2", { id: "tour-title" }, [step.title]),
        el("p", { id: "tour-step-description" }, [step.description]),
      ]),
      el("div", { className: "tour-actions" }, [
        el(
          "button",
          {
            className: "text-button",
            type: "button",
            "data-action": "skip-tour",
          },
          ["Skip tour"],
        ),
        el(
          "button",
          {
            className: "button button-dark",
            type: "button",
            "data-action": "next-tour",
          },
          [isLast ? "Finish tour" : "Next step"],
        ),
      ]),
    ],
  );
}
