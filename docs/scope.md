# Sprint Zero — Scope

## Reference

- **Company URL:** https://actualbudget.com
- **Repo URL:** https://github.com/actualbudget/actual

## Build configuration

- **Project type:** web-app
- **Stack profile:** python-react
- **Data layer:** local

A React+Vite UI talking to a FastAPI backend, with data and auth stored locally in SQLite (no external account needed).

## Build level

**MVP**

Real signup/login and real persisted data, with the one core budgeting loop working end-to-end; no polish beyond that.

## Core loop

A signed-in user creates an account, adds a transaction assigned to a budget category, and sees that month's budget update (budgeted, spent, and available per category). IT also sets a monthly amount for each category

## Excludes

- Bank sync and file import (OFX, QIF, CSV)
- Multi-currency
- Reports and charts
- Sharing and multi-user budgets
- End-to-end encryption
- The self-hosting sync server
- Scheduled and recurring transactions
- Rules engine
- Split transactions
- Transfers between accounts
- Goals and templates
- Rolling budgets over across months, beyond showing the current month
- Mobile app
- Anything else beyond the core loop above


## Assumptions made during scoping

- [ASSUMED] Project type is `web-app`; the user picked the `python-react` stack and did not name a project type, so the default applies.
