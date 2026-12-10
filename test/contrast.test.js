import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const stylesheet = readFileSync(
  new URL("../styles.css", import.meta.url),
  "utf8",
);

/** @param {string} block @returns {Record<string, string>} */
function parseColorTokens(block) {
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*(#[\da-f]{3,8})/gi)].map((match) => [
      match[1],
      match[2],
    ]),
  );
}

/** @param {string} hex @returns {[number, number, number]} */
function rgb(hex) {
  const value = hex.slice(1);
  const expanded =
    value.length === 3
      ? [...value].map((digit) => `${digit}${digit}`).join("")
      : value;
  return [0, 2, 4].map((offset) =>
    Number.parseInt(expanded.slice(offset, offset + 2), 16),
  );
}

/** @param {number} channel @returns {number} */
function linearChannel(channel) {
  const normalized = channel / 255;
  return normalized <= 0.04045
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
}

/** @param {string} first @param {string} second @returns {number} */
function contrastRatio(first, second) {
  const luminance = (hex) => {
    const [red, green, blue] = rgb(hex).map(linearChannel);
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const values = [luminance(first), luminance(second)].sort(
    (left, right) => right - left,
  );
  return (values[0] + 0.05) / (values[1] + 0.05);
}

function lightThemeTokens() {
  const block = stylesheet.match(/:root\s*\{([\s\S]*?)\n\}/)?.[1];
  assert.ok(block, "light theme tokens should exist");
  return parseColorTokens(block);
}

function darkThemeTokens() {
  const block = stylesheet.match(
    /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*:root\s*\{([\s\S]*?)\n\s*\}\s*\}/,
  )?.[1];
  assert.ok(block, "dark theme tokens should exist");
  return parseColorTokens(block);
}

test("light and dark color tokens meet text and UI contrast thresholds", () => {
  const textPairs = [
    ["ink", "paper"],
    ["muted", "paper"],
    ["subtle", "paper"],
    ["green", "surface"],
    ["green-dark", "green-soft"],
    ["amber", "amber-soft"],
    ["blue", "blue-soft"],
    ["danger", "surface"],
    ["on-green", "green"],
    ["on-ink", "ink"],
  ];
  const interfacePairs = [
    ["line", "surface"],
    ["focus", "paper"],
  ];
  for (const [theme, tokens] of [
    ["light", lightThemeTokens()],
    ["dark", darkThemeTokens()],
  ]) {
    assertTokenPairs(theme, tokens, textPairs, 4.5);
    assertTokenPairs(theme, tokens, interfacePairs, 3);
  }
});

/** @param {string} theme @param {Record<string, string>} tokens @param {string[][]} pairs @param {number} minimum */
function assertTokenPairs(theme, tokens, pairs, minimum) {
  for (const [foreground, background] of pairs) {
    assert.ok(
      tokens[foreground],
      `missing ${theme} color token: ${foreground}`,
    );
    assert.ok(
      tokens[background],
      `missing ${theme} color token: ${background}`,
    );
    const ratio = contrastRatio(tokens[foreground], tokens[background]);
    assert.ok(
      ratio >= minimum,
      `${theme} ${foreground}/${background} contrast ${ratio.toFixed(2)} is below ${minimum}:1`,
    );
  }
}
