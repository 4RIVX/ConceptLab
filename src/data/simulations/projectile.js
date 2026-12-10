/** @type {import("../simulations.js").SimulationDefinition} */
export const projectile = {
  id: "projectile",
  title: "Projectile motion",
  topic: "Kinematics",
  difficulty: "Intermediate",
  duration: "5 min",
  icon: "↗",
  description:
    "See how launch speed and angle shape a ball’s path through the air.",
  objective: "Predict and compare the horizontal range of a launched object.",
  formula: "x = v₀ cos(θ)t · y = h + v₀ sin(θ)t − ½gt²",
  modelNote:
    "Ideal model: air resistance and object size are ignored; gravity is fixed at 9.81 m/s².",
  misconception:
    "A 45° launch always travels farthest. That is true only when launch and landing heights match in this no-drag model.",
  controls: [
    {
      key: "speed",
      label: "Launch speed",
      min: 5,
      max: 40,
      step: 1,
      value: 20,
      unit: "m/s",
    },
    {
      key: "angle",
      label: "Launch angle",
      min: 10,
      max: 80,
      step: 1,
      value: 45,
      unit: "°",
    },
    {
      key: "height",
      label: "Launch height",
      min: 0,
      max: 10,
      step: 0.5,
      value: 0,
      unit: "m",
    },
  ],
  prediction: {
    key: "range",
    label: "Horizontal range",
    unit: "m",
    step: 0.1,
    max: 250,
  },
  activity: {
    title: "Find the farthest launch",
    goal: "Use evidence from the model to find a launch angle that maximizes range at your chosen speed.",
    steps: [
      "Set launch height to 0 m, choose a speed, set angle to 30°, save a range prediction, and run the model.",
      "Keep speed and height the same, set angle to 45°, and run the model again.",
      "Keep speed and height the same, run at 60°, then compare all three measured ranges and explain the pattern.",
    ],
    checkpoints: [
      {
        id: "thirty-degree",
        inputs: { angle: 30, height: 0 },
        groupKey: "speed",
        groupLabel: "launch speed",
        requiresPrediction: true,
        predictionLabel: "30° setup",
      },
      {
        id: "forty-five-degree",
        inputs: { angle: 45, height: 0 },
        groupKey: "speed",
        groupLabel: "launch speed",
      },
      {
        id: "sixty-degree",
        inputs: { angle: 60, height: 0 },
        groupKey: "speed",
        groupLabel: "launch speed",
      },
    ],
  },
  questions: [
    {
      prompt:
        "At the same launch speed and level ground, which angle gives the greatest range in this ideal model?",
      options: ["30°", "45°", "60°"],
      answer: 1,
      explanation:
        "At 45°, sin(2θ) is 1, so the level-ground range v₀² sin(2θ)/g is greatest. This result assumes no air resistance and equal launch and landing heights.",
    },
    {
      prompt:
        "For a projectile that launches and lands at the same height, what happens to its ideal range if launch speed doubles at the same angle?",
      options: [
        "It doubles",
        "It becomes four times as large",
        "It stays the same",
      ],
      answer: 1,
      explanation:
        "For a level launch and landing, range is proportional to speed squared: R = v₀² sin(2θ)/g. Doubling speed therefore multiplies range by four. A different launch height changes the flight time and this simple range relation no longer applies.",
    },
  ],
};
