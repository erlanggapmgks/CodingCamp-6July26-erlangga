# Spendly — Expense & Budget Visualizer

Spendly is a mobile-friendly expense tracker created with HTML, CSS, and Vanilla JavaScript.

## Features

### Required MVP

- Add transactions with item name, amount, and category
- Validate all required fields
- Display a scrollable transaction list
- Delete individual transactions
- Automatically calculate total spending
- Display a live pie/doughnut chart by category
- Store all data in browser Local Storage
- Responsive mobile-friendly layout

### Optional Challenges Included

1. Sort transactions by newest, amount, or category
2. Highlight spending when it approaches or exceeds a set limit
3. Dark/light mode toggle

## Technology

- HTML
- CSS
- Vanilla JavaScript
- Local Storage API
- Chart.js through CDN

## Folder Structure

```text
expense-budget-visualizer/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── script.js
└── README.md
```

## Run Locally

You can open `index.html` directly in a modern browser.

For a more reliable local development setup, use the VS Code Live Server extension:

1. Open the project folder in VS Code.
2. Right-click `index.html`.
3. Select **Open with Live Server**.

## GitHub Desktop

1. Open GitHub Desktop.
2. Choose **File → Add Local Repository**.
3. Select this project folder.
4. Create an initial commit.
5. Click **Publish repository**.
6. Push future changes after committing them.

## Deploy with GitHub Pages

1. Open the repository on GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select the `main` branch and `/ (root)` folder.
5. Save the settings.
6. Wait until GitHub displays the public website URL.

## Notes

- No backend is required.
- Data is stored only in the browser being used.
- Clearing browser storage will remove saved transactions.
- Internet access is needed for the Google Font and Chart.js CDN.
