# Implementation Plan: Spendly — Expense & Budget Visualizer

## Overview

Spendly is a fully client-side, single-page expense tracker built with plain HTML, CSS, and vanilla JavaScript. This task list documents the complete implementation as an audit trail — all tasks reflect code that has already been written and integrated. The implementation spans `index.html`, `css/style.css`, and `js/script.js`, with Chart.js loaded from CDN as the sole third-party dependency.

## Tasks

- [x] 1. Project scaffold — HTML shell, CSS tokens, and JS bootstrap
  - [x] 1.1 Create `index.html` with semantic structure and CDN links
    - Write the single HTML document with `<header>`, `<main>`, `<section>`, `<article>`, `<footer>` landmarks
    - Include `<link>` for Inter (Google Fonts) and Chart.js 4.4.7 CDN `<script defer>`
    - Add `data-theme` attribute on `<html>` for CSS-driven theming
    - Wire `<link rel="stylesheet" href="css/style.css">` and `<script defer src="js/script.js">`
    - _Requirements: 13.1, 13.2, 13.3, 14.6_

  - [x] 1.2 Define CSS custom properties and base reset in `css/style.css`
    - Declare `:root` and `[data-theme="dark"]` token sets (colours, spacing, radius, shadow)
    - Add mobile-first base reset (`box-sizing`, `min-width: 320px`, font stack)
    - Add `@media (prefers-reduced-motion: reduce)` rule that zeroes transitions and animations
    - _Requirements: 10.2, 14.1, 14.2, 14.3_

  - [x] 1.3 Bootstrap JS module in `js/script.js`
    - Declare all module-level state variables (`transactions`, `spendingLimit`, `customCategories`, `expenseChart`, `viewYear`, `viewMonth`, `toastTimer`)
    - Define `STORAGE_KEYS`, `BUILTIN_CATEGORY_META`, `CUSTOM_COLORS` constants
    - Implement `initialize()`: call `applySavedTheme()` first, restore sort preference, call `populateCategorySelect()`, `renderCustomCategoryList()`, `renderApp()`, then `registerEventListeners()`
    - _Requirements: 11.6, 10.4, 13.1_

- [x] 2. Transaction input form with validation
  - [x] 2.1 Build the Add Transaction form in `index.html`
    - Add `<form id="transaction-form" novalidate>` with `#item-name` (text, maxlength 50), `#amount` (number, min 1, step 1000), `#category` (select), and `#custom-category-field` hidden wrapper with `#custom-category-input`
    - Add inline `<small class="error-message">` anchors for `#item-name-error`, `#amount-error`, `#category-error`, `#custom-category-error`
    - _Requirements: 1.1, 9.8_

  - [x] 2.2 Implement `validateTransaction()` in `js/script.js`
    - Validate non-empty trimmed name, positive finite amount, and non-placeholder category selection
    - Set `is-invalid` class and populate error anchor text on failure; return `false`
    - Return `true` only when all fields pass
    - _Requirements: 1.4, 1.5, 1.6_

  - [x]* 2.3 Write property test for invalid-input rejection (Property 3)
    - **Property 3: Invalid transaction inputs are rejected without mutating state**
    - **Validates: Requirements 1.4, 1.5, 1.6**

  - [x] 2.4 Implement `handleTransactionSubmit()` — create and prepend transaction
    - Call `validateTransaction()`; abort on failure
    - Build a `Transaction` object via `createId()` + `new Date().toISOString()`
    - Unshift into `transactions`, call `saveTransactions()`, call `renderApp()`, reset form, focus `#item-name`, call `showToast()`
    - _Requirements: 1.2, 1.3, 12.1_

  - [x]* 2.5 Write property test for list growth (Property 2)
    - **Property 2: Adding a transaction increases the list length by exactly one**
    - **Validates: Requirements 1.2, 4.1, 4.2**

  - [x] 2.6 Implement `clearFieldError()` and `clearAllFormErrors()` for live error clearing
    - Bind `input` / `change` listeners that call `clearFieldError()` per field
    - _Requirements: 1.7_

- [x] 3. Transaction list rendering with sorting and delete
  - [x] 3.1 Build transaction list markup in `index.html`
    - Add `<section class="panel transactions-panel">` containing sort `<select id="sort-transactions">`, `<button id="clear-all-button">`, `<div id="transaction-list" aria-live="polite">`, and `#empty-state`
    - _Requirements: 2.1, 2.2, 2.4, 8.1_

  - [x] 3.2 Implement `getSortedTransactions()` and `renderTransactions()`
    - Support `"newest"`, `"highest"`, `"lowest"`, `"category"` sort keys using locale-aware comparison for category sort
    - Render via `DocumentFragment`; each entry is `<article class="transaction-item">` with icon, name/meta, amount, delete button (`data-delete-id`)
    - Apply `escapeHtml()` to all user-supplied strings before injection
    - Toggle `#empty-state` visibility; disable `#clear-all-button` when list is empty
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 8.2, 8.3_

  - [x]* 3.3 Write property test for sort permutation completeness (Property 11)
    - **Property 11: Sort order produces a stable, complete permutation**
    - **Validates: Requirements 8.2, 8.3**

  - [x] 3.4 Implement `handleDeleteTransaction()` and `handleClearAll()`
    - Delete by id: filter `transactions`, `saveTransactions()`, `renderApp()`, `showToast()`
    - Clear all: check empty list → toast and return; else `window.confirm()` → splice all, save, render, toast
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 12.2, 12.3_

  - [x]* 3.5 Write property test for single-entry deletion (Property 4)
    - **Property 4: Deleting a transaction removes exactly one entry**
    - **Validates: Requirements 3.1, 4.2**

  - [x] 3.6 Persist and restore sort preference
    - Save `spendly_sort` on sort-select `change`; restore in `initialize()`
    - _Requirements: 2.6, 8.4, 11.4_

- [x] 4. Balance display and summary cards
  - [x] 4.1 Build summary cards markup in `index.html`
    - Add `<section class="summary-grid">` with two cards: `#total-spending` / `#transaction-count` and `#limit-display` / `#limit-status`
    - _Requirements: 4.1, 4.4, 6.1_

  - [x] 4.2 Implement `getTotalSpending()`, `formatCurrency()`, and `renderSummary()`
    - `getTotalSpending()` reduces `transactions` to sum of amounts
    - `formatCurrency()` uses `Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR" })` (or equivalent IDR prefix pattern)
    - `renderSummary()` writes formatted total and count to DOM; writes limit value or "Not set" to card
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 6.1_

  - [x]* 4.3 Write property test for total balance correctness (Property 5)
    - **Property 5: Total balance equals the sum of all transaction amounts**
    - **Validates: Requirements 4.1, 4.2, 4.3**

- [x] 5. Category distribution doughnut chart (Chart.js)
  - [x] 5.1 Add chart canvas to `index.html`
    - Place `<canvas id="expense-chart" aria-label="Expense distribution chart">` inside `<section class="panel chart-panel">`
    - Add `<div id="chart-empty-state">` sibling for the no-data message
    - _Requirements: 5.1, 14.5_

  - [x] 5.2 Implement `getCategoryTotals()` and `getCategoryMeta()`
    - `getCategoryTotals()` reduces transactions to a `Record<string, number>` keyed by category name
    - `getCategoryMeta()` merges `BUILTIN_CATEGORY_META` with `customCategories` into a unified lookup
    - _Requirements: 5.1, 5.4_

  - [x]* 5.3 Write property test for category totals partition (Property 6)
    - **Property 6: Category totals partition the total balance**
    - **Validates: Requirements 5.1, 5.4**

  - [x] 5.4 Implement `renderChart()` with lazy-init and theme-aware update
    - On first call with data: create `Chart` instance, store in `expenseChart`
    - On subsequent calls: call `expenseChart.update()` with new data
    - When data drops to zero or theme changes: `expenseChart.destroy(); expenseChart = null`
    - Toggle `#chart-empty-state` visibility; apply theme-aware legend text colour
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 10.7_

- [x] 6. Spending limit and budget progress bar
  - [x] 6.1 Build budget progress card markup in `index.html`
    - Add `<section class="budget-progress-card">` with `#limit-form` (hidden by default), progress track, `#progress-bar`, `#progress-label`, `#remaining-balance`
    - _Requirements: 6.1, 6.4, 6.7_

  - [x] 6.2 Implement limit form handlers and `renderBudgetProgress()`
    - `openLimitForm()` / `closeLimitForm()` toggle `hidden` on `#limit-form`
    - `handleSaveLimitForm()`: parse input, set `spendingLimit`, `saveLimit()` (`loadNumber()` / `localStorage.setItem`), call `renderApp()`; treat 0 as "remove limit"
    - `renderBudgetProgress()`: compute percentage = `Math.min((total / limit) × 100, 100)`; set `#progress-bar` width; apply `.is-warning` (≥80%) or `.is-over` (>100%); update labels
    - _Requirements: 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 11.2_

  - [x]* 6.3 Write property test for progress percentage bounds (Property 7)
    - **Property 7: Budget progress percentage is bounded and mathematically correct**
    - **Validates: Requirements 6.4, 6.5, 6.6**

- [x] 7. Monthly summary panel with navigation
  - [x] 7.1 Build monthly summary panel markup in `index.html`
    - Add `<section class="panel monthly-panel">` with `#prev-month` button, `#month-label`, `#next-month` button, stat tiles (`#monthly-total`, `#monthly-count`, `#monthly-top-cat`), `#monthly-breakdown`, and `#monthly-empty`
    - _Requirements: 7.1, 7.2, 7.3_

  - [x] 7.2 Implement `renderMonthlySummary()` and month navigation handlers
    - Filter transactions by `viewYear` / `viewMonth` from `createdAt` ISO string
    - Compute total, count, top category, and per-category breakdown rows (`.monthly-row`)
    - Disable `#next-month` when `viewYear/viewMonth` equals current calendar month or is in the future
    - Handlers for `#prev-month` and `#next-month` decrement/increment `viewMonth` (with year rollover) and call `renderMonthlySummary()`
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8_

  - [x]* 7.3 Write property test for monthly totals consistency (Property 8)
    - **Property 8: Monthly summary totals are consistent with filtered transactions**
    - **Validates: Requirements 7.2, 7.8**

- [x] 8. Custom categories management
  - [x] 8.1 Build manage-categories sub-section in `index.html`
    - Add toggle button `#toggle-manage-categories`, collapsible panel `#manage-categories-panel` (hidden by default), `#new-category-name` input, `#add-category-button`, and `<ul id="custom-category-list" aria-live="polite">`
    - _Requirements: 9.1, 9.8_

  - [x] 8.2 Implement `handleAddCustomCategory()` and `renderCustomCategoryList()`
    - Trim and validate name; reject empty → toast, duplicate (case-insensitive across built-in + custom) → toast
    - Assign colour via `CUSTOM_COLORS[customCategories.length % CUSTOM_COLORS.length]`; set icon to `name[0].toUpperCase()`
    - Push to `customCategories`, `saveCustomCategories()`, `populateCategorySelect()`, `renderCustomCategoryList()`, `renderChart()`, `showToast()`
    - _Requirements: 9.2, 9.3, 9.4, 9.7, 12.4_

  - [x]* 8.3 Write property test for category uniqueness enforcement (Property 9)
    - **Property 9: Custom category name uniqueness is enforced case-insensitively**
    - **Validates: Requirements 9.3**

  - [x]* 8.4 Write property test for palette assignment determinism (Property 10)
    - **Property 10: Custom category color palette assignment is deterministic**
    - **Validates: Requirements 9.2**

  - [x] 8.5 Implement `handleDeleteCustomCategory()`
    - Check if any transaction references the category → toast and abort if so
    - Filter from `customCategories`, `saveCustomCategories()`, `populateCategorySelect()`, `renderCustomCategoryList()`, `renderApp()`, `showToast()`
    - _Requirements: 9.5, 9.6, 12.5_

- [x] 9. Dark/light mode toggle
  - [x] 9.1 Add theme toggle button to header in `index.html`
    - Add `<button id="theme-toggle" aria-label="Switch to dark mode">` with ☾/☀ icon
    - _Requirements: 10.1, 14.5_

  - [x] 9.2 Implement `toggleTheme()` and `applySavedTheme()`
    - `applySavedTheme()`: read `spendly_theme` from localStorage; fall back to `prefers-color-scheme`; set `document.documentElement.dataset.theme`
    - `toggleTheme()`: flip theme, persist, update button icon and `aria-label`, call `renderChart()` to refresh legend colours
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 11.5_

- [x] 10. Local Storage persistence layer
  - [x] 10.1 Implement storage layer functions in `js/script.js`
    - `loadTransactions()` / `saveTransactions()`: JSON parse/stringify under `STORAGE_KEYS.transactions`; wrap parse in try/catch and filter through `isValidStoredTransaction()`
    - `loadCustomCategories()` / `saveCustomCategories()`: JSON parse/stringify under `STORAGE_KEYS.customCategories`; same error guard
    - `loadNumber(key)`: `parseFloat(localStorage.getItem(key))`; return `0` for non-finite results
    - Define `isValidStoredTransaction()`: assert id/name/category/createdAt are strings and amount passes `Number.isFinite`
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7_

  - [x]* 10.2 Write property test for transaction serialization round-trip (Property 1)
    - **Property 1: Transaction serialization round-trip**
    - **Validates: Requirements 11.1, 11.6**

  - [x]* 10.3 Write property test for corrupt data silent discard (Property 12)
    - **Property 12: Corrupt localStorage data is silently discarded**
    - **Validates: Requirements 11.7**

- [x] 11. Toast notifications
  - [x] 11.1 Add toast element to `index.html`
    - Add `<div id="toast" role="status" aria-live="polite">` at end of `<body>`; position fixed lower-right via CSS
    - _Requirements: 12.7_

  - [x] 11.2 Implement `showToast(message)` in `js/script.js`
    - Set `#toast` text content and make visible; clear any running `toastTimer`; set new `setTimeout` for 2400 ms to hide
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 12.8_

- [x] 12. Responsive layout and accessibility
  - [x] 12.1 Implement mobile-first responsive grid in `css/style.css`
    - Single-column layout as default; switch summary grid and main content to multi-column at ≥ 640 px and ≥ 900 px breakpoints
    - Scrollable `#transaction-list` via `overflow-y: auto` without affecting page scroll
    - _Requirements: 14.1, 14.2, 2.3_

  - [x] 12.2 Add focus indicators and ARIA attributes across `index.html` and `css/style.css`
    - CSS `:focus-visible` outline on all interactive elements (buttons, inputs, selects)
    - `aria-label` on `#theme-toggle`, `#expense-chart`, `#prev-month`, `#next-month`, delete buttons, `#clear-all-button`
    - `aria-live="polite"` on `#transaction-list` and `#custom-category-list`
    - _Requirements: 14.4, 14.5_

- [x] 13. Property-based test setup (12 properties)
  - [x] 13.1 Set up Vitest + fast-check and extract pure functions for testing
    - Install Vitest and fast-check as dev dependencies; configure `vitest.config.js`
    - Extract or expose pure functions (`isValidStoredTransaction`, `getTotalSpending`, `getCategoryTotals`, `getSortedTransactions`, etc.) for isolated testing
    - _Requirements: 13.1_

  - [x]* 13.2 Write property test for transaction serialization round-trip (Property 1)
    - **Property 1: Transaction serialization round-trip**
    - Tag: `Feature: spendly-expense-visualizer, Property 1: Transaction serialization round-trip`
    - Generate random arrays of valid `Transaction` objects; serialize with `JSON.stringify`; parse back through `isValidStoredTransaction`; assert all fields preserved
    - **Validates: Requirements 11.1, 11.6**

  - [x]* 13.3 Write property test for list growth on add (Property 2)
    - **Property 2: Adding a transaction increases the list length by exactly one**
    - Tag: `Feature: spendly-expense-visualizer, Property 2: Adding a transaction increases the list length by exactly one`
    - Generate existing transaction arrays + valid new inputs; assert `newList.length === oldList.length + 1` and new transaction present
    - **Validates: Requirements 1.2, 4.1, 4.2**

  - [x]* 13.4 Write property test for invalid input rejection (Property 3)
    - **Property 3: Invalid transaction inputs are rejected without mutating state**
    - Tag: `Feature: spendly-expense-visualizer, Property 3: Invalid transaction inputs are rejected without mutating state`
    - Generate invalid input combinations; assert `validateTransaction` returns `false` and array unchanged
    - **Validates: Requirements 1.4, 1.5, 1.6**

  - [x]* 13.5 Write property test for single-entry deletion (Property 4)
    - **Property 4: Deleting a transaction removes exactly one entry**
    - Tag: `Feature: spendly-expense-visualizer, Property 4: Deleting a transaction removes exactly one entry`
    - Generate non-empty arrays; pick random id; assert length − 1 and id absent
    - **Validates: Requirements 3.1, 4.2**

  - [x]* 13.6 Write property test for total balance sum (Property 5)
    - **Property 5: Total balance equals the sum of all transaction amounts**
    - Tag: `Feature: spendly-expense-visualizer, Property 5: Total balance equals the sum of all transaction amounts`
    - Generate random transaction arrays; assert `getTotalSpending()` equals `reduce` sum
    - **Validates: Requirements 4.1, 4.2, 4.3**

  - [x]* 13.7 Write property test for category totals partition (Property 6)
    - **Property 6: Category totals partition the total balance**
    - Tag: `Feature: spendly-expense-visualizer, Property 6: Category totals partition the total balance`
    - Generate random arrays; assert sum of `getCategoryTotals()` values equals `getTotalSpending()`
    - **Validates: Requirements 5.1, 5.4**

  - [x]* 13.8 Write property test for progress percentage bounds (Property 7)
    - **Property 7: Budget progress percentage is bounded and mathematically correct**
    - Tag: `Feature: spendly-expense-visualizer, Property 7: Budget progress percentage is bounded and consistent`
    - Generate positive limit and non-negative total; assert `Math.min((total / limit) * 100, 100)` and result in [0, 100]
    - **Validates: Requirements 6.4, 6.5, 6.6**

  - [x]* 13.9 Write property test for monthly totals consistency (Property 8)
    - **Property 8: Monthly summary totals are consistent with filtered transactions**
    - Tag: `Feature: spendly-expense-visualizer, Property 8: Monthly summary totals are consistent with filtered transactions`
    - Generate random arrays with random `createdAt` dates and random year/month pairs; assert monthly total equals filtered sum
    - **Validates: Requirements 7.2, 7.8**

  - [x]* 13.10 Write property test for case-insensitive category uniqueness (Property 9)
    - **Property 9: Custom category name uniqueness is enforced case-insensitively**
    - Tag: `Feature: spendly-expense-visualizer, Property 9: Custom category name uniqueness is enforced case-insensitively`
    - Generate existing lists; attempt adds with case variants; assert rejection and list unchanged
    - **Validates: Requirements 9.3**

  - [x]* 13.11 Write property test for palette assignment determinism (Property 10)
    - **Property 10: Custom category color palette assignment is deterministic**
    - Tag: `Feature: spendly-expense-visualizer, Property 10: Custom category palette assignment is deterministic`
    - Generate random addition sequences; assert `CUSTOM_COLORS[index % CUSTOM_COLORS.length]` for each entry
    - **Validates: Requirements 9.2**

  - [x]* 13.12 Write property test for sort permutation completeness (Property 11)
    - **Property 11: Sort order produces a stable, complete permutation**
    - Tag: `Feature: spendly-expense-visualizer, Property 11: Sort order produces a stable, complete permutation`
    - Generate random arrays and random sort keys; assert same length and same set of ids as input
    - **Validates: Requirements 8.2, 8.3**

  - [x]* 13.13 Write property test for corrupt storage silent discard (Property 12)
    - **Property 12: Corrupt localStorage data is silently discarded**
    - Tag: `Feature: spendly-expense-visualizer, Property 12: Corrupt localStorage data is silently discarded`
    - Generate malformed JSON strings and invalid objects; assert `loadTransactions()` and `loadCustomCategories()` each return `[]` without throwing
    - **Validates: Requirements 11.7**

- [x] 14. Final checkpoint
  - Verify all interactive features work end-to-end in the browser.
  - Ensure all automated tests pass, ask the user if questions arise.

## Notes

- All tasks are already implemented — this list serves as a complete audit trail of what was built.
- Tasks marked with `*` are optional property-based tests; each maps to one of the 12 correctness properties in `design.md`.
- Each task references specific requirements for full traceability.
- The property-based test suite uses fast-check with Vitest, running a minimum of 100 iterations per property.
- `escapeHtml()` is applied to all user-supplied strings before DOM injection, preventing XSS.
- `applySavedTheme()` is intentionally the first call in `initialize()` to avoid a flash of the wrong colour scheme.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3"] },
    { "id": 1, "tasks": ["2.1", "3.1", "4.1", "5.1", "6.1", "7.1", "8.1", "9.1", "11.1"] },
    { "id": 2, "tasks": ["2.2", "3.2", "4.2", "5.2", "6.2", "7.2", "8.2", "9.2", "10.1", "11.2", "12.1", "12.2"] },
    { "id": 3, "tasks": ["2.4", "2.6", "3.4", "3.6", "5.4", "8.5", "13.1"] },
    { "id": 4, "tasks": ["2.3", "2.5", "3.3", "3.5", "4.3", "5.3", "6.3", "7.3", "8.3", "8.4", "10.2", "10.3"] },
    { "id": 5, "tasks": ["13.2", "13.3", "13.4", "13.5", "13.6", "13.7", "13.8", "13.9", "13.10", "13.11", "13.12", "13.13"] }
  ]
}
```
