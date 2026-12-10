import js from "@eslint/js";
import noUnsanitized from "eslint-plugin-no-unsanitized";

const browserGlobals = [
  "document",
  "window",
  "location",
  "navigator",
  "HTMLElement",
  "Element",
  "Node",
  "Event",
  "HTMLInputElement",
  "HTMLFormElement",
  "HTMLSelectElement",
  "HTMLButtonElement",
  "DOMParser",
  "confirm",
  "localStorage",
  "requestAnimationFrame",
  "TextEncoder",
  "Blob",
  "getComputedStyle",
];
const nodeGlobals = [
  "process",
  "Buffer",
  "console",
  "fetch",
  "URL",
  "URLSearchParams",
  "setTimeout",
  "clearTimeout",
];
const readonlyGlobals = Object.fromEntries(
  [...browserGlobals, ...nodeGlobals].map((name) => [name, "readonly"]),
);

export default [
  {
    ignores: [
      "node_modules/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
    ],
  },
  js.configs.recommended,
  {
    files: ["**/*.js", "**/*.mjs"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: readonlyGlobals,
    },
    plugins: {
      "no-unsanitized": noUnsanitized,
    },
    rules: {
      complexity: ["error", 8],
      "max-lines-per-function": [
        "error",
        { max: 40, skipBlankLines: true, skipComments: true },
      ],
      "max-lines": [
        "error",
        { max: 250, skipBlankLines: true, skipComments: true },
      ],
      "max-params": ["error", 4],
      "max-depth": ["error", 3],
      "no-var": "error",
      "prefer-const": "error",
      eqeqeq: ["error", "always"],
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-unsanitized/method": "error",
      "no-unsanitized/property": "error",
    },
  },
];
