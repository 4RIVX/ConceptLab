const HTML_ESCAPE = Object.freeze({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
});
/** @type {Record<string, string>} */
const HTML_ESCAPE_MAP = HTML_ESCAPE;

const BOOLEAN_ATTRIBUTES = new Set([
  "checked",
  "disabled",
  "selected",
  "multiple",
  "required",
]);
const URL_ATTRIBUTES = new Set([
  "href",
  "src",
  "action",
  "formaction",
  "xlink:href",
]);

/** @typedef {{ text: string, escaped: string, toString(): string }} HtmlText */

/**
 * Creates escaped text for safe interpolation into text-oriented HTML contexts.
 * @param {unknown} value - Value to encode.
 * @returns {string} HTML-escaped text.
 */
export function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) => HTML_ESCAPE_MAP[character],
  );
}

/**
 * Escapes every interpolation while retaining its plain-text value for DOM text nodes.
 * @param {TemplateStringsArray} strings - Literal template parts.
 * @param {...unknown} values - Untrusted values to interpolate as text.
 * @returns {HtmlText} Safe text representation.
 */
export function html(strings, ...values) {
  const text = strings.reduce(
    (output, part, index) => output + part + String(values[index] ?? ""),
    "",
  );
  const escaped = strings.reduce(
    (output, part, index) => output + part + escapeHtml(values[index]),
    "",
  );
  return Object.freeze({ text, escaped, toString: () => escaped });
}

/** @param {unknown} value @returns {value is Node} */
function isNode(value) {
  return Boolean(value && typeof value === "object" && "nodeType" in value);
}

/** @param {string} value @returns {boolean} */
function isSafeUrl(value) {
  const hasControl = value
    .split("")
    .some(
      (character) =>
        character.charCodeAt(0) <= 32 || character.charCodeAt(0) === 127,
    );
  const compact = value.trim().toLowerCase();
  return !hasControl && !/^(javascript|vbscript|data):/.test(compact);
}

/** @param {HTMLElement | SVGElement} parent @param {Array<Node | HtmlText | string | number | null | undefined>} children */
function appendChildren(parent, children) {
  for (const child of children) {
    if (child === null || child === undefined) continue;
    if (isNode(child)) parent.append(child);
    else if (typeof child === "object" && "text" in child)
      parent.append(document.createTextNode(child.text));
    else parent.append(document.createTextNode(String(child)));
  }
}

/**
 * Creates an HTML element using text nodes and validated attributes only.
 * @template {keyof HTMLElementTagNameMap} Tag
 * @param {Tag} tagName - Element tag.
 * @param {Record<string, string | number | boolean | null | undefined>} [attributes={}] - Attributes to set.
 * @param {Array<Node | HtmlText | string | number | null | undefined>} [children=[]] - Child nodes or text.
 * @returns {HTMLElementTagNameMap[Tag]} Created element.
 */
export function el(tagName, attributes = {}, children = []) {
  const element = document.createElement(tagName);
  for (const [name, value] of Object.entries(attributes))
    setAttribute(element, name, value);
  appendChildren(element, children);
  return element;
}

/** @param {HTMLElement} element @param {string} name @param {string | number | boolean | null | undefined} value */
function setAttribute(element, name, value) {
  if (
    value === null ||
    value === undefined ||
    isEventAttribute(name) ||
    isUnsafeUrlAttribute(name, value)
  )
    return;
  if (setBooleanAttribute(element, name, value)) return;
  applyAttribute(element, name, value);
}

/** @param {string} name @returns {boolean} */
function isEventAttribute(name) {
  return /^on/i.test(name);
}

/** @param {string} name @param {string | number | boolean} value @returns {boolean} */
function isUnsafeUrlAttribute(name, value) {
  return URL_ATTRIBUTES.has(name.toLowerCase()) && !isSafeUrl(String(value));
}

/** @param {HTMLElement} element @param {string} name @param {string | number | boolean} value @returns {boolean} */
function setBooleanAttribute(element, name, value) {
  if (!BOOLEAN_ATTRIBUTES.has(name.toLowerCase())) return false;
  if (value) element.setAttribute(name, "");
  return true;
}

/** @param {HTMLElement} element @param {string} name @param {string | number | boolean} value */
function applyAttribute(element, name, value) {
  if (name === "className") element.className = String(value);
  else element.setAttribute(name, String(value));
}

/** @param {string} tagName @param {Record<string, string | number>} attributes @param {Array<Node | HtmlText | string | number>} [children=[]] @returns {SVGElement} */
export function svgEl(tagName, attributes, children = []) {
  const element = document.createElementNS(
    "http://www.w3.org/2000/svg",
    tagName,
  );
  for (const [name, value] of Object.entries(attributes)) {
    if (
      !/^on/i.test(name) &&
      (!URL_ATTRIBUTES.has(name.toLowerCase()) || isSafeUrl(String(value)))
    ) {
      element.setAttribute(name, String(value));
    }
  }
  appendChildren(element, children);
  return element;
}

/** @param {number} value @param {number} [digits=2] @returns {string} */
export function formatNumber(value, digits = 2) {
  if (!Number.isFinite(value) || Math.abs(value) < 10 ** -digits / 2)
    return "0";
  return Number(value.toFixed(digits)).toString();
}
