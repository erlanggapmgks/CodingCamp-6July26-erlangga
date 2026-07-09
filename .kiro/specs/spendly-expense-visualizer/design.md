# Design Document

## Spendly — Expense & Budget Visualizer

---

## Overview

Spendly is a fully client-side, single-page web application for tracking personal daily expenses. It requires no backend, no build step, and no framework — just a browser. All persistence is handled through the browser's `localStorage` API, and the only third-party dependency is Chart.js loaded from CDN.

Users can log expense transactions (name, amount, category), view a doughnut chart of spending by category, set a monthly spending limit with a progress bar, browse a monthly summary panel navigable by month, manage custom spending categories, and switch between dark and light themes.

**Key design goals:**
- Zero-dependency runtime (Chart.js is purely a rendering utility, not an architectural dependency)
- Instant feedback on every user action through synchronous in-memory state updates followed by targeted DOM re-renders
- Graceful degradation — corrupted localStorage data is silently discarded so the app always starts cleanly
- Accessibility-first markup with semantic HTML, ARIA labels, and `prefers-reduced-motion` support
- A single unified render loop (`renderApp()`) keeps the UI consistent after every state mutation
- Security via `escapeHtml()` on all user-supplied strings before DOM injection

**Technology stack:**

| Concern | Solution |
|---|---|
| Structure | HTML5 (single `index.html`) |
| Styling | CSS3 custom properties, single `css/style.css` |
| Logic | Vanilla ES2020+, single `js/script.js` |
| Charts | Chart.js 4.4.7 via CDN (`defer` loaded) |
| Persistence | Browser `localStorage` |
| Typography | Inter (Google Fonts, `display=swap`) |

---

## Architecture

Spendly follows a **single-page application pattern with no client-side routing**. There is exactly one HTML document. All UI sections are always present in the DOM; visibility is controlled via CSS classes (`.is-hidden`) and the HTML `hidden` attribute.

```
┌─────────────────────────────────────────────────────────┐
│                        Browser                          │
│                                                         │
│  ┌───────────────────────────────────────────────────┐  │
│  │                    index.html                     │  │
│  │  (static shell — all sections present in DOM)     │  │
│  └─────────────┬──────────────────────────┬──────────┘  │
│                │                          │             │
│  ┌─────────────▼──────────┐  ┌────────────▼──────────┐  │
│  │      css/style.css     │  │     js/script.js      │  │
│  │  CSS custom properties │  │  State + render loop  │  │
│  │  Mobile-first layout   │  │  Event handlers       │  │
│  │  Light / Dark themes   │  │  Storage layer        │  │
│  └────────────────────────┘  └────────────┬──────────┘  │
│                                           │             │
│  ┌────────────────────────────────────────▼──────────┐  │
│  │              Browser localStorage                 │  │
│  │  spendly_transactions | spendly_spending_limit    │  │
│  │  spendly_theme | spendly_sort                     │  │
│  │  spendly_custom_categories                        │  │
│  └───────────────────────────────────────────────────┘  │
│                                                         │
│  ┌────────────────────────────────────────────────────┐  │
│  │  Chart.js 4.4.7 (CDN, defer)                       │  │
│  │  Consumed by renderChart() only                    │  │
│  └────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### State Flow

Every user action follows the same pattern:

```
User interaction
      │
      ▼
Event handler (e.g. handleTransactionSubmit)
      │
      ├─ Validate input
      ├─ Mutate in-memory state (transactions / customCategories / spendingLimit)
      ├─ Persist to localStorage
      └─ Call renderApp() (or targeted render functions)
            │
            ├─ renderTransactions()
            ├─ renderSummary()
            ├─ renderBudgetProgress()
            ├─ renderChart()
            └─ renderMonthlySummary()
```

### Bootstrap Sequence

```
initialize()
  ├─ applySavedTheme()       ← must run before any rendering
  ├─ sortSelect.value = saved sort preference
  ├─ populateCategorySelect()
  ├─ renderCustomCategoryList()
  ├─ renderApp()
  └─ registerEventListeners()
```

Theme is applied first to avoid a flash of unstyled / wrong-theme content.

---

## Components and Interfaces

### 1. App Shell (`div.app-shell`)

The single root container. Max-width 1180 px, centred, with responsive horizontal padding. All other components live inside it.

### 2. Header (`header.app-header`)

- App title + eyebrow text (left)
- Theme toggle button `#theme-toggle` (right); icon swaps ☾/☀ to signal current mode
- Delegates to `toggleTheme()` / `applySavedTheme()`

### 3. Summary Cards (`section.summary-grid`)

Two side-by-side cards:

| Card | IDs | Content |
|---|---|---|
| Total Balance (gradient primary) | `#total-spending`, `#transaction-count` | Sum of all transactions; count label |
| Spending Limit | `#limit-display`, `#limit-status` | Current limit or "Not set"; over/under label |

Updated by `renderSummary()`.

### 4. Budget Progress Card (`section.budget-progress-card`)

- Collapsible limit form (`#limit-form`, `hidden` by default); shown via `openLimitForm()`
- Progress track + `#progress-bar` (width percentage driven by `renderBudgetProgress()`)
- Progress meta: `#progress-label`, `#remaining-balance`

Three visual states for `#progress-bar`:

| Condition | CSS class | Colour |
|---|---|---|
| < 80% of limit | _(none)_ | `--primary` (purple) |
| 80–100% of limit | `.is-warning` | `--warning` (orange) |
| Over limit | `.is-over` | `--danger` (red) |

### 5. Monthly Summary Panel (`section.panel.monthly-panel`)

- Month navigation: `#prev-month` (‹), `#month-label`, `#next-month` (›)
- Stat tiles: `#monthly-total`, `#monthly-count`, `#monthly-top-cat`
- Per-category breakdown: `#monthly-breakdown` (dynamically generated `.monthly-row` elements)
- Empty state: `#monthly-empty`

Navigation state is held in module-level variables `viewYear` / `viewMonth`. The "next" button is disabled when viewing the current or a future month.

Updated by `renderMonthlySummary()`.

### 6. Add Transaction Form (`form#transaction-form`)

Fields:

| Field | Element | Constraints |
|---|---|---|
| Item name | `#item-name` (text) | maxlength 50, required |
| Amount | `#amount` (number) | min 1, step 1000, Rp prefix |
| Category | `#category` (select) | Populated by `populateCategorySelect()` |
| Custom category | `#custom-category-field` (hidden div + `#custom-category-input`) | Revealed when `__custom__` is selected |

Inline error anchors (`<small class="error-message">`) sit below each field. The form uses `novalidate` — all validation is done in `validateTransaction()`.

Handled by `handleTransactionSubmit()`.

### 7. Manage Custom Categories Sub-section

- Toggle button `#toggle-manage-categories`
- Panel `#manage-categories-panel` (hidden by default)
- Input `#new-category-name` + button `#add-category-button`
- Live list `#custom-category-list` (`aria-live="polite"`)

Managed by `handleAddCustomCategory()`, `handleDeleteCustomCategory()`, `renderCustomCategoryList()`.

### 8. Category Chart Panel (`section.panel.chart-panel`)

- `<canvas id="expense-chart">` — Chart.js mount point
- Empty-state overlay `#chart-empty-state` — shown when no transactions exist

**Lazy init / update pattern**: first call to `renderChart()` with data creates the `Chart` instance and stores it in `expenseChart`. Subsequent calls with the same chart instance call `expenseChart.update()` rather than recreating it. On theme change or when data drops to zero, the instance is destroyed (`expenseChart.destroy(); expenseChart = null`) so Chart.js does not warn about canvas reuse.

### 9. Transaction List (`section.panel.transactions-panel`)

- Sort control `#sort-transactions` (`<select>`)
- "Clear all" `#clear-all-button` (disabled when list is empty)
- Container `#transaction-list` (`aria-live="polite"`) — rendered via `DocumentFragment` for performance
- Empty state `#empty-state`

Each transaction is an `<article class="transaction-item">` with: category icon, name + meta (category · date), amount, delete button (`data-delete-id`).

Updated by `renderTransactions()`.

### 10. Toast Notification (`div#toast`)

Fixed position, lower-right. Shown by `showToast(message)`, auto-hidden after 2400 ms via `toastTimer`. A second call before the timeout replaces the running timer and immediately updates the message.

### Public Interfaces Between Logical Layers

```
Storage Layer
  loadTransactions()        → Transaction[]
  saveTransactions()        → void
  loadCustomCategories()    → CustomCategory[]
  saveCustomCategories()    → void
  loadNumber(key)           → number

Aggregate Helpers
  getTotalSpending()        → number
  getCategoryTotals()       → Record<string, number>
  getSortedTransactions()   → Transaction[]
  getCategoryMeta()         → Record<string, CategoryMeta>

Render Functions
  renderApp()               → void  (calls all below)
  renderTransactions()      → void
  renderSummary()           → void
  renderBudgetProgress()    → void
  renderChart()             → void
  renderMonthlySummary()    → void

Utility Functions
  createId()                → string
  formatCurrency(value)     → string   (IDR, Intl.NumberFormat)
  formatDate(value)         → string   (en-GB, Intl.DateTimeFormat)
  escapeHtml(value)         → string
  showToast(message)        → void
```

---

## Data Models

### Transaction Object

```js
{
  id:        string,   // crypto.randomUUID() or fallback Date.now()+random
  name:      string,   // Item name, max 50 chars, trimmed, non-empty
  amount:    number,   // Positive finite number (IDR, minimum 1)
  category:  string,   // Category name (built-in or custom), non-empty
  createdAt: string,   // ISO 8601 datetime string (new Date().toISOString())
}
```

Validation on load (`isValidStoredTransaction`):
- `id`, `name`, `category`, `createdAt` — `typeof === "string"`
- `amount` — `Number.isFinite(amount)` must be `true`

Any record failing validation is silently dropped.

### Custom Category Object

```js
{
  name:  string,  // Unique (case-insensitive), max 30 chars, trimmed
  color: string,  // Hex colour from CUSTOM_COLORS palette, auto-assigned by index
  icon:  string,  // First letter of name, uppercased
}
```

### Built-in Category Metadata (constant, never stored)

```js
const BUILTIN_CATEGORY_META = {
  Food:      { icon: "F", color: "#6558f5" },
  Transport: { icon: "T", color: "#25a7a7" },
  Fun:       { icon: "★", color: "#f09c3d" },
};
```

### Category Metadata (merged at runtime)

`getCategoryMeta()` merges built-in and custom metadata into a single lookup map:

```js
{
  [categoryName]: {
    icon:        string,            // Display character
    color:       string,            // Hex colour
    className:   string,            // CSS class for icon element
    customColor: string | undefined // Set for custom categories; drives inline style
  }
}
```

### In-Memory Application State

```js
let transactions     : Transaction[]       // Loaded from localStorage on init
let spendingLimit    : number              // 0 means "not set"
let customCategories : CustomCategory[]    // Loaded from localStorage on init
let expenseChart     : Chart | null        // Chart.js instance; null = no data or destroyed
let viewYear         : number              // Currently viewed year in monthly panel
let viewMonth        : number              // Currently viewed month (0-indexed)
let toastTimer       : number | null       // setTimeout handle for auto-hide
```

### localStorage Schema

| Key | Type stored | Semantics |
|---|---|---|
| `spendly_transactions` | JSON string | `Transaction[]` |
| `spendly_spending_limit` | string (numeric) | Positive integer or `"0"` (no limit) |
| `spendly_theme` | string | `"light"` or `"dark"` |
| `spendly_sort` | string | `"newest"` \| `"highest"` \| `"lowest"` \| `"category"` |
| `spendly_custom_categories` | JSON string | `CustomCategory[]` |

All keys are centralised in the `STORAGE_KEYS` constant and only accessed through the storage-layer functions.

### Custom Color Palette

Eight hex values cycle by `index % 8` as new custom categories are added:

```js
const CUSTOM_COLORS = [
  "#e05c94", "#2da8d8", "#3dbb6e", "#e07a5f",
  "#8e6bbf", "#c0a030", "#5b9e8a", "#d45f5f",
];
```

---

## Correctness Properties

### Property 1: Transaction serialization round-trip

For any array of valid Transaction objects, serializing to JSON and deserializing back through `loadTransactions` SHALL produce an array that is structurally equal to the original — same ids, names, amounts, categories, and timestamps — with no elements dropped.

**Validates: Requirements 11.1, 11.6**

---

### Property 2: Adding a transaction increases the list length by exactly one

For any existing transaction list and any valid transaction input (non-empty name, positive amount, non-empty category), inserting a new transaction SHALL result in a list exactly one element longer than before, with the new transaction present.

**Validates: Requirements 1.2, 4.1, 4.2**

---

### Property 3: Invalid transaction inputs are rejected without mutating state

For any combination of invalid form inputs — empty name, zero/negative/non-finite amount, or missing category — `validateTransaction` SHALL return `false` and the transaction list SHALL remain unchanged.

**Validates: Requirements 1.4, 1.5, 1.6**

---

### Property 4: Deleting a transaction removes exactly one entry

For any transaction list containing at least one transaction and any valid transaction id present in that list, deleting by that id SHALL produce a list that is exactly one element shorter and contains no entry with the deleted id.

**Validates: Requirements 3.1, 4.2**

---

### Property 5: Total balance equals the sum of all transaction amounts

For any state of the transaction list, `getTotalSpending()` SHALL equal the arithmetic sum of all `amount` fields across all transactions in the list.

**Validates: Requirements 4.1, 4.2, 4.3**

---

### Property 6: Category totals partition the total balance

For any transaction list, the sum of all per-category values returned by `getCategoryTotals()` SHALL equal the value returned by `getTotalSpending()`.

**Validates: Requirements 5.1, 5.4**

---

### Property 7: Budget progress percentage is bounded and mathematically correct

For any positive spending limit and any non-negative total spending, the progress percentage SHALL equal `min((total / limit) × 100, 100)` and SHALL always fall within the range [0, 100].

**Validates: Requirements 6.4, 6.5, 6.6**

---

### Property 8: Monthly summary totals are consistent with filtered transactions

For any transaction list and any year/month pair, the total displayed in the Monthly Summary panel SHALL equal the sum of amounts of all transactions whose `createdAt` date falls within that calendar month.

**Validates: Requirements 7.2, 7.8**

---

### Property 9: Custom category name uniqueness is enforced case-insensitively

For any existing set of built-in and custom category names, attempting to add a new custom category whose name matches any existing name (modulo case) SHALL be rejected and the category list SHALL remain unchanged.

**Validates: Requirements 9.3**

---

### Property 10: Custom category color palette assignment is deterministic

For any sequence of custom category additions, the color assigned to the nth category (0-indexed) SHALL equal `CUSTOM_COLORS[n % CUSTOM_COLORS.length]`.

**Validates: Requirements 9.2**

---

### Property 11: Sort produces a complete, correctly ordered permutation

For any transaction list and any valid sort key (`"newest"`, `"highest"`, `"lowest"`, `"category"`), `getSortedTransactions()` SHALL return a list containing exactly the same transactions (same ids, same count) as the input, ordered according to the specified key.

**Validates: Requirements 8.2, 8.3**

---

### Property 12: Corrupt localStorage data is silently discarded

For any malformed JSON string or structurally invalid data under the transactions or custom categories keys, `loadTransactions()` and `loadCustomCategories()` SHALL each return an empty array without throwing a runtime error.

**Validates: Requirements 11.7**

---

## Error Handling

### Form Validation Errors

Validation is synchronous and client-side only. `validateTransaction()` runs before any state mutation and returns `false` on the first detected error batch:

- Empty item name → error text in `#item-name-error`; `is-invalid` class on field
- Amount ≤ 0 or non-finite → error text in `#amount-error`
- Missing / placeholder category → error text in `#category-error`
- `__custom__` selected with empty inline field → error text in `#custom-category-error`

Errors are cleared field-by-field via `clearFieldError()` on `input` / `change` events. `clearAllFormErrors()` resets all three primary fields at the start of each submission attempt.

### Storage Errors

Both `loadTransactions()` and `loadCustomCategories()` wrap `JSON.parse` in a `try/catch`. Any parse error or structural invalidity silently returns `[]`. `loadNumber()` falls back to `0` for any non-finite result. The app always starts cleanly from an empty state rather than crashing on corrupt data.

### Category Deletion Constraint

`handleDeleteCustomCategory()` checks `transactions.some(t => t.category === name)` before removing a custom category. If the category is in use, a Toast notification explains the block and no state is modified.

### Theme Initialization Ordering

`applySavedTheme()` is the first call in `initialize()`, synchronously setting `document.documentElement.dataset.theme` before any rendering occurs. This prevents a flash of the wrong color scheme.

### Chart Lifecycle

`expenseChart` is nulled after every `destroy()` call. `renderChart()` guards against canvas reuse by checking `if (!hasData)` and destroying before early-return, and checking the module-level reference before calling `.update()` vs creating a new instance.

---

## Testing Strategy

### Overview

Spendly is a vanilla JS application with no module system. Tests target the pure logical functions in `js/script.js`.

**Recommended library:** [fast-check](https://github.com/dubzzz/fast-check) (property-based testing, JavaScript)
**Recommended runner:** [Vitest](https://vitest.dev/) (zero-config, ESM-compatible)

---

### Unit Tests (example-based)

| Test | What it verifies |
|---|---|
| `formatCurrency(25000)` → `"Rp25.000"` | IDR formatting |
| `formatCurrency(0)` → `"Rp0"` | Zero balance |
| `formatDate("2025-07-06T10:00:00.000Z")` → `"06 Jul 2025"` | Date formatting |
| `formatDate("invalid")` → `"Unknown date"` | Invalid date fallback |
| `isValidStoredTransaction` with valid and invalid shapes | Storage validation |
| `setTheme("dark")` sets `data-theme="dark"` on `<html>` | Theme attribute |
| Progress bar at exactly 80% → `.is-warning` applied | Warning threshold boundary |
| Progress bar at 110% of limit → width clamped to 100% | Overflow clamp |
| Saving limit of 0 removes limit ("Not set" displayed) | Zero-as-removal |
| Second `showToast()` before timeout replaces first | Timer replacement |
| `escapeHtml("<script>")` → `"&lt;script&gt;"` | XSS prevention |

---

### Property-Based Tests

Each test MUST run a minimum of 100 iterations. Tag format: `Feature: spendly-expense-visualizer, Property N: <title>`

#### Property 1 — Transaction serialization round-trip
```
Feature: spendly-expense-visualizer, Property 1: Transaction serialization round-trip
```
**Validates: Requirements 11.1, 11.6**

#### Property 2 — Adding a transaction grows the list by one
```
Feature: spendly-expense-visualizer, Property 2: Adding a transaction increases the list length by exactly one
```
**Validates: Requirements 1.2, 4.1, 4.2**

#### Property 3 — Invalid inputs are rejected without mutation
```
Feature: spendly-expense-visualizer, Property 3: Invalid transaction inputs are rejected without mutating state
```
**Validates: Requirements 1.4, 1.5, 1.6**

#### Property 4 — Deleting a transaction removes exactly one entry
```
Feature: spendly-expense-visualizer, Property 4: Deleting a transaction removes exactly one entry
```
**Validates: Requirements 3.1, 4.2**

#### Property 5 — Total balance equals sum of amounts
```
Feature: spendly-expense-visualizer, Property 5: Total balance equals the sum of all transaction amounts
```
**Validates: Requirements 4.1, 4.2, 4.3**

#### Property 6 — Category totals partition the total
```
Feature: spendly-expense-visualizer, Property 6: Category totals partition the total balance
```
**Validates: Requirements 5.1, 5.4**

#### Property 7 — Progress percentage is bounded and correct
```
Feature: spendly-expense-visualizer, Property 7: Budget progress percentage is bounded and consistent
```
**Validates: Requirements 6.4, 6.5, 6.6**

#### Property 8 — Monthly totals match filtered transactions
```
Feature: spendly-expense-visualizer, Property 8: Monthly summary totals are consistent with filtered transactions
```
**Validates: Requirements 7.2, 7.8**

#### Property 9 — Category name uniqueness is case-insensitive
```
Feature: spendly-expense-visualizer, Property 9: Custom category name uniqueness is enforced case-insensitively
```
**Validates: Requirements 9.3**

#### Property 10 — Color palette assignment is deterministic
```
Feature: spendly-expense-visualizer, Property 10: Custom category palette assignment is deterministic
```
**Validates: Requirements 9.2**

#### Property 11 — Sort is a complete permutation
```
Feature: spendly-expense-visualizer, Property 11: Sort order produces a stable, complete permutation
```
**Validates: Requirements 8.2, 8.3**

#### Property 12 — Corrupt storage data is silently discarded
```
Feature: spendly-expense-visualizer, Property 12: Corrupt localStorage data is silently discarded
```
**Validates: Requirements 11.7**
