# Metronic Tailwind Install Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Install a Tailwind-based Metronic styling foundation into SIPAGI while preserving the current vanilla JavaScript app and GAS integration.

**Architecture:** Keep `app/index.html` and `app/main.js` as the runtime entry and router. Add a local Node/Tailwind build pipeline that compiles `resources/css/app.css` into `app/assets/css/sipagi-tailwind.css`, copy Metronic built assets into `app/assets/vendor/metronic`, and refresh shared shell/UI styles without touching `gas/`.

**Tech Stack:** Vanilla ES modules, Tailwind CSS 4 CLI, Metronic 9.4.11 built assets, static local web serving.

---

## File Structure

- Create `package.json`: local scripts for Tailwind build and static app serving.
- Create `resources/css/app.css`: Tailwind source stylesheet plus SIPAGI theme layer.
- Create `app/assets/css/sipagi-tailwind.css`: generated CSS build output.
- Create `app/assets/vendor/metronic/css/styles.css`: copied Metronic built stylesheet.
- Create `app/assets/vendor/metronic/css/core.bundle.css`: copied Metronic core stylesheet.
- Create `app/assets/vendor/metronic/js/core.bundle.js`: copied Metronic core script.
- Modify `app/index.html`: load generated Tailwind CSS, Metronic CSS, and Metronic JS.
- Modify `app/shared/components/AppShell.js`: update shell markup with Metronic-friendly classes while preserving route/action behavior.
- Modify `style.css` and `app/styles.css`: reduce old visual language conflicts and add compatibility classes for existing pages.
- Do not modify `gas/Code.gs`.

## Task 1: Install Build Pipeline And Vendor Assets

**Files:**
- Create: `package.json`
- Create: `resources/css/app.css`
- Create: `app/assets/vendor/metronic/css/styles.css`
- Create: `app/assets/vendor/metronic/css/core.bundle.css`
- Create: `app/assets/vendor/metronic/js/core.bundle.js`
- Generate: `app/assets/css/sipagi-tailwind.css`

- [ ] **Step 1: Create package scripts**

Create `package.json` with scripts:

```json
{
  "name": "sipagi-saas-main",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "build:css": "tailwindcss -i ./resources/css/app.css -o ./app/assets/css/sipagi-tailwind.css",
    "watch:css": "tailwindcss -i ./resources/css/app.css -o ./app/assets/css/sipagi-tailwind.css --watch",
    "dev": "python3 -m http.server 3000"
  },
  "devDependencies": {
    "@tailwindcss/cli": "^4.1.10",
    "tailwindcss": "^4.1.10"
  }
}
```

- [ ] **Step 2: Create Tailwind source stylesheet**

Create `resources/css/app.css` with Tailwind import, theme tokens, base styles, and utility aliases for SIPAGI UI.

- [ ] **Step 3: Copy Metronic built assets locally**

Copy these source files into the matching app vendor paths:

```text
/Users/yohanessantoso/Downloads/metronic-v9.4.11 2/Archive/metronic-tailwind-html-starter-kit/dist/assets/css/styles.css
/Users/yohanessantoso/Downloads/metronic-v9.4.11 2/Archive/metronic-tailwind-html-starter-kit/dist/assets/css/core.bundle.css
/Users/yohanessantoso/Downloads/metronic-v9.4.11 2/Archive/metronic-tailwind-html-starter-kit/dist/assets/js/core.bundle.js
```

- [ ] **Step 4: Install dependencies and build CSS**

Run:

```bash
npm install
npm run build:css
```

Expected: `app/assets/css/sipagi-tailwind.css` exists and npm reports a successful build.

## Task 2: Wire Assets Into Runtime Entry

**Files:**
- Modify: `app/index.html`

- [ ] **Step 1: Update stylesheet order**

Load Metronic core CSS, generated Tailwind CSS, and compatibility CSS before the existing app CSS files:

```html
<link rel="stylesheet" href="./assets/vendor/metronic/css/core.bundle.css">
<link rel="stylesheet" href="./assets/vendor/metronic/css/styles.css">
<link rel="stylesheet" href="./assets/css/sipagi-tailwind.css">
<link rel="stylesheet" href="../style.css">
<link rel="stylesheet" href="./styles.css">
```

- [ ] **Step 2: Load Metronic JavaScript**

Load Metronic core before the current ES module:

```html
<script src="./assets/vendor/metronic/js/core.bundle.js"></script>
<script type="module" src="./main.js"></script>
```

- [ ] **Step 3: Verify browser can resolve assets**

Run a local server and request:

```bash
curl -i http://127.0.0.1:3000/app/index.html
curl -i http://127.0.0.1:3000/app/assets/css/sipagi-tailwind.css
```

Expected: both return HTTP 200.

## Task 3: Refresh Shell Markup

**Files:**
- Modify: `app/shared/components/AppShell.js`

- [ ] **Step 1: Preserve behavioral contract**

Keep `activeModule`, `title`, `subtitle`, `content`, `actions`, hash links, and `data-module` attributes intact so existing routing keeps working.

- [ ] **Step 2: Add Metronic-style structure**

Update shell classes to include app frame, brand block, module navigation, search region, action slot, and compact page header. Keep existing classes like `sidebar`, `nav-item`, `main-content`, `topbar`, `erp-page`, `erp-header`, and `erp-actions` so current CSS and page scripts remain compatible.

- [ ] **Step 3: Verify route render**

Open or request `app/index.html#dashboard`, `#inventory`, and `#purchasing`.

Expected: route content renders and module-specific initialization still runs.

## Task 4: Apply Metronic-Inspired Theme Compatibility

**Files:**
- Modify: `resources/css/app.css`
- Modify: `style.css`
- Modify: `app/styles.css`
- Generate: `app/assets/css/sipagi-tailwind.css`

- [ ] **Step 1: Add Tailwind component layer**

Define reusable component classes for app shell, cards, buttons, tables, forms, badges, modals, toolbar, and responsive layout in `resources/css/app.css`.

- [ ] **Step 2: Reduce old theme conflicts**

Update CSS variables in `style.css` to Metronic-compatible neutrals and primary colors. Preserve existing class names used throughout pages.

- [ ] **Step 3: Keep page-specific compatibility**

Update `app/styles.css` only where shared components need denser layout, better responsive behavior, or alignment with the new shell.

- [ ] **Step 4: Rebuild CSS**

Run:

```bash
npm run build:css
```

Expected: generated CSS updates without build errors.

## Task 5: Verify And Guard GAS

**Files:**
- Read-only check: `gas/Code.gs`

- [ ] **Step 1: Verify GAS untouched**

Run:

```bash
find gas -type f -maxdepth 2
```

Expected: no modified GAS files from this implementation.

- [ ] **Step 2: Run static smoke checks**

Run:

```bash
npm run build:css
python3 -m http.server 3000
curl -i http://127.0.0.1:3000/app/index.html
```

Expected: build succeeds and app entry returns HTTP 200.

- [ ] **Step 3: Browser visual check**

Open `http://127.0.0.1:3000/app/index.html` and inspect dashboard, inventory, and purchasing routes.

Expected: shell, sidebar, topbar, cards, tables, forms, and buttons display with the refreshed Metronic/Tailwind styling and no obvious text overlap.
