import { el, html, svgEl, formatNumber } from "./dom.js";

/** @param {string} title @param {string[]} headings @param {string[][]} rows */
function renderDataTable(title, headings, rows) {
  const header = el(
    "tr",
    {},
    headings.map((heading) => el("th", { scope: "col" }, [heading])),
  );
  const body = rows.map((row) =>
    el(
      "tr",
      {},
      row.map((value) => el("td", {}, [value])),
    ),
  );
  const table = el("table", {}, [
    el("caption", { className: "visually-hidden" }, [title]),
    el("thead", {}, [header]),
    el("tbody", {}, body),
  ]);
  return el("details", { className: "chart-data" }, [
    el("summary", {}, [`Show ${title} data table`]),
    el("div", { className: "table-scroll" }, [table]),
  ]);
}

/**
 * Builds an accessible figure with a text summary and tabular point data.
 * @param {{ id: string, title: string, summary: string, graphic: SVGElement, viewBox: string, headings: string[], rows: string[][] }} chart - Chart content and accessible labels.
 * @returns {HTMLElement} The complete chart figure.
 */
export function renderFigure({
  id,
  title,
  summary,
  graphic,
  viewBox,
  headings,
  rows,
}) {
  const svg = svgEl(
    "svg",
    {
      class: "simulation-svg chart-svg",
      viewBox,
      role: "img",
      "aria-labelledby": `${id}-title`,
      "aria-describedby": `${id}-description`,
    },
    [
      svgEl("title", { id: `${id}-title` }, [title]),
      svgEl("desc", { id: `${id}-description` }, [summary]),
      graphic,
    ],
  );
  return el("figure", { className: "chart-figure" }, [
    svg,
    el("figcaption", { className: "chart-summary" }, [summary]),
    renderDataTable(title, headings, rows),
  ]);
}

/** @param {{ width: number, height: number }} frame @param {{ xMax: number, yMin: number, yMax: number }} bounds */
function createScales(frame, bounds) {
  const left = 64;
  const right = frame.width - 18;
  const top = 24;
  const bottom = frame.height - 48;
  /** @type {(value: number) => number} */
  const x = (value) => left + (value / (bounds.xMax || 1)) * (right - left);
  /** @type {(value: number) => number} */
  const y = (value) =>
    bottom -
    ((value - bounds.yMin) / (bounds.yMax - bounds.yMin || 1)) * (bottom - top);
  return { left, right, top, bottom, x, y };
}

/** @param {ReturnType<typeof createScales>} scale @param {{ width: number, height: number }} frame @param {number} midY */
function axisLines(scale, frame, midY) {
  return [
    svgEl("line", {
      class: "chart-axis",
      x1: scale.left,
      y1: scale.top,
      x2: scale.left,
      y2: scale.bottom,
    }),
    svgEl("line", {
      class: "chart-axis",
      x1: scale.left,
      y1: midY,
      x2: scale.right,
      y2: midY,
    }),
    svgEl("line", {
      class: "chart-grid",
      x1: scale.left,
      y1: scale.top,
      x2: scale.right,
      y2: scale.top,
    }),
  ];
}

/** @param {ReturnType<typeof createScales>} scale @param {{ width: number, height: number }} frame @param {{ xLabel: string, yLabel: string, xMax: number }} config */
function axisLabels(scale, frame, config) {
  return [
    svgEl(
      "text",
      { class: "chart-tick", x: scale.left, y: frame.height - 18 },
      ["0"],
    ),
    svgEl(
      "text",
      {
        class: "chart-tick",
        x: scale.right,
        y: frame.height - 18,
        "text-anchor": "end",
      },
      [html`${formatNumber(config.xMax, 1)}`],
    ),
    svgEl(
      "text",
      {
        class: "chart-label",
        x: (scale.left + scale.right) / 2,
        y: frame.height - 5,
        "text-anchor": "middle",
      },
      [config.xLabel],
    ),
    svgEl("text", { class: "chart-label", x: 16, y: scale.top + 8 }, [
      config.yLabel,
    ]),
  ];
}

/** @param {ReturnType<typeof createScales>} scale @param {{ width: number, height: number }} frame @param {{ xLabel: string, yLabel: string, xMax: number, yMin: number, yMax: number }} config */
function axisNodes(scale, frame, config) {
  const midY = config.yMin <= 0 && config.yMax >= 0 ? scale.y(0) : scale.bottom;
  return [
    ...axisLines(scale, frame, midY),
    ...axisLabels(scale, frame, config),
  ];
}

/**
 * Creates consistent coordinate scales and SVG axes.
 * @param {{ xLabel: string, yLabel: string, xMax: number, yMin?: number, yMax: number }} config - Axis labels and domain.
 * @returns {{ x: (value: number) => number, y: (value: number) => number, element: SVGElement }} Axis scales and rendered nodes.
 */
export function chartAxes({ xLabel, yLabel, xMax, yMin = 0, yMax }) {
  const frame = { width: 660, height: 330 };
  const bounds = { xMax, yMin, yMax };
  const scale = createScales(frame, bounds);
  const element = svgEl(
    "g",
    {},
    axisNodes(scale, frame, { ...bounds, xLabel, yLabel }),
  );
  return { x: scale.x, y: scale.y, element };
}
