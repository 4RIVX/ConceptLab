import { advanceTour, skipTour } from "./state.js";

/** @typedef {import("./state.js").AppState} AppState */
/** @typedef {{ state: AppState, render: (focusHeading?: boolean) => void }} TourContext */

/** @param {TourContext} context @returns {void} */
export function advanceFirstVisitTour(context) {
  advanceTour(context.state);
  context.render();
  focusTourControl(
    context.state.tourStep < 0 ? "#search-input" : '[data-action="next-tour"]',
  );
}

/** @param {TourContext} context @returns {void} */
export function skipFirstVisitTour(context) {
  skipTour(context.state);
  context.render();
  focusTourControl("#search-input");
}

/** @param {string} selector @returns {void} */
function focusTourControl(selector) {
  const control = document.querySelector(selector);
  if (control instanceof HTMLElement) control.focus();
}
