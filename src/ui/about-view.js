import { el } from "./dom.js";

/** @returns {HTMLElement} */
export function renderAboutPage() {
  return el("section", { className: "about-page" }, [
    el("span", { className: "eyebrow" }, ["WHY CONCEPTLAB"]),
    el("h1", { tabindex: "-1" }, ["Understanding comes from trying things."]),
    el("div", { className: "about-grid" }, [
      renderPrinciple(
        "01",
        "Start with a question",
        "Make a prediction before the model gives you an answer. Your first idea is evidence you can compare.",
      ),
      renderPrinciple(
        "02",
        "Change one thing",
        "Move an input and watch the result respond. Each visualization is drawn from deterministic equations, not decorative motion.",
      ),
      renderPrinciple(
        "03",
        "Explain what you saw",
        "Guided experiments and short knowledge checks connect the result back to the concept and its assumptions.",
      ),
    ]),
    el("div", { className: "about-callout" }, [
      el("div", {}, [
        el("span", { className: "panel-kicker" }, ["A NOTE ON THE MODELS"]),
        el("h2", {}, ["Simplified on purpose. Honest about the limits."]),
      ]),
      el("p", {}, [
        "Each lab names the equations and assumptions it uses. These small models are for learning, not engineering design or real-world prediction. Values and progress remain on your device.",
      ]),
    ]),
    el("a", { className: "button button-primary", href: "#library" }, [
      "Go to the concept library →",
    ]),
  ]);
}

/** @param {string} number @param {string} title @param {string} description */
function renderPrinciple(number, title, description) {
  return el("article", {}, [
    el("span", { className: "about-number" }, [number]),
    el("h2", {}, [title]),
    el("p", {}, [description]),
  ]);
}
