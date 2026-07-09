# Requirements Document

## Introduction

Spendly is a mobile-friendly, client-side Expense & Budget Visualizer web application built with HTML, CSS, and Vanilla JavaScript. It allows users to record daily expenses, organise them by category, visualise spending distribution through an interactive chart, set a monthly spending limit, browse historical monthly summaries, and personalise the interface with custom categories and a dark/light theme. All data is persisted entirely in the browser via the Local Storage API — no backend or build step is required.

---

## Glossary

- **App**: The Spendly single-page web application running in the browser.
- **Transaction**: A single expense record containing an item name, a positive monetary amount (IDR), a category, and a creation timestamp.
- **Transaction_List**: The scrollable, ordered collection of Transaction entries rendered in the UI.
- **Balance_Display**: The running total of all Transaction amounts shown at the top of the dashboard.
- **Category**: A label attached to a Transaction; either one of the three built-in categories (Food, Transport, Fun) or a user-defined Custom_Category.
- **Built_In_Category**: One of the three pre-defined categories: Food, Transport, or Fun.
- **Custom_Category**: A user-created category with an auto-assigned colour and a first-letter icon.
- **Category_Chart**: The doughnut/pie chart rendered by Chart.js that shows spending distribution across all categories.
- **Spending_Limit**: An optional positive integer (IDR) the user sets to cap monthly expenditure.
- **Progress_Bar**: The horizontal bar that visualises how much of the Spending_Limit has been consumed.
- **Monthly_Summary**: The panel that displays aggregated statistics (total, count, top category, per-category bar breakdown) for a single calendar month.
- **Sort_Order**: The active ordering applied to the Transaction_List (newest, highest amount, lowest amount, or category).
- **Theme**: The active colour scheme of the App, either `light` or `dark`.
- **Local_Storage**: The browser's `localStorage` API used for all data persistence.
- **Toast**: The transient notification banner that appears briefly in the lower-right corner after a user action.
- **Validator**: The client-side logic that checks form inputs before a Transaction or category is created.

---

## Requirements

### Requirement 1: Transaction Input Form

**User Story:** As a user, I want to enter a new expense through a form, so that I can record daily spending quickly.

#### Acceptance Criteria

1. THE App SHALL display a form containing an Item Name text field (max 50 characters), an Amount numeric field (IDR, minimum 1), and a Category selector pre-populated with the three Built_In_Categories plus any existing Custom_Categories.
2. WHEN a user submits the form with a valid Item Name, a positive Amount, and a selected Category, THE App SHALL create a new Transaction and prepend it to the Transaction_List.
3. WHEN a form submission succeeds, THE App SHALL reset all form fields to their default empty state and return input focus to the Item Name field.
4. WHEN a user submits the form without an Item Name, THE Validator SHALL display an inline error message beneath the Item Name field and prevent the Transaction from being created.
5. WHEN a user submits the form with an Amount of zero or a non-positive number, THE Validator SHALL display an inline error message beneath the Amount field and prevent the Transaction from being created.
6. WHEN a user submits the form without selecting a Category, THE Validator SHALL display an inline error message beneath the Category selector and prevent the Transaction from being created.
7. WHEN a user corrects an invalid field after a failed submission, THE App SHALL clear the corresponding inline error message for that field immediately upon input change.

---

### Requirement 2: Transaction List Display

**User Story:** As a user, I want to see all my recorded expenses in a scrollable list, so that I can review my spending history at a glance.

#### Acceptance Criteria

1. THE App SHALL render each Transaction in the Transaction_List showing the item name, formatted amount (IDR), category label, and formatted creation date.
2. THE App SHALL display a category icon beside each Transaction using the colour associated with its Category.
3. WHEN the Transaction_List contains more entries than fit in the visible area, THE App SHALL make the Transaction_List scrollable without affecting the rest of the page layout.
4. WHEN the Transaction_List is empty, THE App SHALL display an empty-state message in place of the list.
5. WHEN a user selects a Sort_Order from the sort control, THE App SHALL immediately re-render the Transaction_List in the chosen order without reloading the page.
6. THE App SHALL persist the selected Sort_Order in Local_Storage so that the same Sort_Order is restored on the next page load.

---

### Requirement 3: Delete Transactions

**User Story:** As a user, I want to delete individual transactions or clear all transactions at once, so that I can correct mistakes and start fresh.

#### Acceptance Criteria

1. WHEN a user clicks the delete button on a Transaction entry, THE App SHALL remove that Transaction from the Transaction_List, update the Balance_Display, update the Category_Chart, and update the Monthly_Summary.
2. WHEN a user confirms the "Clear all" action, THE App SHALL remove all Transactions, reset the Balance_Display to zero, hide the Category_Chart, and display the empty-state message.
3. IF the Transaction_List is empty when the "Clear all" button is activated, THEN THE App SHALL display a Toast notification indicating there is nothing to clear and SHALL NOT modify any state.
4. WHEN a user activates the "Clear all" button and the Transaction_List is non-empty, THE App SHALL display a browser confirmation dialog before deleting any data.

---

### Requirement 4: Balance Display

**User Story:** As a user, I want to see my total spending balance at the top of the screen, so that I always know how much I have spent in total.

#### Acceptance Criteria

1. THE Balance_Display SHALL show the sum of all Transaction amounts, formatted as IDR currency, at all times.
2. WHEN a Transaction is added or deleted, THE Balance_Display SHALL update immediately to reflect the new total without requiring a page reload.
3. WHEN there are no Transactions, THE Balance_Display SHALL display a zero balance (Rp0).
4. THE App SHALL display a transaction count label immediately below the Balance_Display reflecting the current number of Transactions.

---

### Requirement 5: Category Distribution Chart

**User Story:** As a user, I want to see a visual breakdown of my spending by category, so that I can understand where my money is going.

#### Acceptance Criteria

1. THE App SHALL render a doughnut chart (via Chart.js) showing the proportional spending for each Category that has at least one Transaction.
2. WHEN a Transaction is added or deleted, THE Category_Chart SHALL update automatically to reflect the new spending distribution without requiring a page reload.
3. WHEN there are no Transactions, THE App SHALL hide the Category_Chart canvas and display a placeholder message instructing the user to add a transaction.
4. THE Category_Chart SHALL use the colour associated with each Category as defined in the category metadata (built-in or custom colour).
5. THE Category_Chart SHALL display a legend beneath the chart listing each Category with its associated colour indicator.

---

### Requirement 6: Spending Limit and Budget Progress

**User Story:** As a user, I want to set a monthly spending limit and see a progress bar, so that I can stay within my budget.

#### Acceptance Criteria

1. THE App SHALL display a "Spending Limit" summary card showing the current Spending_Limit value or "Not set" when no limit has been defined.
2. WHEN a user opens the limit form, enters a positive integer, and saves, THE App SHALL persist the Spending_Limit in Local_Storage and update all budget UI elements immediately.
3. WHEN a user saves a Spending_Limit of zero, THE App SHALL treat the limit as removed and update the card to display "Not set".
4. THE Progress_Bar SHALL display the percentage of total spending relative to the Spending_Limit when a limit is set.
5. WHEN the total spending reaches 80% or more of the Spending_Limit but does not exceed it, THE Progress_Bar SHALL apply the warning state (orange colour).
6. WHEN the total spending exceeds the Spending_Limit, THE Progress_Bar SHALL apply the danger state (red colour) and THE Spending_Limit card SHALL display the over-limit amount.
7. WHEN no Spending_Limit is set, THE Progress_Bar SHALL remain at zero width and THE App SHALL display "No spending limit set" as the progress label.
8. WHEN a Transaction is added or deleted, THE Progress_Bar and all budget-related labels SHALL update immediately.

---

### Requirement 7: Monthly Summary View

**User Story:** As a user, I want to browse spending summaries by month, so that I can track trends and compare expenses over time.

#### Acceptance Criteria

1. THE Monthly_Summary panel SHALL display the currently viewed calendar month in a "Month Year" label (e.g., "July 2025").
2. THE Monthly_Summary SHALL show the total amount spent, the transaction count, and the top-spending Category for the viewed month.
3. THE Monthly_Summary SHALL display a per-category bar breakdown showing each Category's amount, percentage of the month's total, and a colour indicator.
4. WHEN a user clicks the previous-month navigation button, THE App SHALL decrement the viewed month and re-render the Monthly_Summary for that month.
5. WHEN a user clicks the next-month navigation button and the viewed month is not the current calendar month, THE App SHALL increment the viewed month and re-render the Monthly_Summary.
6. WHEN the viewed month is the current calendar month or a future month, THE App SHALL disable the next-month navigation button.
7. WHEN there are no Transactions in the viewed month, THE App SHALL display an empty-state message within the Monthly_Summary panel.
8. WHEN a Transaction is added or deleted, THE Monthly_Summary SHALL re-render automatically to reflect the change for the currently viewed month.

---

### Requirement 8: Sort Transactions

**User Story:** As a user, I want to sort the transaction list, so that I can find and review expenses in the order that is most useful to me.

#### Acceptance Criteria

1. THE App SHALL provide a sort control offering four Sort_Order options: Newest first, Highest amount, Lowest amount, and Category (alphabetical).
2. WHEN a user changes the Sort_Order, THE Transaction_List SHALL re-render immediately in the selected order.
3. WHEN sorted by "Category", THE App SHALL sort Transactions alphabetically by their Category label using locale-aware string comparison.
4. THE App SHALL persist the active Sort_Order in Local_Storage and restore it on the next page load.

---

### Requirement 9: Custom Categories

**User Story:** As a user, I want to create and delete my own spending categories, so that I can track expenses that do not fit the default labels.

#### Acceptance Criteria

1. THE App SHALL provide a "Manage custom categories" panel containing an input field and an "Add" button for creating new Custom_Categories.
2. WHEN a user enters a unique category name (case-insensitive) and confirms, THE App SHALL create a Custom_Category with an auto-assigned colour from the predefined palette and a first-letter icon, persist it in Local_Storage, and make it immediately available in the Category selector.
3. IF a user attempts to create a Custom_Category whose name (case-insensitive) matches an existing Built_In_Category or Custom_Category, THEN THE App SHALL display a Toast notification and SHALL NOT create a duplicate.
4. IF a user attempts to create a Custom_Category with an empty name, THEN THE App SHALL display a Toast notification and SHALL NOT create any category.
5. WHEN a user deletes a Custom_Category that has no associated Transactions, THE App SHALL remove it from the category list, the Category selector, Local_Storage, and the Category_Chart.
6. IF a user attempts to delete a Custom_Category that is referenced by one or more existing Transactions, THEN THE App SHALL display a Toast notification and SHALL NOT delete the category.
7. THE App SHALL persist the complete list of Custom_Categories in Local_Storage and restore them on every page load.
8. WHEN a user selects "＋ Add custom category…" from the Category selector during transaction entry, THE App SHALL reveal an inline text field for entering the new category name without navigating away from the form.

---

### Requirement 10: Dark/Light Mode Toggle

**User Story:** As a user, I want to switch between dark and light modes, so that I can use the app comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE App SHALL display a theme toggle button in the header that switches between dark and light modes when activated.
2. WHEN a user activates the theme toggle, THE App SHALL apply the new Theme immediately to all UI elements via a `data-theme` attribute on the root element.
3. WHEN a user activates the theme toggle, THE App SHALL persist the selected Theme in Local_Storage.
4. WHEN the App loads and a persisted Theme exists in Local_Storage, THE App SHALL apply that Theme before rendering any UI.
5. WHEN the App loads and no persisted Theme exists, THE App SHALL apply the Theme that matches the operating system's `prefers-color-scheme` media query.
6. WHEN the Theme changes, THE App SHALL update the theme toggle icon and aria-label to reflect the current mode (moon icon for light mode; sun icon for dark mode).
7. WHEN the Theme changes, THE App SHALL re-render the Category_Chart so that the legend text colour updates to match the new Theme.

---

### Requirement 11: Data Persistence

**User Story:** As a user, I want my expenses, categories, limit, and preferences to survive a page refresh, so that I never lose my data unexpectedly.

#### Acceptance Criteria

1. THE App SHALL persist all Transactions in Local_Storage immediately after each add or delete operation.
2. THE App SHALL persist the Spending_Limit in Local_Storage immediately after it is saved or removed.
3. THE App SHALL persist all Custom_Categories in Local_Storage immediately after each add or delete operation.
4. THE App SHALL persist the active Sort_Order in Local_Storage immediately after it changes.
5. THE App SHALL persist the active Theme in Local_Storage immediately after it changes.
6. WHEN the App initialises, THE App SHALL load all persisted data (Transactions, Spending_Limit, Custom_Categories, Sort_Order, Theme) from Local_Storage before rendering the UI.
7. IF Local_Storage contains malformed or invalid data for Transactions or Custom_Categories, THEN THE App SHALL silently discard the corrupt data and initialise with an empty collection without throwing a runtime error.

---

### Requirement 12: Toast Notifications

**User Story:** As a user, I want brief confirmations after my actions, so that I know the app has processed my request correctly.

#### Acceptance Criteria

1. WHEN a Transaction is added successfully, THE App SHALL display a Toast with a success message.
2. WHEN a Transaction is deleted, THE App SHALL display a Toast with a confirmation message.
3. WHEN all Transactions are cleared, THE App SHALL display a Toast with a confirmation message.
4. WHEN a Custom_Category is added, THE App SHALL display a Toast confirming the category name.
5. WHEN a Custom_Category is deleted, THE App SHALL display a Toast confirming the category name.
6. WHEN a user action is blocked due to a validation error (duplicate category, category in use, etc.), THE App SHALL display a Toast describing the reason.
7. THE Toast SHALL be visible for approximately 2.4 seconds and then disappear automatically.
8. WHEN a second Toast is triggered before the first has disappeared, THE App SHALL replace the first Toast immediately with the new message.

---

### Requirement 13: Technical Constraints

**User Story:** As a developer, I want the codebase to follow the defined technical constraints, so that the project remains maintainable and dependency-free.

#### Acceptance Criteria

1. THE App SHALL be implemented using only HTML, CSS, and Vanilla JavaScript with no frontend frameworks or build tools.
2. THE App SHALL use exactly one CSS file located at `css/style.css` and exactly one JavaScript file located at `js/script.js`.
3. THE App SHALL use Chart.js (loaded from CDN) as the only permitted third-party library.
4. THE App SHALL function correctly in modern browsers: Chrome, Firefox, Edge, and Safari (current stable releases).
5. THE App SHALL use the browser Local_Storage API for all data persistence with no backend server or database.

---

### Requirement 14: Responsive Design and Accessibility

**User Story:** As a user on a mobile device, I want the layout to adapt to my screen size and remain accessible, so that I can comfortably use the app on any device.

#### Acceptance Criteria

1. THE App SHALL use a mobile-first responsive layout that adapts from a single-column stack on small screens to a multi-column grid on wider viewports.
2. THE App SHALL apply a minimum body width of 320px to support small mobile screens without horizontal scrolling.
3. WHILE the `prefers-reduced-motion` media query is active, THE App SHALL disable or shorten all CSS transitions and animations.
4. THE App SHALL provide visible focus indicators on all interactive elements (buttons, inputs, selects) for keyboard navigation.
5. THE App SHALL include descriptive `aria-label` attributes on icon-only buttons and the chart canvas to support screen readers.
6. THE App SHALL use semantic HTML elements (`<header>`, `<main>`, `<section>`, `<article>`, `<footer>`) to communicate document structure.
