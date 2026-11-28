# Mini Actual — PRD

_Built with Sprint Zero. Reference: Actual Budget. Level: MVP._

## 1. Problem statement

People who want to take control of their household money often bounce off budgeting tools. Spreadsheets are fiddly and fall out of date, while popular budgeting apps charge a subscription and keep your financial data on someone else's servers. Actual Budget shows that envelope budgeting, where you give every dollar you actually have a job, is the method that sticks. Mini Actual is a small, self-contained version of that idea: a web app where someone can sign up, record their accounts and spending, and always see how much is left in each spending category this month.

This MVP exists to prove the core idea works end-to-end. Money you put into an account and assign to a category should show up correctly as budgeted, spent, and available, and the numbers should stay trustworthy as transactions are added.

## 2. Goals

- Enable a new user to sign up, create their first account, and see a populated monthly budget in under 3 minutes.
- Enable a signed-in user to record a transaction against a category in under 15 seconds.
- Ensure the monthly budget figures (budgeted, spent, available per category, and To Budget) are correct after every transaction, with zero manual refresh needed.
- Ensure every user only ever sees their own accounts, transactions, and budget.

## 3. Non-goals

No excludes were specified in `docs/scope.md`. The following features from the reference are out of scope for this MVP:

- Bank sync and file import (OFX, QFX, QIF, CSV, CAMT). Transactions are entered by hand.
- Multi-device sync, local-first offline mode, and end-to-end encryption.
- Split transactions, transfers between accounts, and reconciliation.
- Rules, schedules, budget templates and goals, and "hold for next month".
- Reports, dashboards, net worth, and forecasts.
- Off-budget accounts, closing accounts, and multiple budget files per user.
- Payee management (payee is a free-text field), tags, notes on categories or months, and undo/redo.
- Migration importers, the scripting API and CLI, plugins, themes, and desktop or mobile apps.
- Password reset, email verification, and multi-user sharing of a budget.

## 4. Users & use cases

Priya is a 31-year-old product designer who just moved to a new city and wants to stop guessing where her paycheck goes. She signs up, adds her checking account with its current balance of $3,200, and lands on this month's budget. She sees $3,200 waiting in To Budget and assigns $1,400 to Rent, $400 to Groceries, $150 to Dining out, and the rest across a few other categories until To Budget reaches zero.

Marcus and his partner share household expenses, and Marcus is the one who keeps the books. After a Saturday grocery run he opens Mini Actual on his laptop and adds a transaction: Whole Foods, $86.40, Groceries. The budget page now shows Groceries at $400 budgeted, $86.40 spent, and $313.60 available. Later that week Dining out goes red after a birthday dinner, so he lowers Entertainment and raises Dining out to cover it.

At the start of the next month Priya logs back in. Her session is still active, so she goes straight to her budget. She records her new paycheck as income, which shows up in To Budget, and switches to the new month to assign it. Last month's unspent Groceries money is still sitting in that category's available amount.

## 5. User stories

### Must-have

- As a new user, I want to sign up with email and password so that I can access the product.
- As a returning user, I want to log in so that I can see my own data.
- As a signed-in user, I want my session to persist across reloads so that I don't have to log in every time.
- As a signed-in user, I want to log out so that my session ends.
- As a new user, I want a sensible set of starter categories created for me so that I can start budgeting immediately.
- As a signed-in user, I want to add an account with a name and starting balance so that the money I have is available to budget.
- As a signed-in user, I want to see a list of my accounts with their current balances so that I know where my money is.
- As a signed-in user, I want to add a transaction to an account with a date, payee, category, amount, and optional notes so that my spending and income are recorded.
- As a signed-in user, I want to see an account's transactions, newest first, so that I can review what happened.
- As a signed-in user, I want to set how much I budget for each category in a month so that every dollar has a job.
- As a signed-in user, I want to see each category's budgeted, spent, and available amounts for a month, plus my To Budget total, so that I know how much I can still spend.

### Should-have

- As a signed-in user, I want to move between months on the budget page so that I can plan ahead and look back.
- As a signed-in user, I want to edit or delete a transaction so that I can fix mistakes.
- As a signed-in user, I want to add, rename, or delete a category so that the budget matches my life.
- As a signed-in user, I want overspent categories highlighted so that I notice them quickly.

### Nice-to-have

- As a signed-in user, I want to import transactions from a bank file so that I don't have to type them.
- As a signed-in user, I want rules that auto-categorize payees so that repeat transactions are faster.
- As a signed-in user, I want recurring bills scheduled so that I see what's coming.
- As a signed-in user, I want spending reports so that I can see trends over time.
- As a signed-in user, I want to transfer money between accounts so that moving money doesn't look like spending.
- As a signed-in user, I want to split a transaction across categories so that one receipt can cover several envelopes.

## 6. Acceptance criteria

**Sign up**
- Given I am not signed in, when I submit the signup form with a new email and a password of at least 8 characters, then my user record is saved, I am signed in, and I land on the budget page for the current month.
- Given an email is already registered, when I try to sign up with it, then I see a message saying the email is already in use and no new user is created.

**Log in**
- Given I have an account, when I submit the correct email and password, then I am signed in and see my own budget page.
- Given I enter a wrong password, when I submit, then I see "Invalid email or password" and remain on the login page.

**Session persistence**
- Given I am signed in, when I reload the page or reopen the browser tab, then I am still signed in and my data loads without logging in again.

**Log out**
- Given I am signed in, when I click Log out, then my session ends and I am returned to the login page.
- Given I have logged out, when I visit the budget or accounts page directly, then I am redirected to the login page.
- Given a request reaches the server without a valid session, when it asks for protected data, then the server refuses it as unauthorized and returns no data.

**Starter categories**
- Given I have just signed up, when I first open the budget page, then I see starter category groups (for example Bills, Everyday, and Savings goals, each with a few categories) and an Income category, all saved to my user.

**Add an account**
- Given I am signed in, when I add an account named "Chase Checking" with a starting balance of $3,200.00, then it is saved, appears in my account list with a balance of $3,200.00, and the current month's To Budget increases by $3,200.00.
- Given I leave the account name empty, when I submit, then the account is not created and I see a message asking for a name.

**List accounts**
- Given I have accounts, when I open the accounts area, then each account shows its name and its current balance, which equals the starting balance plus all its transactions.

**Add a transaction**
- Given I have an account and categories, when I add a transaction dated today for payee "Whole Foods", category Groceries, outflow $86.40, then it is saved, the account balance drops by $86.40, and this month's Groceries "spent" increases by $86.40.
- Given I add an inflow transaction categorized as Income, when it is saved, then the account balance rises and that month's To Budget increases by the same amount.
- Given I reload the page after adding a transaction, then the transaction and updated figures are still there.

**View an account's transactions**
- Given an account has transactions, when I open it, then I see them newest date first, each showing date, payee, category, notes, and amount, with outflows shown as negative.

**Set a budget amount**
- Given I am viewing a month, when I set Groceries budgeted to $400.00, then it is saved for that month and category, Groceries available increases by $400.00, and To Budget decreases by $400.00.
- Given I reload, then the budgeted amount is still $400.00.

**View the monthly budget**
- Given I have budget amounts and transactions, when I open a month, then every category shows Budgeted (that month), Spent (that month's categorized outflows minus inflows), and Available (all budgeted minus all spent for that category up to and including that month).
- Given those figures, then To Budget equals all income (including starting balances) received up to and including that month, minus everything budgeted across all categories up to and including that month.
- Given another user has data, when I view my budget, then none of their accounts, transactions, or amounts are included.

## 7. Risks & assumptions

**Risks**
- Budget math errors would destroy trust in the product. The available and To Budget formulas must be computed on the server from stored data and covered by QA checks with known numbers.
- Floating-point rounding could produce cent errors. Mitigated by storing all money as integer cents.
- The data layer is a local SQLite file with self-issued sessions (JWT), so this build runs on one machine and is not a hosted multi-device service. That is fine for a demo but not for real distributed use.
- The python-react stack needs both Python 3.11+ and Node.js installed on the demo machine.

**Assumptions**
- [ASSUMPTION] Starting balances count as income toward To Budget in the month the account is created, as in Actual.
- [ASSUMPTION] Overspending carries into the category's available amount for later months (it stays negative until covered). This is simpler than Actual's default, where overspending is deducted from next month's To Budget instead.
- [ASSUMPTION] All amounts are in a single currency (USD display) with no currency settings.
- [ASSUMPTION] Payee is a free-text field, not a managed list.
- [ASSUMPTION] Each user has exactly one budget.

## 8. Open questions

- Should a future version follow Actual's default overspending behaviour (deduct from next month's To Budget) instead of rolling the negative balance forward in the category?
- Should accounts be editable or deletable in this MVP, or only created? This build assumes create-only for accounts.

## 9. Success metrics

- **Leading:** percentage of new signups who add at least one account and set at least one budget amount in their first session (target above 70% in demo testing).
- **Leading:** median time from signup to first recorded transaction (target under 3 minutes).
- **Lagging:** percentage of users who record transactions in at least three separate weeks of a month.
- **Lagging:** zero reported discrepancies between account balances and the sum of their transactions.
