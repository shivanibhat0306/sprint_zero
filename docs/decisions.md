# Decisions

_Sprint Zero build compared to Actual Budget. Level: MVP._

## Why this document exists

We built Mini Actual, a small web version of Actual Budget's envelope-budgeting idea. A user signs up, adds an account, records transactions against categories, and sees each category's budgeted, spent, and available amounts for the month. Actual is a mature product with sync, bank connections, rules, schedules, and reports. This document lists what we left out or simplified and why. Every cut keeps the build focused on the one core loop from the scope: add a transaction to a category and watch the monthly budget update correctly.

## Scope decisions

### Local-first sync replaced by a normal web app

- **Reference does:** Runs the whole budget engine on the user's device and syncs changes between devices through a self-hosted server using conflict-free merge messages.
- **We chose to:** Run a standard web app where the browser talks to one server that owns the data.
- **Reason:** Sync is the most complex part of Actual and is not needed to prove the core loop at MVP level.

### No end-to-end encryption

- **Reference does:** Offers optional password-based encryption of synced data.
- **We chose to:** Not encrypt budget data beyond storing passwords securely.
- **Reason:** There is no sync to encrypt in this build, and it adds nothing to the core loop.

### Manual entry only, no bank sync or file import

- **Reference does:** Downloads transactions through GoCardless, SimpleFIN, and Pluggy, and imports OFX, QFX, QIF, CSV, and CAMT files.
- **We chose to:** Have users type transactions in by hand.
- **Reason:** Bank sync needs third-party accounts and keys, and import parsing is a large feature of its own. Manual entry fully exercises the core loop.

### No split transactions

- **Reference does:** Lets one transaction be divided across several categories.
- **We chose to:** Give each transaction exactly one category.
- **Reason:** Splits complicate both entry and budget math, and the core loop works with one category per transaction.

### No transfers between accounts

- **Reference does:** Records a transfer as a linked pair of transactions that don't count as spending.
- **We chose to:** Leave transfers out.
- **Reason:** The core loop is about spending against categories. Transfers are a refinement for multi-account users.

### No cleared status or reconciliation

- **Reference does:** Tracks cleared transactions and reconciles accounts against bank statements.
- **We chose to:** Treat every transaction as simply recorded.
- **Reason:** Reconciliation matters for long-term accuracy, not for demonstrating the MVP loop.

### On-budget accounts only, create-only

- **Reference does:** Supports off-budget tracking accounts, plus closing and reopening accounts.
- **We chose to:** Make every account on-budget and only support creating them.
- **Reason:** Off-budget accounts and lifecycle management don't affect the core budgeting loop.

### Payee is free text

- **Reference does:** Maintains a managed payee list with merging and renaming.
- **We chose to:** Store payee as a plain text field on each transaction.
- **Reason:** A payee list is a convenience feature. Free text covers the core loop.

### One budgeting style, simplified rollover

- **Reference does:** Offers envelope and tracking budget modes. Overspending is deducted from next month's To Budget by default, with optional per-category rollover and a "hold for next month" option.
- **We chose to:** Offer envelope budgeting only, where a category's available amount always carries forward month to month (including negative balances), with no hold option.
- **Reason:** One clear, predictable formula is easier to build and verify at MVP level. It still shows the key idea that leftover money stays in its envelope.

### No budget templates or goals

- **Reference does:** Auto-fills monthly budget amounts from template notes.
- **We chose to:** Have users enter budget amounts by hand.
- **Reason:** Automation is a power feature on top of the core loop, not part of it.

### No rules

- **Reference does:** Auto-categorizes and renames transactions with rules it learns from user edits.
- **We chose to:** Have users choose the category for each transaction.
- **Reason:** Rules mainly speed up imports, which are already cut.

### No schedules

- **Reference does:** Tracks recurring bills and paychecks and detects recurring patterns.
- **We chose to:** Leave scheduling out.
- **Reason:** Scheduling looks ahead, while the core loop is about recording and budgeting actual money.

### No reports, dashboards, or forecasts

- **Reference does:** Provides net worth, cash flow, spending, and custom reports, plus a dashboard and an experimental balance forecast.
- **We chose to:** Let the monthly budget page be the only summary view.
- **Reason:** Reports are lagging-value features. The budget page already shows the numbers the core loop needs.

### No filters, search, notes, or tags

- **Reference does:** Offers rich transaction filtering, notes on accounts, categories, and months, and tags.
- **We chose to:** Offer a simple per-account list, newest first, with an optional notes field on each transaction.
- **Reason:** At MVP data volumes a list is enough to review activity.

### No undo/redo

- **Reference does:** Keeps a full undo history.
- **We chose to:** Rely on editing or deleting a transaction to fix mistakes.
- **Reason:** Undo is a polish feature above MVP level.

### One budget per user

- **Reference does:** Supports multiple budget files, plus import/export and migration from YNAB and other apps.
- **We chose to:** Give each user exactly one budget, with no import or export.
- **Reason:** The core loop needs one budget, and migration is a growth feature.

### No shared-server user management

- **Reference does:** Supports multiple users on one server with OpenID sign-in.
- **We chose to:** Support email and password accounts, each with private data, and no sharing.
- **Reason:** Sharing and single sign-on go beyond what the MVP loop needs.

### Web only, single theme

- **Reference does:** Ships desktop (Electron) and mobile clients, light, dark, and midnight themes, a scripting API, a CLI, and plugins.
- **We chose to:** Ship one web app with one light theme.
- **Reason:** Extra surfaces and themes multiply the work without changing the core loop.

## Technical decisions

### Stack: python-react with local data

- **We chose:** A React (Vite) frontend, a FastAPI (Python) backend, and a local SQLite database with self-issued login tokens (JWT).
- **Reason:** The user picked the python-react profile at scoping. The local data layer means the demo runs right after cloning, with no external account, keys, or `.env`. Sprint Zero ships from a small catalog of profiles so the build stays predictable.

### Project type: web-app

- **We chose:** A browser UI plus an API.
- **Reason:** Budgeting is a visual, screen-driven workflow, and the core loop is a screen flow.

### Money stored as whole cents

- **We chose:** Store every amount as an integer number of cents, with outflows negative and inflows positive, and format to dollars only in the UI.
- **Reason:** This matches Actual and avoids rounding errors that would break trust in the numbers.

### Budget figures computed on the server

- **We chose:** Compute budgeted, spent, available, and To Budget on the server each time a month is requested, from stored transactions and budget amounts.
- **Reason:** One source of truth keeps the numbers consistent and lets QA check them against known values. Actual's reactive spreadsheet engine is unnecessary at this data volume.

### Starter categories created at signup

- **We chose:** Create a starter set of category groups, categories, and an Income category for each new user.
- **Reason:** A user can start budgeting immediately, which supports the "budget in under 3 minutes" goal. It also means the MVP needs no category-management screens to make the core loop work.

### Testing: Playwright via MCP

- **We chose:** Playwright, driven by the QA sub-agent through the Playwright MCP, plus HTTP integration tests against the API.
- **Reason:** Browser-driven tests catch the real user journey, including signup, login, logout, and protected pages. MCP lets the agent drive the browser without hand-wiring a test framework. API tests check the budget math with exact numbers.

### Build level: MVP

- **We chose:** MVP.
- **Reason:** The goal is to show that envelope budgeting genuinely works end-to-end, with real logins and persisted data. Prod-level error handling and polish are not needed for that.

## What we'd add next

1. **Transfers between accounts.** Most households have checking plus a credit card, and without transfers the account balances drift from reality. This takes a moderate amount of work.
2. **CSV file import.** Removing manual typing is the biggest day-to-day time saver, and CSV is the simplest format to support.
3. **Actual's overspending behaviour and "hold for next month".** This brings the budget math in line with the reference for users migrating from Actual or YNAB.
4. **Simple payee rules.** Auto-categorize by payee name once import exists.
5. **A spending-by-category report.** It is the first report most users ask for, and it can reuse the budget math already built.

## Build-time decisions

- **Plain CSS, no UI framework.** The frontend uses one hand-written stylesheet instead of Tailwind or a component library, which keeps dependencies small and the screens calm and readable.
- **Log out returns to the login page,** as Story 4 requires. The public landing page at `/` stays reachable when signed in.
- **Add-transaction form checks fields before sending,** showing the contract's own messages ("Payee is required", "Amount is required", "Category is required"). Every server error is still shown word for word.
- **Error wording the contract left open** was filled in by the backend: "Starting balance must be a whole number of cents", "Starting date must be YYYY-MM-DD", "Request body must be a JSON object", and "Request body must be valid JSON".
- **Demo seed** rebuilds only the demo user (priya.raman@example.com) on each run. It creates three accounts, including a credit card with a negative starting balance, plus budget amounts and realistic transactions for this month and last month.
