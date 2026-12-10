/** @typedef {import("../data/simulations.js").SimulationDefinition} SimulationDefinition */
/** @typedef {{ search: string, difficulty: string }} LibraryFilters */

/**
 * Filters library cards using the current text and difficulty controls.
 * @param {SimulationDefinition[]} simulations - Available learning labs.
 * @param {LibraryFilters} filters - Active search and difficulty choices.
 * @returns {SimulationDefinition[]} Matching labs in catalog order.
 */
export function filterSimulations(simulations, filters) {
  return simulations.filter((simulation) => {
    const text =
      `${simulation.title} ${simulation.topic} ${simulation.description}`.toLowerCase();
    return (
      text.includes(filters.search.toLowerCase()) &&
      (filters.difficulty === "All levels" ||
        simulation.difficulty === filters.difficulty)
    );
  });
}
