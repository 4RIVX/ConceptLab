export const SIMULATIONS = [
  {
    id: "projectile",
    title: "Projectile motion",
    topic: "Kinematics",
    difficulty: "Intermediate",
    duration: "5 min",
    icon: "↗",
    description: "See how launch speed and angle shape a ball’s path through the air.",
    objective: "Predict and compare the horizontal range of a launched object.",
    formula: "x = v₀ cos(θ)t · y = h + v₀ sin(θ)t − ½gt²",
    modelNote: "Ideal model: air resistance and object size are ignored; gravity is fixed at 9.81 m/s².",
    controls: [
      { key: "speed", label: "Launch speed", min: 5, max: 40, step: 1, value: 20, unit: "m/s" },
      { key: "angle", label: "Launch angle", min: 10, max: 80, step: 1, value: 45, unit: "°" },
      { key: "height", label: "Launch height", min: 0, max: 10, step: 0.5, value: 0, unit: "m" }
    ],
    prediction: { key: "range", label: "Horizontal range", unit: "m", step: 0.1, max: 250 },
    activity: {
      title: "Find the farthest launch",
      goal: "Use evidence from the model to find a launch angle that maximizes range at your chosen speed.",
      steps: [
        "Set launch height to 0 m, choose a speed, set angle to 30°, save a range prediction, and run the model.",
        "Keep speed and height the same, set angle to 45°, and run the model again.",
        "Keep speed and height the same, run at 60°, then compare all three measured ranges and explain the pattern."
      ],
      checkpoints: [
        { id: "thirty-degree", inputs: { angle: 30, height: 0 }, groupKey: "speed", groupLabel: "launch speed", requiresPrediction: true, predictionLabel: "30° setup" },
        { id: "forty-five-degree", inputs: { angle: 45, height: 0 }, groupKey: "speed", groupLabel: "launch speed" },
        { id: "sixty-degree", inputs: { angle: 60, height: 0 }, groupKey: "speed", groupLabel: "launch speed" }
      ]
    },
    questions: [
      {
        prompt: "At the same launch speed and level ground, which angle gives the greatest range in this ideal model?",
        options: ["30°", "45°", "60°"],
        answer: 1,
        explanation: "At 45°, sin(2θ) is 1, so the level-ground range v₀² sin(2θ)/g is greatest. This result assumes no air resistance and equal launch and landing heights."
      },
      {
        prompt: "For a projectile that launches and lands at the same height, what happens to its ideal range if launch speed doubles at the same angle?",
        options: ["It doubles", "It becomes four times as large", "It stays the same"],
        answer: 1,
        explanation: "For a level launch and landing, range is proportional to speed squared: R = v₀² sin(2θ)/g. Doubling speed therefore multiplies range by four. A different launch height changes the flight time and this simple range relation no longer applies."
      }
    ]
  },
  {
    id: "forces",
    title: "Force & acceleration",
    topic: "Newton’s laws",
    difficulty: "Beginner",
    duration: "4 min",
    icon: "⇢",
    description: "Change the net force or mass and watch Newton’s second law in action.",
    objective: "Investigate how net force and mass determine acceleration.",
    formula: "a = Fₙₑₜ / m · v = at · Δx = ½at²",
    modelNote: "One-dimensional motion from rest with a constant net force; friction is not included.",
    controls: [
      { key: "force", label: "Net force", min: -40, max: 40, step: 1, value: 12, unit: "N" },
      { key: "mass", label: "Mass", min: 1, max: 20, step: 0.5, value: 4, unit: "kg" },
      { key: "duration", label: "Elapsed time", min: 1, max: 6, step: 0.5, value: 3, unit: "s" }
    ],
    prediction: { key: "acceleration", label: "Acceleration", unit: "m/s²", step: 0.1, max: 40 },
    activity: {
      title: "Keep acceleration, change the mass",
      goal: "Find two different force–mass pairs that produce the same acceleration.",
      steps: [
        "Start with a 4 kg object and a 12 N net force. Predict its acceleration.",
        "Run the experiment, then double the mass without changing the force.",
        "Adjust force until acceleration returns to its first value; explain the relationship."
      ],
      checkpoints: [
        { id: "baseline", inputs: { force: 12, mass: 4 } },
        { id: "double-mass", inputs: { force: 12, mass: 8 } },
        { id: "restore-acceleration", inputs: { force: 24, mass: 8 } }
      ]
    },
    questions: [
      {
        prompt: "A 6 kg object experiences a net force of 18 N. What is its acceleration?",
        options: ["3 m/s²", "12 m/s²", "108 m/s²"],
        answer: 0,
        explanation: "Newton’s second law gives a = Fₙₑₜ/m = 18 N / 6 kg = 3 m/s²."
      },
      {
        prompt: "With the same net force, what happens to acceleration when mass doubles?",
        options: ["It doubles", "It halves", "It does not change"],
        answer: 1,
        explanation: "Because a = Fₙₑₜ/m, doubling mass while holding net force constant halves the acceleration."
      }
    ]
  },
  {
    id: "pendulum",
    title: "Pendulum motion",
    topic: "Oscillations",
    difficulty: "Beginner",
    duration: "5 min",
    icon: "↕",
    description: "Change a pendulum’s length, mass, or release angle and explore its swing.",
    objective: "Test which properties affect a pendulum’s period in the small-angle model.",
    formula: "T ≈ 2π√(L/g) · ω = √(g/L)",
    modelNote: "Small-angle approximation (release angle ≤20°); no pivot friction or air resistance. Mass cancels from the ideal period.",
    controls: [
      { key: "length", label: "Pendulum length", min: 0.5, max: 3, step: 0.1, value: 1, unit: "m" },
      { key: "mass", label: "Bob mass", min: 0.5, max: 5, step: 0.5, value: 1, unit: "kg" },
      { key: "angle", label: "Release angle", min: 5, max: 20, step: 1, value: 10, unit: "°" }
    ],
    prediction: { key: "period", label: "Period", unit: "s", step: 0.01, max: 10 },
    activity: {
      title: "Does mass change a swing?",
      goal: "Compare the period of two pendulums with different masses, then change the length.",
      steps: [
        "Set length to 1 m and release angle to 10°. Predict the period for a 1 kg bob and run it.",
        "Keep length and angle the same, increase mass to 3 kg, and compare the period.",
        "Return mass to 1 kg, increase length to 2 m, and describe how the period changes."
      ],
      checkpoints: [
        { id: "baseline", inputs: { length: 1, mass: 1, angle: 10 }, requiresPrediction: true, predictionLabel: "1 m, 1 kg, 10° baseline" },
        { id: "mass-change", inputs: { length: 1, mass: 3, angle: 10 } },
        { id: "length-change", inputs: { length: 2, mass: 1, angle: 10 } }
      ]
    },
    questions: [
      {
        prompt: "In the ideal small-angle model, which change increases a pendulum’s period?",
        options: ["Increasing the bob mass", "Increasing the length", "Changing the bob’s colour"],
        answer: 1,
        explanation: "The period is T ≈ 2π√(L/g). A longer pendulum swings more slowly and has a longer period; mass is not in this model’s period equation."
      },
      {
        prompt: "If pendulum length becomes four times as large, what happens to its ideal period?",
        options: ["It doubles", "It becomes four times as large", "It stays the same"],
        answer: 0,
        explanation: "Period is proportional to the square root of length, so multiplying length by four multiplies the period by √4 = 2, assuming gravity and the small-angle model stay the same."
      }
    ]
  }
];

export function getSimulation(id) {
  return SIMULATIONS.find((simulation) => simulation.id === id) ?? null;
}