const STORAGE_KEYS = {
  transactions: "spendly_transactions",
  spendingLimit: "spendly_spending_limit",
  theme: "spendly_theme",
  sort: "spendly_sort",
};

const CATEGORY_META = {
  Food: {
    icon: "F",
    className: "category-icon--food",
    color: "#6558f5",
  },
  Transport: {
    icon: "T",
    className: "category-icon--transport",
    color: "#25a7a7",
  },
  Fun: {
    icon: "★",
    className: "category-icon--fun",
    color: "#f09c3d",
  },
};

const transactionForm = document.querySelector("#transaction-form");
const itemNameInput = document.querySelector("#item-name");
const amountInput = document.querySelector("#amount");
const categoryInput = document.querySelector("#category");
const transactionList = document.querySelector("#transaction-list");
const emptyState = document.querySelector("#empty-state");
const clearAllButton = document.querySelector("#clear-all-button");
const sortSelect = document.querySelector("#sort-transactions");

const totalSpendingElement = document.querySelector("#total-spending");
const transactionCountElement = document.querySelector("#transaction-count");
const limitDisplayElement = document.querySelector("#limit-display");
const limitStatusElement = document.querySelector("#limit-status");
const remainingBalanceElement = document.querySelector("#remaining-balance");
const progressLabelElement = document.querySelector("#progress-label");
const progressBarElement = document.querySelector("#progress-bar");

const limitForm = document.querySelector("#limit-form");
const limitInput = document.querySelector("#limit-input");
const editLimitButton = document.querySelector("#edit-limit-button");
const cancelLimitButton = document.querySelector("#cancel-limit-button");

const chartCanvas = document.querySelector("#expense-chart");
const chartEmptyState = document.querySelector("#chart-empty-state");

const themeToggle = document.querySelector("#theme-toggle");
const themeIcon = document.querySelector("#theme-icon");
const toast = document.querySelector("#toast");

let transactions = loadTransactions();
let spendingLimit = loadNumber(STORAGE_KEYS.spendingLimit);
let expenseChart = null;
let toastTimer = null;

initialize();

function initialize() {
  applySavedTheme();
  sortSelect.value = localStorage.getItem(STORAGE_KEYS.sort) || "newest";
  renderApp();
  registerEventListeners();
}

function registerEventListeners() {
  transactionForm.addEventListener("submit", handleTransactionSubmit);
  transactionList.addEventListener("click", handleTransactionListClick);

  itemNameInput.addEventListener("input", () => clearFieldError(itemNameInput, "item-name-error"));
  amountInput.addEventListener("input", () => clearFieldError(amountInput, "amount-error"));
  categoryInput.addEventListener("change", () => clearFieldError(categoryInput, "category-error"));

  sortSelect.addEventListener("change", () => {
    localStorage.setItem(STORAGE_KEYS.sort, sortSelect.value);
    renderTransactions();
  });

  clearAllButton.addEventListener("click", clearAllTransactions);
  editLimitButton.addEventListener("click", openLimitForm);
  cancelLimitButton.addEventListener("click", closeLimitForm);
  limitForm.addEventListener("submit", saveSpendingLimit);
  themeToggle.addEventListener("click", toggleTheme);
}

function handleTransactionSubmit(event) {
  event.preventDefault();

  const itemName = itemNameInput.value.trim();
  const amount = Number(amountInput.value);
  const category = categoryInput.value;

  if (!validateTransaction(itemName, amount, category)) {
    return;
  }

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

  if (!category) {
    showFieldError(categoryInput, "category-error", "Choose a category.");
    isValid = false;
  }

  return isValid;
}

function handleTransactionListClick(event) {
  const deleteButton = event.target.closest("[data-delete-id]");

  if (!deleteButton) {
    return;
  }

  const transactionId = deleteButton.dataset.deleteId;
  transactions = transactions.filter((transaction) => transaction.id !== transactionId);
  saveTransactions();
  renderApp();
  showToast("Transaction deleted.");
}

function clearAllTransactions() {
  if (transactions.length === 0) {
    showToast("There are no transactions to clear.");
    return;
  }

  const shouldClear = window.confirm("Delete all transactions? This action cannot be undone.");

  if (!shouldClear) {
    return;
  }

  transactions = [];
  saveTransactions();
  renderApp();
  showToast("All transactions were deleted.");
}

function renderApp() {
  renderTransactions();
  renderSummary();
  renderBudgetProgress();
  renderChart();
}

function renderTransactions() {
  const sortedTransactions = getSortedTransactions();
  transactionList.innerHTML = "";

  emptyState.classList.toggle("is-hidden", sortedTransactions.length > 0);
  transactionList.classList.toggle("is-hidden", sortedTransactions.length === 0);
  clearAllButton.disabled = sortedTransactions.length === 0;

  const fragment = document.createDocumentFragment();

  sortedTransactions.forEach((transaction) => {
    const item = document.createElement("article");
    const categoryMeta = CATEGORY_META[transaction.category];

    item.className = "transaction-item";
    item.innerHTML = `
      <div class="category-icon ${categoryMeta.className}" aria-hidden="true">
        ${categoryMeta.icon}
      </div>
      <div class="transaction-main">
        <h3>${escapeHtml(transaction.name)}</h3>
        <p>${transaction.category} · ${formatDate(transaction.createdAt)}</p>
      </div>
      <strong class="transaction-amount">${formatCurrency(transaction.amount)}</strong>
      <button
        class="delete-button"
        type="button"
        data-delete-id="${transaction.id}"
        aria-label="Delete ${escapeHtml(transaction.name)}"
        title="Delete transaction"
      >
        ×
      </button>
    `;

    fragment.appendChild(item);
  });

  transactionList.appendChild(fragment);
}

function renderSummary() {
  const total = getTotalSpending();
  const count = transactions.length;

  totalSpendingElement.textContent = formatCurrency(total);
  transactionCountElement.textContent = `${count} ${count === 1 ? "transaction" : "transactions"}`;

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

function renderBudgetProgress() {
  const total = getTotalSpending();
  const hasLimit = spendingLimit > 0;

  progressBarElement.classList.remove("is-warning", "is-over");

  if (!hasLimit) {
    progressBarElement.style.width = "0%";
    progressLabelElement.textContent = "No spending limit set";
    remainingBalanceElement.textContent = `${formatCurrency(0)} remaining`;
    return;
  }

  const percentage = Math.min((total / spendingLimit) * 100, 100);
  const remaining = Math.max(spendingLimit - total, 0);

  progressBarElement.style.width = `${percentage}%`;
  progressLabelElement.textContent = `${Math.round((total / spendingLimit) * 100)}% of limit used`;

  if (total > spendingLimit) {
    progressBarElement.classList.add("is-over");
    remainingBalanceElement.textContent = `${formatCurrency(total - spendingLimit)} over limit`;
  } else {
    if (percentage >= 80) {
      progressBarElement.classList.add("is-warning");
    }

    remainingBalanceElement.textContent = `${formatCurrency(remaining)} remaining`;
  }
}

function renderChart() {
  const categoryTotals = getCategoryTotals();
  const hasData = Object.values(categoryTotals).some((value) => value > 0);

  chartEmptyState.classList.toggle("is-hidden", hasData);
  chartCanvas.classList.toggle("is-hidden", !hasData);

  if (!hasData) {
    if (expenseChart) {
      expenseChart.destroy();
      expenseChart = null;
    }

    return;
  }

  const labels = Object.keys(categoryTotals);
  const values = Object.values(categoryTotals);
  const colors = labels.map((label) => CATEGORY_META[label].color);

  if (expenseChart) {
    expenseChart.data.labels = labels;
    expenseChart.data.datasets[0].data = values;
    expenseChart.update();
    return;
  }

  expenseChart = new Chart(chartCanvas, {
    type: "doughnut",
    data: {
      labels,
      datasets: [
        {
          data: values,
          backgroundColor: colors,
          borderWidth: 0,
          hoverOffset: 8,
        },
      ],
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
              .getPropertyValue("--text")
              .trim(),
            usePointStyle: true,
            padding: 18,
            font: {
              family: "Inter",
              size: 12,
            },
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

function openLimitForm() {
  limitForm.hidden = false;
  limitInput.value = spendingLimit || "";
  limitInput.focus();
}

function closeLimitForm() {
  limitForm.hidden = true;
  limitInput.value = spendingLimit || "";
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

function toggleTheme() {
  const currentTheme = document.documentElement.dataset.theme || "light";
  const nextTheme = currentTheme === "light" ? "dark" : "light";

  setTheme(nextTheme);
  localStorage.setItem(STORAGE_KEYS.theme, nextTheme);

  if (expenseChart) {
    expenseChart.destroy();
    expenseChart = null;
    renderChart();
  }
}

function applySavedTheme() {
  const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
  const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const initialTheme = savedTheme || (systemPrefersDark ? "dark" : "light");

  setTheme(initialTheme);
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const isDark = theme === "dark";

  themeIcon.textContent = isDark ? "☀" : "☾";
  themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
}

function getSortedTransactions() {
  const sortMode = sortSelect.value;
  const items = [...transactions];

  switch (sortMode) {
    case "highest":
      return items.sort((a, b) => b.amount - a.amount);
    case "lowest":
      return items.sort((a, b) => a.amount - b.amount);
    case "category":
      return items.sort((a, b) => a.category.localeCompare(b.category));
    case "newest":
    default:
      return items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
}

function getCategoryTotals() {
  return transactions.reduce(
    (totals, transaction) => {
      totals[transaction.category] += transaction.amount;
      return totals;
    },
    {
      Food: 0,
      Transport: 0,
      Fun: 0,
    }
  );
}

function getTotalSpending() {
  return transactions.reduce((sum, transaction) => sum + transaction.amount, 0);
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
}

function loadTransactions() {
  try {
    const storedTransactions = JSON.parse(
      localStorage.getItem(STORAGE_KEYS.transactions) || "[]"
    );

    if (!Array.isArray(storedTransactions)) {
      return [];
    }

    return storedTransactions.filter(isValidStoredTransaction);
  } catch (error) {
    console.warn("Unable to read stored transactions:", error);
    return [];
  }
}

function isValidStoredTransaction(transaction) {
  return (
    transaction &&
    typeof transaction.id === "string" &&
    typeof transaction.name === "string" &&
    Number.isFinite(transaction.amount) &&
    Object.hasOwn(CATEGORY_META, transaction.category) &&
    typeof transaction.createdAt === "string"
  );
}

function loadNumber(key) {
  const value = Number(localStorage.getItem(key));
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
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

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function showFieldError(input, errorElementId, message) {
  input.classList.add("is-invalid");
  input.setAttribute("aria-invalid", "true");
  document.querySelector(`#${errorElementId}`).textContent = message;
}

function clearFieldError(input, errorElementId) {
  input.classList.remove("is-invalid");
  input.removeAttribute("aria-invalid");
  document.querySelector(`#${errorElementId}`).textContent = "";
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

  toastTimer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2200);
}

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value;
  return div.innerHTML;
}
