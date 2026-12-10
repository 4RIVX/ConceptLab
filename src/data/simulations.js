import { forces } from "./simulations/forces.js";
import { pendulum } from "./simulations/pendulum.js";
import { projectile } from "./simulations/projectile.js";

/** @typedef {"projectile" | "forces" | "pendulum"} SimulationId */
/** @typedef {{ key: string, label: string, min: number, max: number, step: number, value: number, unit: string }} SimulationControl */
/** @typedef {{ key: string, label: string, unit: string, step: number, max: number }} PredictionDefinition */
/** @typedef {{ id: string, inputs: Record<string, number>, groupKey?: string, groupLabel?: string, requiresPrediction?: boolean, predictionLabel?: string }} ActivityCheckpoint */
/** @typedef {{ title: string, goal: string, steps: string[], checkpoints: ActivityCheckpoint[] }} GuidedActivity */
/** @typedef {{ prompt: string, options: string[], answer: number, explanation: string }} KnowledgeQuestion */
/** @typedef {{ id: SimulationId, title: string, topic: string, difficulty: "Beginner" | "Intermediate", duration: string, icon: string, description: string, objective: string, formula: string, modelNote: string, misconception: string, controls: SimulationControl[], prediction: PredictionDefinition, activity: GuidedActivity, questions: KnowledgeQuestion[] }} SimulationDefinition */

/** @type {SimulationDefinition[]} */
export const SIMULATIONS = [projectile, forces, pendulum];

/**
 * Looks up one of the fixed, user-facing simulation definitions.
 * @param {string | undefined} id - Route identifier to resolve.
 * @returns {SimulationDefinition | null} The definition, or `null` for an unknown route.
 */
export function getSimulation(id) {
  return SIMULATIONS.find((simulation) => simulation.id === id) ?? null;
}
