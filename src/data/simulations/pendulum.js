/** @type {import("../simulations.js").SimulationDefinition} */
export const pendulum = {
  id: "pendulum",
  title: "Pendulum motion",
  topic: "Oscillations",
  difficulty: "Beginner",
  duration: "5 min",
  icon: "↕",
  description:
    "Change a pendulum’s length, mass, or release angle and explore its swing.",
  objective:
    "Test which properties affect a pendulum’s period in the small-angle model.",
  formula: "T ≈ 2π√(L/g) · ω = √(g/L)",
  modelNote:
    "Small-angle approximation (release angle ≤20°); no pivot friction or air resistance. Mass cancels from the ideal period.",
  misconception:
    "A heavier bob swings faster. In the ideal small-angle model, the period depends on length and gravity, not bob mass.",
  controls: [
    {
      key: "length",
      label: "Pendulum length",
      min: 0.5,
      max: 3,
      step: 0.1,
      value: 1,
      unit: "m",
    },
    {
      key: "mass",
      label: "Bob mass",
      min: 0.5,
      max: 5,
      step: 0.5,
      value: 1,
      unit: "kg",
    },
    {
      key: "angle",
      label: "Release angle",
      min: 5,
      max: 20,
      step: 1,
      value: 10,
      unit: "°",
    },
  ],
  prediction: {
    key: "period",
    label: "Period",
    unit: "s",
    step: 0.01,
    max: 10,
  },
  activity: {
    title: "Does mass change a swing?",
    goal: "Compare the period of two pendulums with different masses, then change the length.",
    steps: [
      "Set length to 1 m and release angle to 10°. Predict the period for a 1 kg bob and run it.",
      "Keep length and angle the same, increase mass to 3 kg, and compare the period.",
      "Return mass to 1 kg, increase length to 2 m, and describe how the period changes.",
    ],
    checkpoints: [
      {
        id: "baseline",
        inputs: { length: 1, mass: 1, angle: 10 },
        requiresPrediction: true,
        predictionLabel: "1 m, 1 kg, 10° baseline",
      },
      { id: "mass-change", inputs: { length: 1, mass: 3, angle: 10 } },
      { id: "length-change", inputs: { length: 2, mass: 1, angle: 10 } },
    ],
  },
  questions: [
    {
      prompt:
        "In the ideal small-angle model, which change increases a pendulum’s period?",
      options: [
        "Increasing the bob mass",
        "Increasing the length",
        "Changing the bob’s colour",
      ],
      answer: 1,
      explanation:
        "The period is T ≈ 2π√(L/g). A longer pendulum swings more slowly and has a longer period; mass is not in this model’s period equation.",
    },
    {
      prompt:
        "If pendulum length becomes four times as large, what happens to its ideal period?",
      options: [
        "It doubles",
        "It becomes four times as large",
        "It stays the same",
      ],
      answer: 0,
      explanation:
        "Period is proportional to the square root of length, so multiplying length by four multiplies the period by √4 = 2, assuming gravity and the small-angle model stay the same.",
    },
  ],
};
