import { getSimulation, SIMULATIONS } from "../data/simulations.js";
import { renderAboutPage } from "./about-view.js";
import { renderLabPage } from "./lab-view.js";
import { renderLibraryPage } from "./library-view.js";
import { renderProgressPage } from "./progress-view.js";
import { resolveRoute, routeTitle } from "./router.js";

/** @typedef {import("./state.js").AppState} AppState */
/** @typedef {import("../domain/progress.js").ProgressData} ProgressData */

/** @param {HTMLElement} app @param {AppState} state @param {ProgressData} progress @param {boolean} [focusHeading=false] @returns {void} */
export function renderRoute(app, state, progress, focusHeading = false) {
  const route = resolveRoute(window.location.hash);
  updateNavigation(route.page);
  const view = renderView(route, state, progress);
  app.replaceChildren(view);
  document.title = routeTitle(route);
  if (focusHeading) app.querySelector("h1")?.focus();
}

/** @param {"library" | "lab" | "progress" | "about"} page */
function updateNavigation(page) {
  document.querySelectorAll("[data-nav]").forEach((link) => {
    const active =
      link.getAttribute("data-nav") === page ||
      (page === "lab" && link.getAttribute("data-nav") === "library");
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

/** @param {ReturnType<typeof resolveRoute>} route @param {AppState} state @param {ProgressData} progress @returns {HTMLElement} */
function renderView(route, state, progress) {
  if (route.page === "lab") {
    const simulation = getSimulation(route.identifier);
    if (simulation) return renderLabPage(simulation, state, progress);
  }
  if (route.page === "progress")
    return renderProgressPage(progress, SIMULATIONS, state);
  if (route.page === "about") return renderAboutPage();
  return renderLibraryPage(state, SIMULATIONS, progress);
}
