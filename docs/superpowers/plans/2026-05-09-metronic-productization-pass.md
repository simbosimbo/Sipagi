# Metronic Productization Pass Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn SIPAGI from a vanilla app with Metronic styling into a Metronic-grade operational SaaS UI with clearer navigation, stronger dashboard hierarchy, reusable UI primitives, and polished ERP module screens.

**Architecture:** Keep the existing static ES module app and hash routing. Add small shared UI/data modules for navigation groups, shell utilities, dashboard sections, and table toolbar primitives, then update existing pages to consume those primitives. Do not edit `gas/Code.gs` or any Apps Script behavior.

**Tech Stack:** Vanilla ES modules, Tailwind CSS 4 CLI, local Metronic 9.4.11 assets, existing SIPAGI module pages/services, static local server.

---

## File Structure

- Create `app/shared/data/navigationGroups.js`: grouped sidebar IA with icons, status, and section labels.
- Create `app/shared/components/UiPrimitives.js`: shared card, badge, toolbar, empty state, loading state, table shell, and action menu helpers.
- Modify `app/shared/components/AppShell.js`: Metronic menu-like sidebar, topbar command center, mobile drawer hooks, page header layout.
- Modify `app/modules/dashboard/pages/ProductDashboardPage.js`: new command-center first viewport and module health sections.
- Modify `app/modules/inventory/pages/InventoryPage.js`: wrap content with shared toolbar/table/loading/empty states.
- Modify `app/modules/purchasing/pages/PurchasingPage.js`: wrap content with shared toolbar/table/loading/empty states.
- Modify `resources/css/app.css`: Tailwind component layer for productized shell, grouped sidebar, dashboard command center, table toolbars, responsive drawer.
- Modify `style.css` and `app/styles.css`: compatibility polish after component changes.
- Generate `app/assets/css/sipagi-tailwind.css`: rebuilt Tailwind output.
- Do not modify `gas/Code.gs`.

## Metronic References To Use

- Sidebar/menu direction: `https://keenthemes.com/metronic/tailwind/docs/components/menu`
- Cards and dashboard surfaces: `https://keenthemes.com/metronic/tailwind/docs/components/card`
- Buttons and action controls: `https://keenthemes.com/metronic/tailwind/docs/components/button`
- Badges/status: `https://keenthemes.com/metronic/tailwind/docs/components/badge`
- Tables/data density: `https://keenthemes.com/metronic/tailwind/docs/components/datatable`
- Local layout reference: `/Users/yohanessantoso/Downloads/metronic-v9.4.11 2/Archive/metronic-tailwind-html-starter-kit/dist/html/layout-1/index.html`

## Task 1: Navigation Information Architecture

**Files:**
- Create: `app/shared/data/navigationGroups.js`
- Modify: `app/shared/components/AppShell.js`
- Modify: `resources/css/app.css`

- [ ] **Step 1: Create grouped navigation data**

Create `app/shared/data/navigationGroups.js` with these groups:

```js
export const navigationGroups = [
  {
    id: 'command',
    label: 'Command',
    modules: ['dashboard', 'reports', 'ai']
  },
  {
    id: 'erp-core',
    label: 'ERP Core',
    modules: ['inventory', 'purchasing', 'finance', 'hr']
  },
  {
    id: 'kitchen-flow',
    label: 'Kitchen Flow',
    modules: ['operational', 'nutritionist']
  },
  {
    id: 'stakeholder',
    label: 'Stakeholder',
    modules: ['school', 'bgn', 'supplier']
  }
];

export const moduleIcons = {
  dashboard: 'grid',
  reports: 'chart',
  ai: 'spark',
  inventory: 'box',
  purchasing: 'cart',
  finance: 'wallet',
  hr: 'users',
  operational: 'kitchen',
  nutritionist: 'shield',
  school: 'school',
  bgn: 'building',
  supplier: 'truck'
};
```

- [ ] **Step 2: Refactor sidebar rendering**

In `AppShell.js`, import `navigationGroups` and render sidebar sections in group order. Keep each link as an `<a href="#moduleId" class="nav-item ... " data-module="moduleId">` so routing still works.

- [ ] **Step 3: Replace generic status area**

Replace the old sidebar status text with a compact workspace card showing:

```text
GAS Connected
12 modules active
51 database sheets
```

- [ ] **Step 4: Add navigation CSS**

In `resources/css/app.css`, add component classes for grouped sidebar sections, nav icons, active states, compact badges, and mobile drawer-ready layout.

- [ ] **Step 5: Verify navigation behavior**

Run:

```bash
npm run build:css
```

Open:

```text
http://127.0.0.1:3000/app/index.html#dashboard
http://127.0.0.1:3000/app/index.html#inventory
http://127.0.0.1:3000/app/index.html#purchasing
```

Expected: active nav moves correctly, grouped sections render, no GAS files change.

## Task 2: Topbar Command Center

**Files:**
- Modify: `app/shared/components/AppShell.js`
- Modify: `resources/css/app.css`
- Modify: `app/styles.css`

- [ ] **Step 1: Upgrade topbar layout**

Replace the placeholder `!` button with a Metronic-style action cluster:

```html
<button class="sipagi-icon-action" type="button" title="Sync status" aria-label="Sync status">↻</button>
<button class="sipagi-icon-action" type="button" title="Notifications" aria-label="Notifications">!</button>
<button class="sipagi-user-menu" type="button" aria-label="User menu">
  <span class="user-avatar">KS</span>
</button>
```

- [ ] **Step 2: Add global search framing**

Keep `#global-search`, but make the visual label a command search:

```text
Search modules, sheets, roles...
```

- [ ] **Step 3: Add page context strip**

Add a compact strip below breadcrumbs:

```text
Live workspace · GAS-backed · Last sync by module
```

- [ ] **Step 4: Add CSS for topbar actions**

Define `sipagi-icon-action`, `sipagi-user-menu`, and responsive search sizing in `resources/css/app.css`.

- [ ] **Step 5: Verify no behavior regression**

Use browser check to confirm `#page-title` still updates on hash route changes.

## Task 3: Dashboard First Viewport Rebuild

**Files:**
- Modify: `app/modules/dashboard/pages/ProductDashboardPage.js`
- Modify: `resources/css/app.css`
- Modify: `app/styles.css`

- [ ] **Step 1: Create command-center hero section**

At the top of `ProductDashboardPage()`, render a first viewport with:

```text
Today’s SPPG Command Center
Operational readiness, supply, production, delivery, and compliance in one view.
```

Include four priority tiles:

```text
Portions Today
Inventory Risk
Delivery Readiness
Compliance Score
```

- [ ] **Step 2: Add operational alert strip**

Add a horizontal alert strip directly under KPI tiles:

```text
3 ingredients near minimum stock
2 delivery confirmations pending
1 QC nutrition review queued
```

- [ ] **Step 3: Add quick action rail**

Add quick action buttons:

```text
Open Inventory
Review Purchasing
Check Production
Export Report
```

- [ ] **Step 4: Reorganize module cards**

Move module list below the first viewport and group cards by the same groups from `navigationGroups.js`.

- [ ] **Step 5: Verify first viewport**

Open dashboard at desktop width and confirm the first visible screen contains hero, KPI tiles, alert strip, and quick actions without requiring scroll.

## Task 4: Shared UI Primitives

**Files:**
- Create: `app/shared/components/UiPrimitives.js`
- Modify: `resources/css/app.css`
- Modify: `app/styles.css`

- [ ] **Step 1: Create primitive helpers**

Create exports:

```js
export function StatusBadge({ tone = 'neutral', label }) { ... }
export function MetricCard({ label, value, note, tone = 'neutral' }) { ... }
export function TableToolbar({ title, subtitle, actions = '', filters = '' }) { ... }
export function LoadingState({ title, message }) { ... }
export function EmptyState({ title, message, action = '' }) { ... }
export function ErrorState({ title, message, action = '' }) { ... }
```

- [ ] **Step 2: Preserve string-template style**

Each helper returns an HTML string, matching the existing app pattern.

- [ ] **Step 3: Add primitive styles**

Add styles for `sipagi-status`, `sipagi-metric`, `sipagi-table-toolbar`, `sipagi-state`, and `sipagi-action-menu`.

- [ ] **Step 4: Verify import compatibility**

Import one primitive in a page and run the app. Expected: browser has no module import error.

## Task 5: Inventory ERP Screen Upgrade

**Files:**
- Modify: `app/modules/inventory/pages/InventoryPage.js`
- Modify: inventory component files under `app/modules/inventory/components/` only if needed.
- Modify: `resources/css/app.css`

- [ ] **Step 1: Replace loading card**

Use `LoadingState({ title: 'Memuat Inventori dari GAS', message: 'Mengambil item, batch, movement, opname, dan waste records.' })`.

- [ ] **Step 2: Add table toolbar**

Add toolbar with search, category filter, stock risk filter, and action buttons:

```text
Search bahan
Kategori
Stock risk
Export
Tambah Item Bahan
```

- [ ] **Step 3: Improve inventory view cards**

Make view cards behave like segmented controls with fixed height and clear active state.

- [ ] **Step 4: Polish table density**

Apply shared table shell styles: sticky header, denser rows, clearer status badges, row action menu.

- [ ] **Step 5: Verify inventory route**

Open `#inventory`. Expected: loading state, toolbar, view selector, and table/card areas render cleanly with no text overlap.

## Task 6: Purchasing ERP Screen Upgrade

**Files:**
- Modify: `app/modules/purchasing/pages/PurchasingPage.js`
- Modify: `resources/css/app.css`

- [ ] **Step 1: Replace loading card**

Use `LoadingState({ title: 'Memuat Pengadaan dari GAS', message: 'Mengambil vendor, PO, penerimaan, faktur, dan harga pembanding.' })`.

- [ ] **Step 2: Add purchasing toolbar**

Add toolbar controls:

```text
Search vendor/PO
Status PO
Receiving status
Invoice status
Export
New purchase request
```

- [ ] **Step 3: Add purchasing summary row**

Add three summary cards:

```text
Open PO
Pending receiving
Unpaid invoices
```

- [ ] **Step 4: Polish table/card state**

Use shared table shell and status badges for PO, receiving, and invoice states.

- [ ] **Step 5: Verify purchasing route**

Open `#purchasing`. Expected: toolbar and summary cards render before detail content, loading state remains readable.

## Task 7: Responsive Drawer And Mobile Polish

**Files:**
- Modify: `app/shared/components/AppShell.js`
- Modify: `app/main.js`
- Modify: `resources/css/app.css`
- Modify: `app/styles.css`

- [ ] **Step 1: Add sidebar toggle button**

Add a mobile-only sidebar toggle button in topbar with `data-action="toggle-sidebar"`.

- [ ] **Step 2: Add shell event listener**

In `app/main.js`, after render, bind clicks on `[data-action="toggle-sidebar"]` to toggle `document.body.classList.toggle('sidebar-open')`.

- [ ] **Step 3: Add drawer styles**

At widths below `768px`, make sidebar a drawer with backdrop behavior using body class `sidebar-open`.

- [ ] **Step 4: Verify mobile viewport**

Use browser viewport around `390x844`. Expected: sidebar hidden by default, opens with toggle, route links still work.

## Task 8: Final Verification

**Files:**
- Read-only check: `gas/Code.gs`

- [ ] **Step 1: Build CSS**

Run:

```bash
npm run build:css
```

Expected: exit 0.

- [ ] **Step 2: Verify app entry and assets**

Run:

```bash
curl -i http://127.0.0.1:3000/app/index.html
curl -i http://127.0.0.1:3000/app/assets/css/sipagi-tailwind.css
curl -i http://127.0.0.1:3000/app/assets/vendor/metronic/js/core.bundle.js
```

Expected: all return HTTP 200.

- [ ] **Step 3: Verify primary routes**

Browser-check:

```text
#dashboard
#inventory
#purchasing
```

Expected: page title, active nav, topbar, sidebar, cards, toolbars, and loading/empty states render without overlap.

- [ ] **Step 4: Verify GAS untouched**

Run:

```bash
find gas -maxdepth 2 -type f | sort
```

Expected: only `gas/Code.gs` appears and no implementation edits were made inside `gas/`.

## Self-Review Notes

- Scope is focused on UI productization, not backend or GAS behavior.
- Navigation, dashboard, shared primitives, Inventory, Purchasing, responsive behavior, and verification are each covered by a task.
- The plan keeps the existing vanilla ES module architecture and uses Metronic as a UI system rather than forcing a framework migration.
