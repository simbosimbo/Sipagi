# Metronic Tailwind Install Design

## Goal

Install Metronic Tailwind HTML into SIPAGI as a modern frontend styling foundation while keeping the existing vanilla JavaScript module architecture intact. The app should look and behave closer to Metronic 9, but the current GAS integration must remain untouched.

## Scope

- Add a local Tailwind build pipeline to the SIPAGI repo.
- Bring in the needed Metronic built assets from the local Metronic starter kit.
- Refresh the SIPAGI shell and shared UI primitives with Metronic-inspired layout, spacing, colors, controls, cards, badges, forms, and tables.
- Keep existing route/hash navigation, page modules, and service modules working.
- Do not edit Google Apps Script files, especially `gas/Code.gs`.

## Architecture

SIPAGI remains a static ES module app:

- `app/index.html` stays the main runtime entry.
- `app/main.js` stays responsible for route selection and page initialization.
- `app/shared/components/AppShell.js` remains the main shell boundary.
- Tailwind compiles from a local source stylesheet into a generated CSS file loaded by `app/index.html`.
- Metronic assets are copied into a local vendor folder so the app does not depend on the Downloads path at runtime.

## UI Direction

The first implementation pass will focus on visible system-wide surfaces:

- Sidebar with denser Metronic-style navigation, active states, module badges, and account block.
- Topbar with search, compact page context, and toolbar actions.
- Shared buttons, inputs, selects, cards, stats, tables, modals, chips, badges, and status pills.
- Responsive behavior for tablet/mobile so the app remains usable without text overflow.

## Data And Behavior

No backend or GAS behavior changes are planned. Existing service calls and page initialization functions continue to run from their current modules. CSS and shell markup changes must preserve existing selectors used by page scripts where those selectors affect behavior.

## Verification

- Build Tailwind output successfully.
- Serve/open the app locally from `app/index.html` or a simple local web server.
- Verify dashboard and key hash routes render.
- Confirm no changes are made under `gas/`.
