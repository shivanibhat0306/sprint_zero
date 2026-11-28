# User stories

_Level: MVP. Expanded from `docs/prd.md`._

Screen map used throughout: `/signup`, `/login`, `/budget` (the signed-in home, showing the current month by default), `/accounts` (account list), and `/accounts/:id` (one account's transactions). A top navigation bar on every signed-in page shows links "Budget" and "Accounts", the signed-in email, and a "Log out" button. Money is shown as dollars with two decimals (for example `$1,400.00`, or `-$86.40` for outflows).

## Must-have

### Story 1 — Sign up

**Story:** As a new user, I want to sign up with email and password so that I can access the product.

**Acceptance criteria:**

- Given I am on `/signup`, when I enter a new email, a password of at least 8 characters, and click "Sign up", then a session is created and I am taken to `/budget`.
- Given I am on `/signup`, when I enter an email that is already registered and click "Sign up", then I stay on `/signup` and see the message "Email already in use".
- Given I am on `/signup`, when I enter a password shorter than 8 characters and click "Sign up", then I stay on `/signup` and see the message "Password must be at least 8 characters".
- Given I am on `/signup`, when I click the "Log in" link, then I am taken to `/login`.

**Priority:** Must-have
**Effort:** Small

### Story 2 — Log in

**Story:** As a returning user, I want to log in so that I can see my own data.

**Acceptance criteria:**

- Given I have an account and am on `/login`, when I enter my email and password and click "Log in", then I am taken to `/budget` and see my email in the top navigation bar.
- Given I am on `/login`, when I enter a wrong password and click "Log in", then I stay on `/login` and see the message "Invalid email or password".
- Given I am on `/login`, when I click the "Sign up" link, then I am taken to `/signup`.

**Priority:** Must-have
**Effort:** Small

### Story 3 — Session persists across reload

**Story:** As a signed-in user, I want my session to persist across reloads so that I don't have to log in every time.

**Acceptance criteria:**

- Given I am signed in and on `/budget`, when I reload the page, then I remain on `/budget`, my email is still shown in the navigation bar, and my budget data loads.
- Given I am signed in, when I close the tab and open `/accounts` in a new tab, then I see my account list without being asked to log in.
- Given I am signed in, when I visit `/login` or `/signup`, then I am redirected to `/budget`.

**Priority:** Must-have
**Effort:** Small

### Story 4 — Log out

**Story:** As a signed-in user, I want to log out so that my session ends.

**Acceptance criteria:**

- Given I am signed in, when I click "Log out" in the navigation bar, then I am taken to `/login` and the navigation bar no longer shows my email.
- Given I have logged out, when I visit `/budget`, `/accounts`, or `/accounts/:id` directly, then I am redirected to `/login`.
- Given there is no valid session, when any request is made to a protected API endpoint, then the server responds with an unauthorized error and returns no data.

**Priority:** Must-have
**Effort:** Small

### Story 5 — Starter categories

**Story:** As a new user, I want a sensible set of starter categories created for me so that I can start budgeting immediately.

**Acceptance criteria:**

- Given I have just signed up, when `/budget` loads, then I see these groups and categories in this order: **Bills** (Rent, Utilities, Phone & internet), **Everyday** (Groceries, Dining out, Transportation, Entertainment), **Savings goals** (Emergency fund, Vacation). Every category shows `$0.00` budgeted, spent, and available.
- Given I have just signed up, when I open the category dropdown in the add-transaction form, then I see every starter category plus "Income".
- Given two different users sign up, when each views `/budget`, then each sees only their own copy of the categories.

**Priority:** Must-have
**Effort:** Small

### Story 6 — Add an account

**Story:** As a signed-in user, I want to add an account with a name and starting balance so that the money I have is available to budget.

**Acceptance criteria:**

- Given I am on `/accounts`, when I click "Add account", enter "Chase Checking" as the name and `3200.00` as the starting balance, and click "Save", then "Chase Checking" appears in the account list with balance `$3,200.00`.
- Given I just added that account, when I open `/budget` for the current month, then "To Budget" has increased by `$3,200.00`.
- Given I am adding an account, when I leave the name empty and click "Save", then no account is created and I see the message "Name is required".
- Given I added an account, when I reload `/accounts`, then the account is still listed with the same balance.

**Priority:** Must-have
**Effort:** Small

### Story 7 — List accounts

**Story:** As a signed-in user, I want to see a list of my accounts with their current balances so that I know where my money is.

**Acceptance criteria:**

- Given I have accounts, when I open `/accounts`, then each account is listed by name with its current balance, which equals its starting balance plus the sum of its transactions.
- Given I have no accounts, when I open `/accounts`, then I see the text "No accounts yet" and an "Add account" button.
- Given I click an account name, then I am taken to `/accounts/:id` for that account.
- Given another user has accounts, when I open `/accounts`, then none of their accounts are shown.

**Priority:** Must-have
**Effort:** Small

### Story 8 — Add a transaction

**Story:** As a signed-in user, I want to add a transaction to an account with a date, payee, category, amount, and optional notes so that my spending and income are recorded.

**Acceptance criteria:**

- Given I am on `/accounts/:id` for "Chase Checking" (balance `$3,200.00`), when I click "Add transaction", leave the date as today, enter payee "Whole Foods", choose category "Groceries", choose type "Outflow", enter amount `86.40`, and click "Save", then the transaction appears at the top of the list showing `-$86.40` and the account balance shows `$3,113.60`.
- Given I added that transaction, when I open `/budget` for the current month, then Groceries "Spent" shows `$86.40` and Groceries "Available" has decreased by `$86.40`.
- Given I add an "Inflow" transaction of `2500.00` with category "Income" and payee "Acme Corp Payroll", when I open `/budget` for that month, then "To Budget" has increased by `$2,500.00`.
- Given I am adding a transaction, when I leave payee empty or amount empty or zero and click "Save", then no transaction is created and I see a message naming the missing field.
- Given I added a transaction, when I reload the page, then it is still listed and the balance is unchanged.

**Priority:** Must-have
**Effort:** Medium

### Story 9 — View an account's transactions

**Story:** As a signed-in user, I want to see an account's transactions, newest first, so that I can review what happened.

**Acceptance criteria:**

- Given an account has transactions, when I open `/accounts/:id`, then I see a table with columns Date, Payee, Category, Notes, and Amount, sorted by date with the newest first.
- Given a transaction is an outflow, then its amount is shown as negative (for example `-$86.40`); inflows are shown as positive.
- Given the account has no transactions, then I see the text "No transactions yet".
- Given I open `/accounts/:id` for an account that belongs to another user, then I see "Account not found" and none of its data.

**Priority:** Must-have
**Effort:** Small

### Story 10 — Set a budget amount

**Story:** As a signed-in user, I want to set how much I budget for each category in a month so that every dollar has a job.

**Acceptance criteria:**

- Given I am on `/budget` for the current month, when I click the Budgeted cell for Groceries, type `400`, and press Enter (or click away), then the cell shows `$400.00`, Groceries "Available" increases by `$400.00`, and "To Budget" decreases by `$400.00`.
- Given I set Groceries to `$400.00`, when I reload `/budget`, then Groceries still shows `$400.00` budgeted.
- Given Groceries is `$400.00`, when I change it to `350` and press Enter, then budgeted shows `$350.00` and To Budget increases by `$50.00` compared with before.
- Given I type something that isn't a number, when I press Enter, then the value is not saved and the cell returns to its previous amount.

**Priority:** Must-have
**Effort:** Medium

### Story 11 — View the monthly budget

**Story:** As a signed-in user, I want to see each category's budgeted, spent, and available amounts for a month, plus my To Budget total, so that I know how much I can still spend.

**Acceptance criteria:**

- Given I am on `/budget`, then I see the month name and year as a heading (for example "November 2026"), a "To Budget" amount, and a table grouped by category group with columns Category, Budgeted, Spent, and Available.
- Given Groceries has `$400.00` budgeted this month and transactions totalling `$86.40` of outflow, then Groceries shows Budgeted `$400.00`, Spent `$86.40`, Available `$313.60`.
- Given I have $3,200.00 in starting balances, $2,500.00 of Income this month, and $4,000.00 budgeted in total this month (with nothing in earlier months), then To Budget shows `$1,700.00`.
- Given each category group heading, then it shows the group's totals for Budgeted, Spent, and Available.

**Priority:** Must-have
**Effort:** Medium

## Should-have

### Story 12 — Move between months

**Story:** As a signed-in user, I want to move between months on the budget page so that I can plan ahead and look back.

**Acceptance criteria:**

- Given I am on `/budget` showing November 2026, when I click "Next month", then the heading shows "December 2026", the URL is `/budget?month=2026-12`, and the figures are for December.
- Given I am on December 2026, when I click "Previous month", then the heading shows "November 2026".
- Given Groceries had `$313.60` available at the end of November, when I view December with nothing budgeted or spent in December, then Groceries shows Budgeted `$0.00`, Spent `$0.00`, Available `$313.60`.

**Priority:** Should-have
**Effort:** Small

### Story 13 — Edit or delete a transaction

**Story:** As a signed-in user, I want to edit or delete a transaction so that I can fix mistakes.

**Acceptance criteria:**

- Given a transaction row on `/accounts/:id`, when I click its "Edit" button, change the amount to `90.00`, and click "Save", then the row shows `-$90.00` and the account balance and budget figures update.
- Given a transaction row, when I click "Delete" and confirm, then the row disappears and the account balance and budget figures no longer include it.

**Priority:** Should-have
**Effort:** Small

### Story 14 — Manage categories

**Story:** As a signed-in user, I want to add, rename, or delete a category so that the budget matches my life.

**Acceptance criteria:**

- Given I am on `/budget`, when I click "Add category" under the Everyday group, type "Pets", and press Enter, then "Pets" appears in the Everyday group with `$0.00` in each column.
- Given a category, when I choose "Rename", type a new name, and press Enter, then the new name appears in the budget and the transaction category dropdown.
- Given a category with no transactions, when I choose "Delete" and confirm, then it disappears from the budget.
- Given a category that has transactions, when I try to delete it, then I see "Category has transactions and cannot be deleted" and it remains.

**Priority:** Should-have
**Effort:** Medium

### Story 15 — Highlight overspent categories

**Story:** As a signed-in user, I want overspent categories highlighted so that I notice them quickly.

**Acceptance criteria:**

- Given a category's Available is below `$0.00`, when I view `/budget`, then its Available amount is shown in red with a minus sign (for example `-$42.10`).
- Given I raise the category's budget so Available is `$0.00` or more, then the amount is no longer shown in red.

**Priority:** Should-have
**Effort:** Small

## Nice-to-have

- As a signed-in user, I want to import transactions from a bank file so that I don't have to type them.
- As a signed-in user, I want rules that auto-categorize payees so that repeat transactions are faster.
- As a signed-in user, I want recurring bills scheduled so that I see what's coming.
- As a signed-in user, I want spending reports so that I can see trends over time.
- As a signed-in user, I want to transfer money between accounts so that moving money doesn't look like spending.
- As a signed-in user, I want to split a transaction across categories so that one receipt can cover several envelopes.

## Edge cases to discuss

- A transaction dated in a past month should change that month's Spent and every later month's Available and To Budget. The server-side calculation must use cumulative totals, not a running stored figure.
- A transaction categorized as Income counts toward To Budget. Should an outflow categorized as Income (a refund of income) reduce To Budget? This build treats Income as a signed sum, so yes.
- Budgeting more than you have makes To Budget negative. That is allowed and shown as a negative amount, as in Actual.
- An account created with a `$0.00` or negative starting balance (for example a credit card owing `-$450.00`) should be allowed, and its starting balance flows into To Budget with its sign.
- Entering amounts with more than two decimals (for example `10.005`) should round to the nearest cent before saving.

## Questions for the team

1. Should a transaction be allowed without a category (uncategorized)? This build requires a category on every transaction to keep the budget math complete.
2. Should the starting balance be recorded as a visible "Starting balance" transaction in the account list, or kept as a property of the account? This build keeps it on the account and counts it as income in the month the account was created.
