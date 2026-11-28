# Reference brief — Actual Budget

**Company URL:** https://actualbudget.com (redirects to https://actualbudget.org)
**Repo URL:** https://github.com/actualbudget/actual
**Language(s):** TypeScript (Node.js core, React web/desktop UI, Electron wrapper), SQLite storage

---

## What it does

Actual Budget is a free, open-source, local-first personal finance app built around envelope (zero-based) budgeting. You give every dollar you actually have a job by assigning it to a category, record what you spend against those categories, and the app shows how much remains in each "envelope" for the month. It is aimed at privacy-minded households who want YNAB-style budgeting without handing their financial data to a third party. Data lives on the user's own device and syncs optionally through a server the user runs or rents.

## Core user flow

1. The user creates a budget file and adds one or more accounts (checking, savings, credit card), each with a starting balance. On-budget account balances feed the money available to budget.
2. The user sets up category groups and categories (for example Bills: Rent, Utilities; Everyday: Groceries, Dining out). The income category receives paychecks.
3. On the monthly budget screen, the user assigns money to each category until "To Budget" reaches zero.
4. As money is spent, the user records transactions in an account register (date, payee, category, amount, notes) or imports them from a bank file or bank sync.
5. The budget screen updates live. Each category shows Budgeted, Spent (activity), and Balance (available). Overspent categories turn red, and the user moves money between categories to cover them.
6. At month end, leftover category balances roll forward and overspending reduces next month's To Budget. The user then starts the next month's budget.

## How it works (high level)

- The core engine (`loot-core`) runs entirely on the client and stores the whole budget in a local SQLite database file. The UI talks to this engine, not to a remote API.
- Budget numbers are computed by a reactive "spreadsheet" layer. Cells such as category budgeted, spent, and balance per month are formulas that recompute when transactions or budget amounts change.
- Multi-device sync uses CRDT messages (`messages_crdt` table) pushed to an optional self-hosted `sync-server`. The server only relays encrypted change messages, and end-to-end encryption is optional.
- The same core is packaged three ways: a web app, an Electron desktop app, and a mobile-friendly client. A public `api` package lets scripts read and write a budget.

## Feature inventory

| Feature | What it does |
|---------|--------------|
| Accounts | Create checking, savings, credit card, and other accounts with a starting balance and a running balance |
| On-budget vs off-budget accounts | Off-budget accounts (investments, mortgage, house) are tracked for net worth but excluded from the budget |
| Close / reopen accounts | Hide accounts no longer in use while keeping their history |
| Transaction register | Per-account spreadsheet-style list of transactions with date, payee, category, notes, and amount (inflow/outflow) |
| Manual transaction entry | Add, edit, and delete transactions inline |
| Split transactions | One transaction divided across several categories |
| Transfers | Move money between two accounts as a linked pair of transactions |
| Cleared / reconciled status | Mark transactions as cleared and reconcile an account against a bank statement balance |
| File import | Import OFX, QFX, QIF, CSV, and CAMT.053 bank exports |
| Bank sync | Automatic transaction download through GoCardless (EU/UK), SimpleFIN (US/Canada), and Pluggy |
| Payees | Managed payee list, with merging and renaming |
| Categories and category groups | User-defined categories organised into groups, with a dedicated income group |
| Envelope (zero-based) budget | Monthly budget grid showing Budgeted, Spent, and Balance per category, plus a To Budget figure |
| Move money / cover overspending | Transfer budgeted amounts between categories |
| Rollover and carryover | Leftover balances carry into next month; overspending reduces next month's To Budget, or rolls over per category if chosen |
| Hold for next month | Set aside part of this month's income for next month's budget |
| Tracking budget mode | An alternative budget style that compares spending to plans without envelope rules |
| Budget templates / goals | Template notes that auto-fill monthly budget amounts (budget automation) |
| Rules | Conditions and actions that auto-categorize or rename transactions on import; rules are auto-learned from user edits |
| Schedules | Recurring and upcoming transactions (bills, paychecks), with auto-detection of recurring patterns |
| Reports and dashboards | Net worth, cash flow, spending by category, custom reports, and a configurable dashboard |
| Balance forecast | Experimental report that projects future balances from schedules |
| Filters and search | Filter transactions by payee, category, date, amount, notes, and more |
| Notes and tags | Free-text notes on accounts, categories, and months, plus tags on transactions |
| Undo / redo | Full undo history across edits |
| Multi-device sync | CRDT-based sync through a self-hosted sync server |
| End-to-end encryption | Optional password-based encryption of synced data |
| Multiple budget files | Create, switch between, and import/export separate budget files |
| Migration importers | Import from YNAB 4, nYNAB, and other apps |
| Multi-user / OpenID login | Server-side user management and OpenID sign-in for shared servers |
| Themes | Light, dark, and midnight themes |
| Desktop and mobile apps | Electron desktop app and a mobile-optimised client |
| Scripting API and CLI | `@actual-app/api` and a CLI for automation |
| Plugins service | Extension point for community plugins |

## Data model (if repo provided)

- **Account** — name, type, on-budget or off-budget flag, closed flag. Balance is derived from its transactions, not stored.
- **Transaction** — belongs to one account and optionally one category. It has date, amount (an integer in cents; negative means outflow), payee, notes, and cleared flag. Parent/child flags support splits, and a `transferred_id` links transfer pairs.
- **Category group** — named group with an income flag and sort order.
- **Category** — belongs to one category group, with a name, income flag, and sort order.
- **Monthly budget entry** (`zero_budgets`) — one row per (month, category) holding the amount budgeted and a carryover flag.
- **Payee** — name, optionally linked to a transfer account.
- **Rule** — ordered conditions plus actions applied to incoming transactions.
- **Schedule** — recurrence pattern linked to a rule that creates future transactions.
- **Relationships:** an account has many transactions; a category group has many categories; a category has many transactions and has one budget entry per month. Month figures (spent, balance, To Budget) are computed, not stored.
- All rows use string IDs and a `tombstone` soft-delete flag to support CRDT sync.

## Key files and folders (if repo provided)

| Path | What it does |
|------|--------------|
| `packages/loot-core/` | The core engine: database, budget math, sync, rules, schedules, importers |
| `packages/loot-core/src/server/sql/init.sql` | Base SQLite schema (accounts, transactions, categories, category groups, CRDT tables) |
| `packages/loot-core/src/server/budget/` | Envelope budget calculations and monthly rollover logic |
| `packages/loot-core/src/server/transactions/` | Transaction create/update/delete, splits, and transfers |
| `packages/loot-core/src/server/accounts/` | Account management and bank sync |
| `packages/loot-core/src/server/rules/` and `schedules/` | Rules engine and recurring schedules |
| `packages/loot-core/src/server/spreadsheet/` | Reactive cell engine that computes budget figures |
| `packages/desktop-client/` | React UI for web and desktop (budget grid, account register, reports) |
| `packages/sync-server/` | Optional self-hosted server that relays sync messages and handles login |
| `packages/crdt/` | CRDT primitives used for conflict-free multi-device sync |
| `packages/api/` and `packages/cli/` | Public scripting API and command-line tool |
| `PRODUCT.md` / `DESIGN.md` | Product principles and design language ("the numbers are the interface") |

## Who it's for

The person setting it up is a privacy-minded individual or household finance lead, often a self-hoster or a YNAB migrant, who installs the app or rents a small server. The end user is the same person or their family, who check in daily or weekly to categorize transactions, adjust envelopes, and review spending.

## Things worth flagging

- **The budget math is the product.** The hard part is not CRUD but the monthly figures: Budgeted, Spent, and Balance per category, plus To Budget with rollover from prior months. A simplified rebuild should compute these on the server from transactions and budget entries, rather than reproduce Actual's spreadsheet engine.
- **Local-first sync is heavy and cuttable.** CRDT sync, the sync server, and end-to-end encryption make up much of the codebase's complexity. Our build replaces all of this with a normal client-server app on a local SQLite file.
- **Money is stored as integer cents.** Actual stores amounts as integers, with negatives as outflows, to avoid floating-point errors. Our build should do the same.
- **Bank sync depends on third-party providers** (GoCardless, SimpleFIN, Pluggy) that need accounts and keys. It is a natural cut for an MVP, and manual entry covers the core loop.
- **No AI / LLM integration** is present in the product. Categorization automation comes from rules learned from the user's own edits, not from models.
