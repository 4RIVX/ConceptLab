import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { el, escapeHtml, formatNumber, html, svgEl } from "../src/ui/dom.js";

/** @param {(document: Document) => void} run */
function withDocument(run) {
  const dom = new JSDOM("<!doctype html><html><body></body></html>");
  const original = Object.getOwnPropertyDescriptor(globalThis, "document");
  globalThis.document = dom.window.document;
  try {
    run(dom.window.document);
  } finally {
    if (original) Object.defineProperty(globalThis, "document", original);
    else delete globalThis.document;
    dom.window.close();
  }
}

test("html text escapes scripts, quotes, and punctuation before use", () => {
  const payload = `<script>alert("x")</script> ' & javascript:alert(1)`;
  const safeText = html`${payload} ${7} ${null}`;
  assert.equal(String(safeText), `${escapeHtml(payload)} 7 `);
  assert.equal(safeText.text, `${payload} 7 `);
  assert.equal(escapeHtml(null), "");
});

test("element helpers create text nodes and reject event handlers and unsafe URL schemes", () => {
  withDocument((document) => {
    const text = `<img src=x onerror=alert(1)>`;
    const paragraph = el("p", { className: "safe" }, [
      html`${text}`,
      document.createElement("em"),
      null,
      4,
    ]);
    const link = el(
      "a",
      { href: " java\nscript:alert(1)", onclick: "alert(1)" },
      ["unsafe"],
    );
    const button = el("button", {
      disabled: true,
      required: false,
      title: "ready",
    });
    assert.equal(paragraph.textContent, `${text}4`);
    assert.equal(paragraph.querySelector("img"), null);
    assert.equal(link.hasAttribute("href"), false);
    assert.equal(link.hasAttribute("onclick"), false);
    assert.equal(button.hasAttribute("disabled"), true);
    assert.equal(button.hasAttribute("required"), false);
    assert.equal(button.title, "ready");
  });
});

test("SVG helper filters unsafe attributes and number formatting handles boundaries", () => {
  withDocument(() => {
    const image = svgEl(
      "image",
      { href: "data:image/svg+xml,bad", onload: "run()", width: 10 },
      ["label"],
    );
    assert.equal(image.hasAttribute("href"), false);
    assert.equal(image.hasAttribute("onload"), false);
    assert.equal(image.getAttribute("width"), "10");
    assert.equal(formatNumber(1.235), "1.24");
    assert.equal(formatNumber(0.001), "0");
    assert.equal(formatNumber(Number.NaN), "0");
  });
});
