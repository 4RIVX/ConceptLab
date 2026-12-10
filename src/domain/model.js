import {
  simulateNetForce,
  simulatePendulum,
  simulateProjectile,
} from "./physics.js";

/** @typedef {import("../data/simulations.js").SimulationDefinition} SimulationDefinition */
/** @typedef {Record<string, number>} SimulationInputs */

/**
 * Runs the deterministic model selected by a library definition.
 * @param {SimulationDefinition} simulation - The selected lab.
 * @param {SimulationInputs} values - Validated experiment inputs.
 * @returns {ReturnType<typeof simulateProjectile> | ReturnType<typeof simulateNetForce> | ReturnType<typeof simulatePendulum>} Model result.
 */
export function runSimulationModel(simulation, values) {
  if (simulation.id === "projectile") {
    return simulateProjectile({
      speed: values.speed,
      angle: values.angle,
      height: values.height,
      gravity: 9.81,
      steps: 48,
    });
  }
  if (simulation.id === "forces") {
    return simulateNetForce({
      force: values.force,
      mass: values.mass,
      duration: values.duration,
    });
  }
  return simulatePendulum({
    length: values.length,
    mass: values.mass,
    angle: values.angle,
    gravity: 9.81,
    steps: 64,
  });
}
