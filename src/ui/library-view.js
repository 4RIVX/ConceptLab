import { el, html, svgEl } from "./dom.js";

/** @typedef {import("../data/simulations.js").SimulationDefinition} SimulationDefinition */
/** @typedef {import("./state.js").AppState} AppState */
/** @typedef {import("../domain/progress.js").ProgressData} ProgressData */

/** @param {SimulationDefinition[]} simulations @param {AppState} state @returns {SimulationDefinition[]} */
export function filterSimulations(simulations, state) {
  return simulations.filter((simulation) => {
    const text =
      `${simulation.title} ${simulation.topic} ${simulation.description}`.toLowerCase();
    return (
      text.includes(state.search.toLowerCase()) &&
      (state.difficulty === "All levels" ||
        simulation.difficulty === state.difficulty)
    );
  });
}

/** @param {SimulationDefinition} simulation @param {number} index @param {ProgressData} progress */
function renderCard(simulation, index, progress) {
  const completed = progress.completedActivities.includes(simulation.id);
  return el("article", { className: "simulation-card" }, [
    el("div", { className: "card-topline" }, [
      el("span", { className: "card-icon", "aria-hidden": "true" }, [
        simulation.icon,
      ]),
      el("span", { className: "card-number" }, [`0${index + 1}`]),
    ]),
    el("div", { className: "card-meta" }, [
      simulation.topic,
      el("span", { "aria-hidden": "true" }, ["·"]),
      simulation.difficulty,
    ]),
    el("h3", {}, [html`${simulation.title}`]),
    el("p", {}, [html`${simulation.description}`]),
    el("div", { className: "card-bottom" }, [
      el("span", {}, [
        `${simulation.duration} · ${completed ? "Activity complete" : "Guided experiment"}`,
      ]),
      el(
        "a",
        {
          className: "card-link",
          href: `#lab/${simulation.id}`,
          "aria-label": `Open ${simulation.title} lab`,
        },
        ["Open lab →"],
      ),
    ]),
  ]);
}

/** @param {SimulationDefinition[]} simulations @param {AppState} state @param {ProgressData} progress */
function renderCards(simulations, state, progress) {
  const results = filterSimulations(simulations, state);
  const cards = results.length
    ? results.map((simulation, index) =>
        renderCard(simulation, index, progress),
      )
    : [
        el("div", { className: "empty-state" }, [
          el("span", { "aria-hidden": "true" }, ["⌕"]),
          el("h3", {}, ["No matching experiments"]),
          el("p", {}, ["Try a different search or difficulty."]),
        ]),
      ];
  return { cards, count: results.length };
}

function renderTrajectory() {
  return svgEl(
    "svg",
    {
      class: "hero-trajectory",
      viewBox: "0 0 480 320",
      role: "img",
      "aria-label": "A curved projectile path with measurement marks",
    },
    [
      svgEl("title", {}, ["Experiment, observe, understand"]),
      svgEl("path", { class: "hero-path", d: "M46 270 C95 55 236 28 424 270" }),
      svgEl("path", { class: "hero-ground", d: "M32 270 H450" }),
      svgEl("circle", { class: "hero-start", cx: 46, cy: 270, r: 8 }),
      svgEl("circle", { class: "hero-end", cx: 424, cy: 270, r: 8 }),
      svgEl("line", { class: "hero-guide", x1: 236, y1: 82, x2: 236, y2: 270 }),
      svgEl("circle", { class: "hero-apex", cx: 236, cy: 82, r: 5 }),
      svgEl("text", { class: "hero-mark", x: 240, y: 298 }, ["range"]),
      svgEl("text", { class: "hero-mark", x: 245, y: 185 }, ["height"]),
    ],
  );
}

/** @returns {HTMLElement} */
function renderHeroCopy() {
  return el("div", { className: "hero-copy" }, [
    el("span", { className: "eyebrow" }, ["THE PHYSICS PLAYGROUND"]),
    el("h1", { tabindex: "-1" }, [
      "Curiosity is a ",
      el("span", { className: "serif-accent" }, ["hands-on"]),
      " subject.",
    ]),
    el("p", {}, [
      "Change one thing. See what happens. Build an intuition you can take beyond the screen.",
    ]),
    el("a", { className: "button button-primary", href: "#simulations" }, [
      "Explore experiments ↓",
    ]),
  ]);
}

/** @returns {HTMLElement} */
function renderHeroArt() {
  return el(
    "div",
    {
      className: "hero-art",
      "aria-label": "Illustration of a physics experiment trajectory",
    },
    [
      el("div", { className: "art-label art-label-top" }, ["OBSERVE ↗"]),
      renderTrajectory(),
      el("div", { className: "art-label art-label-bottom" }, [
        "TEST · REFLECT · LEARN",
      ]),
    ],
  );
}

/** @returns {HTMLElement} */
function renderHero() {
  return el("section", { className: "hero-section" }, [
    renderHeroCopy(),
    renderHeroArt(),
    el("div", { className: "hero-footnote" }, [
      el("span", { className: "status-dot", "aria-hidden": "true" }),
      "No lab equipment required · Works on your device",
    ]),
  ]);
}

/** @param {AppState} state @returns {HTMLElement} */
function renderDifficultyFilter(state) {
  return el(
    "select",
    { id: "difficulty-filter", "aria-label": "Filter by difficulty" },
    [
      ...["All levels", "Beginner", "Intermediate"].map((level) =>
        el("option", { value: level, selected: state.difficulty === level }, [
          level,
        ]),
      ),
    ],
  );
}

/** @param {AppState} state @param {number} count @returns {HTMLElement} */
function renderLibraryToolbar(state, count) {
  return el("div", { className: "library-toolbar" }, [
    el("label", { className: "search-field" }, [
      el("span", { className: "visually-hidden" }, ["Search experiments"]),
      el("input", {
        id: "search-input",
        type: "search",
        placeholder: "Search a concept or topic",
        value: state.search,
        autocomplete: "off",
      }),
    ]),
    el("label", { className: "filter-field" }, [
      el("span", { className: "visually-hidden" }, ["Filter by difficulty"]),
      renderDifficultyFilter(state),
    ]),
    el(
      "span",
      { className: "result-count", id: "result-count", "aria-live": "polite" },
      [`${count} ${count === 1 ? "experiment" : "experiments"}`],
    ),
  ]);
}

/** @returns {HTMLElement} */
function renderLibraryHeading() {
  return el("div", { className: "section-heading" }, [
    el("div", {}, [
      el("span", { className: "eyebrow" }, ["YOUR CONCEPT LIBRARY"]),
      el("h2", { id: "library-title" }, [
        "Choose a concept. Run an experiment.",
      ]),
    ]),
    el("p", {}, [
      "Three focused models. Clear variables, guided questions, and results that respond to you.",
    ]),
  ]);
}

/** @param {AppState} state @param {SimulationDefinition[]} simulations @param {ProgressData} progress @returns {HTMLElement} */
function renderLibrarySection(state, simulations, progress) {
  const { cards, count } = renderCards(simulations, state, progress);
  return el(
    "section",
    {
      className: "library-section",
      id: "simulations",
      "aria-labelledby": "library-title",
    },
    [
      renderLibraryHeading(),
      renderLibraryToolbar(state, count),
      el(
        "div",
        { className: "simulation-grid", id: "simulation-cards" },
        cards,
      ),
    ],
  );
}

/** @returns {HTMLElement} */
function renderLearningNote() {
  return el("section", { className: "learning-note" }, [
    el("span", { className: "note-icon", "aria-hidden": "true" }, ["✳"]),
    el("div", {}, [
      el("h2", {}, ["Make a prediction. Then find out."]),
      el("p", {}, [
        "Each lab starts with a question, not just a formula. Change the controls, compare the result, and see the reasoning behind it.",
      ]),
    ]),
    el("a", { href: "#about" }, ["Our learning approach →"]),
  ]);
}

/** @param {AppState} state @param {SimulationDefinition[]} simulations @param {ProgressData} progress @returns {HTMLElement} */
export function renderLibraryPage(state, simulations, progress) {
  return el("div", {}, [
    renderHero(),
    renderLibrarySection(state, simulations, progress),
    renderLearningNote(),
  ]);
}

/** @param {HTMLElement} app @param {AppState} state @param {SimulationDefinition[]} simulations @param {ProgressData} progress @returns {void} */
export function updateLibraryCards(app, state, simulations, progress) {
  const container = app.querySelector("#simulation-cards");
  const count = app.querySelector("#result-count");
  if (!container || !count) return;
  const results = renderCards(simulations, state, progress);
  container.replaceChildren(...results.cards);
  count.textContent = `${results.count} ${results.count === 1 ? "experiment" : "experiments"}`;
}
