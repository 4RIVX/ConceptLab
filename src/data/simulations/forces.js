/** @type {import("../simulations.js").SimulationDefinition} */
export const forces = {
  id: "forces",
  title: "Force & acceleration",
  topic: "Newton’s laws",
  difficulty: "Beginner",
  duration: "4 min",
  icon: "⇢",
  description:
    "Change the net force or mass and watch Newton’s second law in action.",
  objective: "Investigate how net force and mass determine acceleration.",
  formula: "a = Fₙₑₜ / m · v = at · Δx = ½at²",
  modelNote:
    "One-dimensional motion from rest with a constant net force; friction is not included.",
  misconception:
    "A force is needed to keep an object moving. In this model, net force changes velocity; zero net force means zero acceleration.",
  controls: [
    {
      key: "force",
      label: "Net force",
      min: -40,
      max: 40,
      step: 1,
      value: 12,
      unit: "N",
    },
    {
      key: "mass",
      label: "Mass",
      min: 1,
      max: 20,
      step: 0.5,
      value: 4,
      unit: "kg",
    },
    {
      key: "duration",
      label: "Elapsed time",
      min: 1,
      max: 6,
      step: 0.5,
      value: 3,
      unit: "s",
    },
  ],
  prediction: {
    key: "acceleration",
    label: "Acceleration",
    unit: "m/s²",
    step: 0.1,
    max: 40,
  },
  activity: {
    title: "Keep acceleration, change the mass",
    goal: "Find two different force–mass pairs that produce the same acceleration.",
    steps: [
      "Start with a 4 kg object and a 12 N net force. Predict its acceleration.",
      "Run the experiment, then double the mass without changing the force.",
      "Adjust force until acceleration returns to its first value; explain the relationship.",
    ],
    checkpoints: [
      { id: "baseline", inputs: { force: 12, mass: 4 } },
      { id: "double-mass", inputs: { force: 12, mass: 8 } },
      { id: "restore-acceleration", inputs: { force: 24, mass: 8 } },
    ],
  },
  questions: [
    {
      prompt:
        "A 6 kg object experiences a net force of 18 N. What is its acceleration?",
      options: ["3 m/s²", "12 m/s²", "108 m/s²"],
      answer: 0,
      explanation:
        "Newton’s second law gives a = Fₙₑₜ/m = 18 N / 6 kg = 3 m/s².",
    },
    {
      prompt:
        "With the same net force, what happens to acceleration when mass doubles?",
      options: ["It doubles", "It halves", "It does not change"],
      answer: 1,
      explanation:
        "Because a = Fₙₑₜ/m, doubling mass while holding net force constant halves the acceleration.",
    },
  ],
};
