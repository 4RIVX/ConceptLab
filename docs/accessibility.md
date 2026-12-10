# Accessibility

## Implemented

- Semantic headings and landmarks, a skip link, visible keyboard focus, focus movement to route headings, labeled controls with units, and a non-modal, skippable first-visit tour.
- Each chart has an SVG accessible name/description, a visible result summary, and an expandable data table.
- Correct/incorrect quiz feedback includes an icon and explanatory text; status announcements are reserved for completed experiment runs.
- Styles include light/dark themes, reduced-motion handling, forced-colors support, and 44px minimum interactive targets for controls and key actions.

## Evidence

- `test-e2e/accessibility.spec.js` scans the library, three labs, progress, and about routes at 320/640/1280px under light and dark schemes; it checks horizontal reflow and a keyboard journey.
- `test/contrast.test.js` computes contrast for text and UI color-token pairs in both themes.

## Remaining gap

- CSS viewport widths model the effective reflow width at 200%/400% zoom; native browser zoom and manual screen-reader behavior have not been independently measured.
