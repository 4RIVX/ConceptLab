import { formatNumber, el, svgEl } from "./dom.js";
import { chartAxes, renderFigure } from "./chart-base.js";

/** @typedef {{ time: number, x: number, y: number }} ProjectilePoint */
/** @typedef {{ horizontalSpeed: number, verticalSpeed: number, flightTime: number, maxHeight: number, range: number, points: ProjectilePoint[] }} ProjectileResult */
/** @typedef {{ acceleration: number, finalVelocity: number, displacement: number, force: number, mass: number, duration: number }} NetForceResult */
/** @typedef {{ time: number, angle: number }} PendulumPoint */
/** @typedef {{ length: number, mass: number, angle: number, gravity: number, angularFrequency: number, period: number, maxSpeed: number, points: PendulumPoint[] }} PendulumResult */
/** @typedef {ProjectileResult | NetForceResult | PendulumResult} PhysicsResult */

/** @param {ProjectileResult} result */
function projectileChart(result) {
  const axes = chartAxes({
    xLabel: "Distance (m)",
    yLabel: "Height (m)",
    xMax: result.range,
    yMax: Math.max(1, result.maxHeight * 1.16),
  });
  const points = result.points
    .map(
      (point) => `${axes.x(point.x).toFixed(1)},${axes.y(point.y).toFixed(1)}`,
    )
    .join(" ");
  const line = svgEl("polyline", {
    class: "chart-line chart-line-amber",
    points,
  });
  const markers = svgEl("circle", {
    class: "chart-endpoint",
    cx: axes.x(result.range),
    cy: axes.y(0),
    r: 5,
  });
  const graphic = svgEl("g", {}, [axes.element, line, markers]);
  const rows = result.points.map((point) => [
    formatNumber(point.time),
    formatNumber(point.x),
    formatNumber(point.y),
  ]);
  return renderFigure({
    id: "projectile-chart",
    title: "Projectile trajectory",
    summary: `Range ${formatNumber(result.range)} m; maximum height ${formatNumber(result.maxHeight)} m. The ideal path ignores air resistance.`,
    graphic,
    viewBox: "0 0 660 330",
    headings: ["Time (s)", "Distance (m)", "Height (m)"],
    rows,
  });
}

/** @param {NetForceResult} result */
function velocityChart(result) {
  const low = Math.min(0, result.finalVelocity);
  const high = Math.max(0, result.finalVelocity);
  const padding = Math.max((high - low) * 0.18, 0.75);
  const axes = chartAxes({
    xLabel: "Time (s)",
    yLabel: "Velocity (m/s)",
    xMax: result.duration,
    yMin: low - padding,
    yMax: high + padding,
  });
  const points = `${axes.x(0)},${axes.y(0)} ${axes.x(result.duration)},${axes.y(result.finalVelocity)}`;
  const graphic = svgEl("g", {}, [
    axes.element,
    svgEl("polyline", { class: "chart-line chart-line-blue", points }),
  ]);
  const rows = [
    ["0", "0"],
    [formatNumber(result.duration, 1), formatNumber(result.finalVelocity)],
  ];
  return renderFigure({
    id: "velocity-chart",
    title: "Velocity over time",
    summary: `Velocity changes linearly from zero to ${formatNumber(result.finalVelocity)} m/s in ${formatNumber(result.duration, 1)} s.`,
    graphic,
    viewBox: "0 0 660 330",
    headings: ["Time (s)", "Velocity (m/s)"],
    rows,
  });
}

/** @param {PendulumResult} result */
function pendulumChart(result) {
  const amplitude = Math.max(result.angle * 1.2, 1);
  const axes = chartAxes({
    xLabel: "Time (s)",
    yLabel: "Angle (°)",
    xMax: result.period,
    yMin: -amplitude,
    yMax: amplitude,
  });
  const points = result.points
    .map(
      (point) =>
        `${axes.x(point.time).toFixed(1)},${axes.y(point.angle).toFixed(1)}`,
    )
    .join(" ");
  const graphic = svgEl("g", {}, [
    axes.element,
    svgEl("polyline", { class: "chart-line chart-line-amber", points }),
  ]);
  const rows = result.points.map((point) => [
    formatNumber(point.time),
    formatNumber(point.angle, 1),
  ]);
  return renderFigure({
    id: "pendulum-chart",
    title: "Pendulum angle over one period",
    summary: `A cosine curve shows the ${formatNumber(result.angle, 1)}° release over a ${formatNumber(result.period)} s period using the small-angle model.`,
    graphic,
    viewBox: "0 0 660 330",
    headings: ["Time (s)", "Angle (°)"],
    rows,
  });
}

/** @param {NetForceResult} result */
function renderForceBody(result) {
  return [
    svgEl("line", { class: "ground-line", x1: 52, y1: 174, x2: 468, y2: 174 }),
    svgEl("rect", {
      class: "force-block",
      x: 218,
      y: 111,
      width: 84,
      height: 62,
      rx: 8,
    }),
    svgEl(
      "text",
      { class: "block-label", x: 260, y: 148, "text-anchor": "middle" },
      [`${formatNumber(result.mass, 1)} kg`],
    ),
  ];
}

/** @param {number} direction @param {number} end */
function arrowHead(direction, end) {
  const path =
    direction < 0
      ? `M ${end} 85 l 13 -8 v 16 z`
      : `M ${end} 85 l -13 -8 v 16 z`;
  return svgEl("path", { class: "force-arrow-head", d: path });
}

/** @param {number} direction @param {NetForceResult} result @param {number} start @param {number} end */
function renderForceArrow(direction, result, start, end) {
  if (direction === 0)
    return [
      svgEl(
        "text",
        { class: "zero-force-label", x: 260, y: 85, "text-anchor": "middle" },
        ["Balanced · no acceleration"],
      ),
    ];
  const line = svgEl("line", {
    class: "force-arrow",
    x1: start,
    y1: 85,
    x2: end,
    y2: 85,
  });
  const label = svgEl(
    "text",
    {
      class: "force-label",
      x: (start + end) / 2,
      y: 68,
      "text-anchor": "middle",
    },
    [`${formatNumber(Math.abs(result.force), 1)} N net force`],
  );
  return [line, label, arrowHead(direction, end)];
}

/** @param {NetForceResult} result */
function forceDiagram(result) {
  const direction = Math.sign(result.force);
  const start = direction < 0 ? 218 : 302;
  const end = direction < 0 ? 100 : 420;
  const accessibility = `Block mass ${formatNumber(result.mass, 1)} kg; net force ${formatNumber(result.force, 1)} N; acceleration ${formatNumber(result.acceleration)} m/s²`;
  const graphics = [
    svgEl("title", {}, ["Net force on a block"]),
    svgEl("desc", {}, [
      "The arrow direction follows the sign of the applied net force. The block starts from rest on a frictionless surface.",
    ]),
    ...renderForceBody(result),
    ...renderForceArrow(direction, result, start, end),
    svgEl(
      "text",
      { class: "diagram-caption", x: 260, y: 207, "text-anchor": "middle" },
      ["Constant force · starts at rest"],
    ),
  ];
  return svgEl(
    "svg",
    {
      class: "simulation-svg force-diagram",
      viewBox: "0 0 520 230",
      role: "img",
      "aria-label": accessibility,
    },
    graphics,
  );
}

/**
 * Selects the visualization matching a simulation's physics result.
 * @param {import("../data/simulations.js").SimulationDefinition} simulation - Lab definition.
 * @param {PhysicsResult} result - Result from the deterministic model.
 * @returns {HTMLElement} One chart, or the force diagram and graph together.
 */
export function getPlot(simulation, result) {
  if (simulation.id === "projectile")
    return projectileChart(/** @type {ProjectileResult} */ (result));
  if (simulation.id === "forces") {
    const force = forceDiagram(/** @type {NetForceResult} */ (result));
    const velocity = velocityChart(/** @type {NetForceResult} */ (result));
    return el("div", { className: "force-visuals" }, [force, velocity]);
  }
  return pendulumChart(/** @type {PendulumResult} */ (result));
}
