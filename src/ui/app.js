import { bindEvents } from "./events.js";
import { renderRoute } from "./render.js";
import { subscribeToRoutes } from "./router.js";
import { createAppState } from "./state.js";

/**
 * Starts the single-page application and registers its route/event handlers.
 * @returns {void}
 */
export function startApp() {
  const app = document.querySelector("#app");
  if (!(app instanceof HTMLElement)) return;
  const { state, progress } = createAppState();
  const render = (focusHeading = false) =>
    renderRoute(app, state, progress, focusHeading);
  bindEvents({ app, state, progress, render });
  subscribeToRoutes(() => render(true));
  render();
}
