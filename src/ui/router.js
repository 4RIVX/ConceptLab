import { getSimulation } from "../data/simulations.js";

/** @typedef {{ page: "library" | "progress" | "about" } | { page: "lab", identifier: string }} Route */

/**
 * Resolves the current hash to a known application route.
 * @param {string} hash - Browser hash.
 * @returns {Route} A valid route, falling back to the library.
 */
export function resolveRoute(hash) {
  const [page, identifier] = hash.replace(/^#/, "").split("/");
  if (page === "lab" && getSimulation(identifier)) return { page, identifier };
  if (page === "progress" || page === "about") return { page };
  return { page: "library" };
}

/** @param {Route} route @returns {string} */
export function routeTitle(route) {
  if (route.page === "lab")
    return `${getSimulation(route.identifier)?.title ?? "Lab"} — ConceptLab`;
  if (route.page === "progress") return "My progress — ConceptLab";
  if (route.page === "about") return "About — ConceptLab";
  return "ConceptLab — Learn by Experimenting";
}

/** @param {() => void} listener @returns {() => void} Removes the hash-change listener. */
export function subscribeToRoutes(listener) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}
