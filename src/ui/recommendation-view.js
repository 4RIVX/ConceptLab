import { el } from "./dom.js";

/** @typedef {import("../domain/recommendations.js").NextStep} NextStep */

/** @param {NextStep | null} step @returns {HTMLElement | null} */
export function renderRecommendationCard(step) {
  if (!step) return null;
  const action =
    step.action === "finish"
      ? "Continue the guided experiment"
      : step.action === "start"
        ? "Start a new experiment"
        : step.action === "review"
          ? "Review a model"
          : "Try a knowledge check";
  return el(
    "aside",
    {
      className: "recommendation-card",
      "aria-labelledby": "recommendation-title",
    },
    [
      el("div", {}, [
        el("span", { className: "panel-kicker" }, [
          "NEXT BEST STEP · RULE-BASED, NOT AI",
        ]),
        el("h2", { id: "recommendation-title" }, [action]),
        el("p", {}, [step.reason]),
      ]),
      el(
        "a",
        { className: "button button-dark", href: `#lab/${step.simulationId}` },
        [`Open ${step.title}`],
      ),
    ],
  );
}
