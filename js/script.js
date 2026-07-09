/* =========================================================
   Spendly — Expense & Budget Visualizer
   Vanilla JavaScript | Local Storage | Chart.js
   ========================================================= */

// ── Storage keys ──────────────────────────────────────────
const STORAGE_KEYS = {
  transactions: "spendly_transactions",
  spendingLimit: "spendly_spending_limit",
  theme: "spendly_theme",
  sort: "spendly_sort",
  customCategories: "spendly_custom_categories",
};

// ── Built-in category metadata ────────────────────────────
const BUILTIN_CATEGORY_META = {
  Food: { icon: "F", color: "#6558f5" },
  Transport: { icon: "T", color: "#25a7a7" },
  Fun: { icon: "★", color: "#f09c3d" },
};

// Palette for auto-assigning colors to custom categories
const CUSTOM_COLORS = [
  "#e05c94", "#2da8d8", "#3dbb6e", "#e07a5f",
  "#8e6bbf", "#c0a030", "#5b9e8a", "#d45f5f",
];

// ── DOM references ────────────────────────────────────────
const transactionForm       = document.querySelector("#transaction-form");
const itemNameInput         = document.querySelector("#item-name");
const amountInput           = document.querySelector("#amount");
const categoryInput         = document.querySelector("#category");
const customCategoryField   = document.querySelector("#custom-category-field");
const customCategoryInput   = document.querySelector("#custom-category-input");
const transactionList       = document.querySelector("#transaction-list");
const emptyState            = document.querySelector("#empty-state");
const clearAllButton        = document.querySelector("#clear-all-button");
const sortSelect            = document.querySelector("#sort-transactions");

const totalSpendingElement  = document.querySelector("#total-spending");
const transactionCountEl    = document.querySelector("#transaction-count");
const limitDisplayElement   = document.querySelector("#limit-display");
const limitStatusElement    = document.querySelector("#limit-status");
const remainingBalanceEl    = document.querySelector("#remaining-balance");
const progressLabelElement  = document.querySelector("#progress-label");
const progressBarElement    = document.querySelector("#progress-bar");

const limitForm             = document.querySelector("#limit-form");
const limitInput            = document.querySelector("#limit-input");
const editLimitButton       = document.querySelector("#edit-limit-button");
const cancelLimitButton     = document.querySelector("#cancel-limit-button");

const chartCanvas           = document.querySelector("#expense-chart");
const chartEmptyState       = document.querySelector("#chart-empty-state");

const themeToggle           = document.querySelector("#theme-toggle");
const themeIcon             = document.querySelector("#theme-icon");
const toast                 = document.querySelector("#toast");

// Custom categories UI
const toggleManageCatsBtn   = document.querySelector("#toggle-manage-categories");
const manageCategoriesPanel = document.querySelector("#manage-categories-panel");
const newCategoryNameInput  = document.querySelector("#new-category-name");
const addCategoryButton     = document.querySelector("#add-category-button");
const customCategoryListEl  = document.querySelector("#custom-category-list");

// Monthly summary UI
const prevMonthButton       = document.querySelector("#prev-month");
const nextMonthButton       = document.querySelector("#next-month");
const monthLabelEl          = document.querySelector("#month-label");
const monthlyTotalEl        = document.querySelector("#monthly-total");
const monthlyCountEl        = document.querySelector("#monthly-count");
const monthlyTopCatEl       = document.querySelector("#monthly-top-cat");
const monthlyBreakdownEl    = document.querySelector("#monthly-breakdown");
const monthlyEmptyEl        = document.querySelector("#monthly-empty");

// ── App state ─────────────────────────────────────────────
let transactions     = loadTransactions();
let spendingLimit    = loadNumber(STORAGE_KEYS.spendingLimit);
let customCategories = loadCustomCategories();   // [{ name, color, icon }]
let expenseChart     = null;
let toastTimer       = null;

// Monthly view state: tracks which year-month is shown (0-indexed month)
let viewYear  = new Date().getFullYear();
let viewMonth = new Date().getMonth();

// ── Bootstrap ─────────────────────────────────────────────
initialize();

function initialize() {
  applySavedTheme();
  sortSelect.value = localStorage.getItem(STORAGE_KEYS.sort) || "newest";
  populateCategorySelect();
  renderCustomCategoryList();
  renderApp();
  registerEventListeners();
}

// ── Event listeners ───────────────────────────────────────
function registerEventListeners() {
  transactionForm.addEventListener("submit", handleTransactionSubmit);
  transactionList.addEventListener("click", handleTransactionListClick);

  itemNameInput.addEventListener("input",  () => clearFieldError(itemNameInput, "item-name-error"));
  amountInput.addEventListener("input",    () => clearFieldError(amountInput, "amount-error"));
  categoryInput.addEventListener("change", handleCategorySelectChange);

  sortSelect.addEventListener("change", () => {
    localStorage.setItem(STORAGE_KEYS.sort, sortSelect.value);
    renderTransactions();
  });

  clearAllButton.addEventListener("click", clearAllTransactions);
  editLimitButton.addEventListener("click", openLimitForm);
  cancelLimitButton.addEventListener("click", closeLimitForm);
  limitForm.addEventListener("submit", saveSpendingLimit);
  themeToggle.addEventListener("click", toggleTheme);

  // Custom categories
  toggleManageCatsBtn.addEventListener("click", () => {
    const isHidden = manageCategoriesPanel.hidden;
    manageCategoriesPanel.hidden = !isHidden;
    toggleManageCatsBtn.textContent = isHidden
      ? "− Manage custom categories"
      : "+ Manage custom categories";
  });
  addCategoryButton.addEventListener("click", handleAddCustomCategory);
  newCategoryNameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); handleAddCustomCategory(); }
  });
  customCategoryListEl.addEventListener("click", handleDeleteCustomCategory);

  // Monthly summary navigation
  prevMonthButton.addEventListener("click", () => {
    viewMonth--;
    if (viewMonth < 0) { viewMonth = 11; viewYear--; }
    renderMonthlySummary();
  });
  nextMonthButton.addEventListener("click", () => {
    viewMonth++;
    if (viewMonth > 11) { viewMonth = 0; viewYear++; }
    renderMonthlySummary();
  });
}

// ── Category helpers ──────────────────────────────────────

/** Returns merged metadata for all categories (built-in + custom) */
function getCategoryMeta() {
  const meta = {};

  Object.entries(BUILTIN_CATEGORY_META).forEach(([name, data]) => {
    meta[name] = { ...data, className: `category-icon--${name.toLowerCase()}` };
  });

  customCategories.forEach((cat) => {
    meta[cat.name] = {
      icon: cat.icon,
      color: cat.color,
      className: "category-icon--custom",
      customColor: cat.color,
    };
  });

  return meta;
}

function populateCategorySelect() {
  // Remove old custom options (keep the placeholder + 3 built-ins)
  while (categoryInput.options.length > 4) {
    categoryInput.remove(4);
  }

  // Add "Add custom…" sentinel
  const addCustomOpt = document.createElement("option");
  addCustomOpt.value = "__custom__";
  addCustomOpt.textContent = "＋ Add custom category…";
  categoryInput.appendChild(addCustomOpt);

  // Add each custom category
  customCategories.forEach((cat) => {
    const opt = document.createElement("option");
    opt.value = cat.name;
    opt.textContent = cat.name;
    // Insert before the sentinel
    categoryInput.insertBefore(opt, addCustomOpt);
  });
}

function handleCategorySelectChange() {
  clearFieldError(categoryInput, "category-error");

  if (categoryInput.value === "__custom__") {
    customCategoryField.hidden = false;
    customCategoryInput.focus();
  } else {
    customCategoryField.hidden = true;
    clearFieldError(customCategoryInput, "custom-category-error");
  }
}

function handleAddCustomCategory() {
  const name = newCategoryNameInput.value.trim();

  if (!name) {
    showToast("Enter a category name.");
    return;
  }

  const allNames = [
    ...Object.keys(BUILTIN_CATEGORY_META),
    ...customCategories.map((c) => c.name),
  ];

  if (allNames.some((n) => n.toLowerCase() === name.toLowerCase())) {
    showToast(`"${name}" already exists.`);
    return;
  }

  const colorIndex = customCategories.length % CUSTOM_COLORS.length;
  const newCat = {
    name,
    color: CUSTOM_COLORS[colorIndex],
    icon: name.charAt(0).toUpperCase(),
  };

  customCategories.push(newCat);
  saveCustomCategories();
  populateCategorySelect();
  renderCustomCategoryList();
  newCategoryNameInput.value = "";
  showToast(`Category "${name}" added.`);
}

function handleDeleteCustomCategory(event) {
  const btn = event.target.closest("[data-delete-cat]");
  if (!btn) return;

  const name = btn.dataset.deleteCat;
  const inUse = transactions.some((t) => t.category === name);

  if (inUse) {
    showToast(`Cannot delete "${name}" — it's used by existing transactions.`);
    return;
  }

  customCategories = customCategories.filter((c) => c.name !== name);
  saveCustomCategories();
  populateCategorySelect();
  renderCustomCategoryList();
  renderChart();
  showToast(`Category "${name}" removed.`);
}

function renderCustomCategoryList() {
  if (customCategories.length === 0) {
    customCategoryListEl.innerHTML =
      '<p class="custom-cat-empty">No custom categories yet.</p>';
    return;
  }

  customCategoryListEl.innerHTML = customCategories
    .map(
      (cat) => `
      <div class="custom-cat-item">
        <span class="custom-cat-swatch" style="background:${cat.color}"></span>
        <span class="custom-cat-name">${escapeHtml(cat.name)}</span>
        <button
          class="delete-button delete-button--sm"
          type="button"
          data-delete-cat="${escapeHtml(cat.name)}"
          aria-label="Delete category ${escapeHtml(cat.name)}"
        >×</button>
      </div>`
    )
    .join("");
}

// ── Transaction handlers ──────────────────────────────────
function handleTransactionSubmit(event) {
  event.preventDefault();

  const itemName  = itemNameInput.value.trim();
  const amount    = Number(amountInput.value);
  let   category  = categoryInput.value;

  // Resolve custom category typed inline
  if (category === "__custom__") {
    const customName = customCategoryInput.value.trim();

    if (!customName) {
      showFieldError(customCategoryInput, "custom-category-error", "Enter a custom category name.");
      return;
    }

    // Auto-register if not yet saved
    const exists = customCategories.some(
      (c) => c.name.toLowerCase() === customName.toLowerCase()
    );
    if (!exists) {
      const colorIndex = customCategories.length % CUSTOM_COLORS.length;
      customCategories.push({
        name: customName,
        color: CUSTOM_COLORS[colorIndex],
        icon: customName.charAt(0).toUpperCase(),
      });
      saveCustomCategories();
      populateCategorySelect();
      renderCustomCategoryList();
    }

    category = customName;
  }

  if (!validateTransaction(itemName, amount, category)) return;

  const transaction = {
    id: createId(),
    name: itemName,
    amount,
    category,
    createdAt: new Date().toISOString(),
  };

  transactions.unshift(transaction);
  saveTransactions();
  transactionForm.reset();
  customCategoryField.hidden = true;
  itemNameInput.focus();
  renderApp();
  showToast("Transaction added successfully.");
}

function validateTransaction(itemName, amount, category) {
  let isValid = true;
  clearAllFormErrors();

  if (!itemName) {
    showFieldError(itemNameInput, "item-name-error", "Item name is required.");
    isValid = false;
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    showFieldError(amountInput, "amount-error", "Enter an amount greater than zero.");
    isValid = false;
  }

  if (!category || category === "__custom__") {
    showFieldError(categoryInput, "category-error", "Choose a category.");
    isValid = false;
  }

  return isValid;
}

function handleTransactionListClick(event) {
  const deleteButton = event.target.closest("[data-delete-id]");
  if (!deleteButton) return;

  const id = deleteButton.dataset.deleteId;
  transactions = transactions.filter((t) => t.id !== id);
  saveTransactions();
  renderApp();
  showToast("Transaction deleted.");
}

function clearAllTransactions() {
  if (transactions.length === 0) {
    showToast("There are no transactions to clear.");
    return;
  }

  if (!window.confirm("Delete all transactions? This action cannot be undone.")) return;

  transactions = [];
  saveTransactions();
  renderApp();
  showToast("All transactions were deleted.");
}

// ── Render orchestrator ───────────────────────────────────
function renderApp() {
  renderTransactions();
  renderSummary();
  renderBudgetProgress();
  renderChart();
  renderMonthlySummary();
}

// ── Render: transaction list ──────────────────────────────
function renderTransactions() {
  const sorted = getSortedTransactions();
  const catMeta = getCategoryMeta();
  transactionList.innerHTML = "";

  emptyState.classList.toggle("is-hidden", sorted.length > 0);
  transactionList.classList.toggle("is-hidden", sorted.length === 0);
  clearAllButton.disabled = sorted.length === 0;

  const fragment = document.createDocumentFragment();

  sorted.forEach((tx) => {
    const meta = catMeta[tx.category] || {
      icon: tx.category.charAt(0).toUpperCase(),
      color: "#aaa",
      className: "category-icon--custom",
      customColor: "#aaa",
    };

    const item = document.createElement("article");
    item.className = "transaction-item";

    const iconStyle = meta.customColor
      ? `style="background:${meta.customColor}22; color:${meta.customColor}"`
      : "";

    item.innerHTML = `
      <div class="category-icon ${meta.className}" ${iconStyle} aria-hidden="true">
        ${meta.icon}
      </div>
      <div class="transaction-main">
        <h3>${escapeHtml(tx.name)}</h3>
        <p>${escapeHtml(tx.category)} · ${formatDate(tx.createdAt)}</p>
      </div>
      <strong class="transaction-amount">${formatCurrency(tx.amount)}</strong>
      <button
        class="delete-button"
        type="button"
        data-delete-id="${tx.id}"
        aria-label="Delete ${escapeHtml(tx.name)}"
        title="Delete transaction"
      >×</button>
    `;

    fragment.appendChild(item);
  });

  transactionList.appendChild(fragment);
}

// ── Render: summary cards ─────────────────────────────────
function renderSummary() {
  const total = getTotalSpending();
  const count = transactions.length;

  totalSpendingElement.textContent = formatCurrency(total);
  transactionCountEl.textContent = `${count} ${count === 1 ? "transaction" : "transactions"}`;

  if (spendingLimit > 0) {
    limitDisplayElement.textContent = formatCurrency(spendingLimit);

    if (total > spendingLimit) {
      limitStatusElement.textContent = `Over limit by ${formatCurrency(total - spendingLimit)}`;
      limitStatusElement.style.color = "var(--danger)";
    } else {
      limitStatusElement.textContent = `${formatCurrency(spendingLimit - total)} still available`;
      limitStatusElement.style.color = "";
    }
  } else {
    limitDisplayElement.textContent = "Not set";
    limitStatusElement.textContent = "Set a limit to track your budget";
    limitStatusElement.style.color = "";
  }
}

// ── Render: budget progress bar ───────────────────────────
function renderBudgetProgress() {
  const total    = getTotalSpending();
  const hasLimit = spendingLimit > 0;

  progressBarElement.classList.remove("is-warning", "is-over");

  if (!hasLimit) {
    progressBarElement.style.width = "0%";
    progressLabelElement.textContent = "No spending limit set";
    remainingBalanceEl.textContent = `${formatCurrency(0)} remaining`;
    return;
  }

  const percentage = Math.min((total / spendingLimit) * 100, 100);
  const remaining  = Math.max(spendingLimit - total, 0);

  progressBarElement.style.width = `${percentage}%`;
  progressLabelElement.textContent = `${Math.round((total / spendingLimit) * 100)}% of limit used`;

  if (total > spendingLimit) {
    progressBarElement.classList.add("is-over");
    remainingBalanceEl.textContent = `${formatCurrency(total - spendingLimit)} over limit`;
  } else {
    if (percentage >= 80) progressBarElement.classList.add("is-warning");
    remainingBalanceEl.textContent = `${formatCurrency(remaining)} remaining`;
  }
}

// ── Render: pie chart ─────────────────────────────────────
function renderChart() {
  const catMeta      = getCategoryMeta();
  const categoryTotals = getCategoryTotals();
  const hasData = Object.values(categoryTotals).some((v) => v > 0);

  chartEmptyState.classList.toggle("is-hidden", hasData);
  chartCanvas.classList.toggle("is-hidden", !hasData);

  if (!hasData) {
    if (expenseChart) { expenseChart.destroy(); expenseChart = null; }
    return;
  }

  // Only show categories that have spending
  const labels = Object.keys(categoryTotals).filter((k) => categoryTotals[k] > 0);
  const values = labels.map((l) => categoryTotals[l]);
  const colors = labels.map((l) => (catMeta[l] ? catMeta[l].color : "#aaa"));

  if (expenseChart) {
    expenseChart.data.labels = labels;
    expenseChart.data.datasets[0].data   = values;
    expenseChart.data.datasets[0].backgroundColor = colors;
    expenseChart.update();
    return;
  }

  expenseChart = new Chart(chartCanvas, {
    type: "doughnut",
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: colors,
        borderWidth: 0,
        hoverOffset: 8,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      cutout: "64%",
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            color: getComputedStyle(document.documentElement)
              .getPropertyValue("--text").trim(),
            usePointStyle: true,
            padding: 18,
            font: { family: "Inter", size: 12 },
          },
        },
        tooltip: {
          callbacks: {
            label(context) {
              return `${context.label}: ${formatCurrency(context.raw)}`;
            },
          },
        },
      },
    },
  });
}

// ── Render: monthly summary ───────────────────────────────
function renderMonthlySummary() {
  // Update month label
  const labelDate = new Date(viewYear, viewMonth, 1);
  monthLabelEl.textContent = new Intl.DateTimeFormat("en-GB", {
    month: "long", year: "numeric",
  }).format(labelDate);

  // Disable "next" if viewing current or future month
  const now = new Date();
  const isFuture =
    viewYear > now.getFullYear() ||
    (viewYear === now.getFullYear() && viewMonth >= now.getMonth());
  nextMonthButton.disabled = isFuture;

  // Filter transactions for this month
  const monthTxs = transactions.filter((tx) => {
    const d = new Date(tx.createdAt);
    return d.getFullYear() === viewYear && d.getMonth() === viewMonth;
  });

  const isEmpty = monthTxs.length === 0;
  monthlyEmptyEl.classList.toggle("is-hidden", !isEmpty);
  monthlyBreakdownEl.classList.toggle("is-hidden", isEmpty);

  if (isEmpty) {
    monthlyTotalEl.textContent = formatCurrency(0);
    monthlyCountEl.textContent = "0";
    monthlyTopCatEl.textContent = "—";
    monthlyBreakdownEl.innerHTML = "";
    return;
  }

  // Totals
  const total = monthTxs.reduce((sum, t) => sum + t.amount, 0);
  monthlyTotalEl.textContent = formatCurrency(total);
  monthlyCountEl.textContent = String(monthTxs.length);

  // Category breakdown
  const catTotals = {};
  monthTxs.forEach((tx) => {
    catTotals[tx.category] = (catTotals[tx.category] || 0) + tx.amount;
  });

  const sorted = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
  monthlyTopCatEl.textContent = sorted[0][0];

  const catMeta = getCategoryMeta();
  monthlyBreakdownEl.innerHTML = sorted
    .map(([cat, amt]) => {
      const pct   = Math.round((amt / total) * 100);
      const meta  = catMeta[cat] || { color: "#aaa" };
      return `
        <div class="monthly-row">
          <span class="monthly-row-dot" style="background:${meta.color}"></span>
          <span class="monthly-row-cat">${escapeHtml(cat)}</span>
          <div class="monthly-row-bar-wrap">
            <div class="monthly-row-bar" style="width:${pct}%; background:${meta.color}"></div>
          </div>
          <span class="monthly-row-pct">${pct}%</span>
          <span class="monthly-row-amt">${formatCurrency(amt)}</span>
        </div>`;
    })
    .join("");
}

// ── Spending limit handlers ───────────────────────────────
function openLimitForm() {
  limitForm.hidden = false;
  limitInput.value = spendingLimit || "";
  limitInput.focus();
}

function closeLimitForm() {
  limitForm.hidden = true;
}

function saveSpendingLimit(event) {
  event.preventDefault();
  const newLimit = Number(limitInput.value);

  if (!Number.isFinite(newLimit) || newLimit < 0) {
    showToast("Enter a valid spending limit.");
    return;
  }

  spendingLimit = newLimit;
  localStorage.setItem(STORAGE_KEYS.spendingLimit, String(spendingLimit));
  closeLimitForm();
  renderSummary();
  renderBudgetProgress();
  showToast(spendingLimit > 0 ? "Spending limit updated." : "Spending limit removed.");
}

// ── Theme (dark/light mode) ───────────────────────────────
function toggleTheme() {
  const currentTheme = document.documentElement.dataset.theme || "light";
  const nextTheme    = currentTheme === "light" ? "dark" : "light";

  setTheme(nextTheme);
  localStorage.setItem(STORAGE_KEYS.theme, nextTheme);

  // Re-create chart so legend text color updates
  if (expenseChart) { expenseChart.destroy(); expenseChart = null; }
  renderChart();
}

function applySavedTheme() {
  const saved         = localStorage.getItem(STORAGE_KEYS.theme);
  const prefersDark   = window.matchMedia("(prefers-color-scheme: dark)").matches;
  setTheme(saved || (prefersDark ? "dark" : "light"));
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const isDark = theme === "dark";
  themeIcon.textContent = isDark ? "☀" : "☾";
  themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
}

// ── Sort & aggregate helpers ──────────────────────────────
function getSortedTransactions() {
  const items = [...transactions];
  switch (sortSelect.value) {
    case "highest":  return items.sort((a, b) => b.amount - a.amount);
    case "lowest":   return items.sort((a, b) => a.amount - b.amount);
    case "category": return items.sort((a, b) => a.category.localeCompare(b.category));
    default:         return items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
}

function getCategoryTotals() {
  const totals = {};

  // Seed with all known categories (so they appear in the chart even at 0)
  [...Object.keys(BUILTIN_CATEGORY_META), ...customCategories.map((c) => c.name)]
    .forEach((name) => { totals[name] = 0; });

  transactions.forEach((tx) => {
    totals[tx.category] = (totals[tx.category] || 0) + tx.amount;
  });

  return totals;
}

function getTotalSpending() {
  return transactions.reduce((sum, tx) => sum + tx.amount, 0);
}

// ── Persistence ───────────────────────────────────────────
function saveTransactions() {
  localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
}

function loadTransactions() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.transactions) || "[]");
    if (!Array.isArray(stored)) return [];
    return stored.filter(isValidStoredTransaction);
  } catch (err) {
    console.warn("Unable to read stored transactions:", err);
    return [];
  }
}

function isValidStoredTransaction(tx) {
  return (
    tx &&
    typeof tx.id        === "string" &&
    typeof tx.name      === "string" &&
    Number.isFinite(tx.amount) &&
    typeof tx.category  === "string" &&
    typeof tx.createdAt === "string"
  );
}

function saveCustomCategories() {
  localStorage.setItem(STORAGE_KEYS.customCategories, JSON.stringify(customCategories));
}

function loadCustomCategories() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.customCategories) || "[]");
    if (!Array.isArray(stored)) return [];
    return stored.filter(
      (c) => c && typeof c.name === "string" && typeof c.color === "string"
    );
  } catch {
    return [];
  }
}

function loadNumber(key) {
  const value = Number(localStorage.getItem(key));
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

// ── Utilities ─────────────────────────────────────────────
function createId() {
  return window.crypto?.randomUUID
    ? window.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function formatCurrency(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
  }).format(date);
}

function showFieldError(input, errorId, message) {
  input.classList.add("is-invalid");
  input.setAttribute("aria-invalid", "true");
  document.querySelector(`#${errorId}`).textContent = message;
}

function clearFieldError(input, errorId) {
  input.classList.remove("is-invalid");
  input.removeAttribute("aria-invalid");
  document.querySelector(`#${errorId}`).textContent = "";
}

function clearAllFormErrors() {
  clearFieldError(itemNameInput, "item-name-error");
  clearFieldError(amountInput, "amount-error");
  clearFieldError(categoryInput, "category-error");
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2400);
}

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value;
  return div.innerHTML;
}
