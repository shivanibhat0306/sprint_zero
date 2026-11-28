// Mini Actual API integration tests (MVP core loop + budget math + auth + isolation).
// Run: node server/tests/integration.test.js   (backend must be running on 8000)
// Expected numbers come from "Money and the budget math" in docs/api-contract.md
// and Story 11 ($3,200 + $2,500 - $4,000 = $1,700), not from the contract's example JSON.
import crypto from 'node:crypto';

const BASE = process.env.API_URL || 'http://127.0.0.1:8000';
const M = '2030-03'; // a fixed month so results never depend on "today"
let passed = 0;
let failed = 0;

function check(name, cond, detail = '') {
  if (cond) { passed++; console.log(`PASS  ${name}`); }
  else { failed++; console.log(`FAIL  ${name}  ${detail}`); }
}
const eq = (name, actual, expected) =>
  check(name, JSON.stringify(actual) === JSON.stringify(expected), `expected ${JSON.stringify(expected)} got ${JSON.stringify(actual)}`);

async function api(path, { method = 'GET', body, token, raw } = {}) {
  const headers = {};
  if (body !== undefined || raw !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + path, {
    method, headers, body: raw !== undefined ? raw : body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, data, text };
}

const isErr = (r, status, error, message) =>
  r.status === status && r.data?.error === error && (message === undefined || r.data?.message === message);

function b64url(obj) {
  return Buffer.from(JSON.stringify(obj)).toString('base64url');
}
function mintToken(payload, secret = 'sprint-zero-dev-secret') {
  const head = b64url({ alg: 'HS256', typ: 'JWT' });
  const body = b64url(payload);
  const sig = crypto.createHmac('sha256', secret).update(`${head}.${body}`).digest('base64url');
  return `${head}.${body}.${sig}`;
}

const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const isoRe = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

async function main() {
  // ---- health ----
  let r = await api('/');
  eq('GET / health', [r.status, r.data], [200, { status: 'ok', app: 'Mini Actual' }]);

  // ---- auth ----
  const stamp = Date.now();
  const emailA = `qa-a-${stamp}@example.com`;
  r = await api('/auth/signup', { method: 'POST', body: { email: `  QA-A-${stamp}@Example.com `, password: 'password123' } });
  check('signup 201', r.status === 201, r.text);
  check('signup returns access_token', typeof r.data?.access_token === 'string');
  eq('signup user keys', Object.keys(r.data?.user || {}).sort(), ['created_at', 'email', 'id']);
  eq('signup email trimmed + lowercased', r.data?.user?.email, emailA);
  check('user id is uuid, created_at ISO', uuidRe.test(r.data?.user?.id) && isoRe.test(r.data?.user?.created_at));
  const tokenA = r.data.access_token;

  r = await api('/auth/signup', { method: 'POST', body: { email: emailA, password: 'password123' } });
  check('duplicate signup 409 email_taken', isErr(r, 409, 'email_taken', 'Email already in use'), r.text);
  r = await api('/auth/signup', { method: 'POST', body: { email: `x-${stamp}@example.com`, password: 'short' } });
  check('short password 400', isErr(r, 400, 'validation_error', 'Password must be at least 8 characters'), r.text);
  r = await api('/auth/signup', { method: 'POST', body: { email: '', password: 'password123' } });
  check('missing email 400', isErr(r, 400, 'validation_error', 'Email is required.'), r.text);

  r = await api('/auth/login', { method: 'POST', body: { email: emailA, password: 'wrongpass1' } });
  check('wrong password 401 invalid_credentials', isErr(r, 401, 'invalid_credentials', 'Invalid email or password'), r.text);
  r = await api('/auth/login', { method: 'POST', body: { email: 'nobody-here@example.com', password: 'wrongpass1' } });
  check('unknown email same 401', isErr(r, 401, 'invalid_credentials', 'Invalid email or password'), r.text);
  r = await api('/auth/login', { method: 'POST', body: { email: 'priya.raman@example.com', password: 'envelopes2026' } });
  check('seeded demo user login 200', r.status === 200 && typeof r.data?.access_token === 'string', r.text);
  r = await api('/auth/login', { method: 'POST', body: { email: emailA, password: 'password123' } });
  check('login 200', r.status === 200 && r.data?.user?.email === emailA, r.text);

  r = await api('/auth/me', { token: tokenA });
  eq('GET /auth/me', [r.status, r.data?.email], [200, emailA]);

  // ---- 401s ----
  const unauth = { error: 'unauthorized', message: 'Authentication required.' };
  r = await api('/accounts');
  eq('no token -> 401 shape', [r.status, r.data], [401, unauth]);
  r = await api('/budget/' + M, { token: 'garbage.token.value' });
  eq('garbage token -> 401 shape', [r.status, r.data], [401, unauth]);
  const meId = (await api('/auth/me', { token: tokenA })).data.id;
  r = await api('/auth/me', { token: mintToken({ sub: meId, exp: Math.floor(Date.now() / 1000) - 60 }) });
  eq('expired token -> 401', [r.status, r.data], [401, unauth]);
  r = await api('/auth/me', { token: mintToken({ sub: meId, exp: Math.floor(Date.now() / 1000) + 3600 }, 'wrong-secret') });
  eq('wrong-secret token -> 401', [r.status, r.data], [401, unauth]);

  // ---- starter categories (Story 5) ----
  r = await api('/categories', { token: tokenA });
  const groups = r.data;
  eq('starter groups in order, Income last', groups.map((g) => g.name), ['Bills', 'Everyday', 'Savings goals', 'Income']);
  eq('starter categories', groups.map((g) => g.categories.map((c) => c.name)), [
    ['Rent', 'Utilities', 'Phone & internet'],
    ['Groceries', 'Dining out', 'Transportation', 'Entertainment'],
    ['Emergency fund', 'Vacation'],
    ['Income'],
  ]);
  check('Income group + category flagged is_income', groups[3].is_income === true && groups[3].categories[0].is_income === true);
  eq('category keys', Object.keys(groups[0].categories[0]).sort(), ['group_id', 'id', 'is_income', 'name', 'sort_order']);
  const cat = {};
  for (const g of groups) for (const c of g.categories) cat[c.name] = c.id;

  r = await api(`/budget/${M}`, { token: tokenA });
  check('fresh budget: all zero, To Budget 0',
    r.status === 200 && r.data.to_budget === 0 && r.data.groups.length === 3 &&
    r.data.groups.every((g) => g.categories.every((c) => c.budgeted === 0 && c.spent === 0 && c.available === 0)), r.text);
  check('budget excludes Income group', !r.data.groups.some((g) => g.name === 'Income'));

  // ---- accounts (Story 6) ----
  r = await api('/accounts', { token: tokenA });
  eq('empty accounts -> []', [r.status, r.data], [200, []]);
  r = await api('/accounts', { method: 'POST', token: tokenA, body: { name: '   ', starting_balance: 100 } });
  check('empty account name 400', isErr(r, 400, 'validation_error', 'Name is required'), r.text);
  r = await api('/accounts', { method: 'POST', token: tokenA, body: { name: 'X', starting_balance: 12.5 } });
  check('float starting_balance 400', isErr(r, 400, 'validation_error'), r.text);
  r = await api('/accounts', { method: 'POST', token: tokenA, body: { name: 'X', starting_balance: '100' } });
  check('string starting_balance 400', isErr(r, 400, 'validation_error'), r.text);

  r = await api('/accounts', { method: 'POST', token: tokenA, body: { name: ' Chase Checking ', starting_balance: 320000, starting_date: `${M}-01` } });
  check('create account 201', r.status === 201, r.text);
  eq('account shape', Object.keys(r.data).sort(), ['balance', 'created_at', 'id', 'name', 'starting_balance', 'starting_date']);
  eq('account values', [r.data.name, r.data.starting_balance, r.data.starting_date, r.data.balance], ['Chase Checking', 320000, `${M}-01`, 320000]);
  const acctA = r.data.id;

  r = await api(`/budget/${M}`, { token: tokenA });
  eq('To Budget after $3,200 account = 320000', r.data.to_budget, 320000);
  r = await api('/budget/2030-02', { token: tokenA });
  eq('previous month To Budget excludes account started later', r.data.to_budget, 0);

  // ---- transactions (Story 8) ----
  const txBody = { account_id: acctA, date: `${M}-22`, payee: 'Whole Foods', category_id: cat.Groceries, amount: -8640, notes: 'Weekly shop' };
  const bad = [
    ['payee missing', { ...txBody, payee: '  ' }, 'Payee is required'],
    ['amount missing', { ...txBody, amount: undefined }, 'Amount is required'],
    ['amount zero', { ...txBody, amount: 0 }, 'Amount is required'],
    ['amount float', { ...txBody, amount: -86.4 }, 'Amount is required'],
    ['category missing', { ...txBody, category_id: '' }, 'Category is required'],
    ['bad date', { ...txBody, date: '2030/03/22' }, 'Date must be YYYY-MM-DD'],
  ];
  for (const [name, body, msg] of bad) {
    r = await api('/transactions', { method: 'POST', token: tokenA, body });
    check(`txn validation: ${name}`, isErr(r, 400, 'validation_error', msg), r.text);
  }
  r = await api('/transactions', { method: 'POST', token: tokenA, body: { ...txBody, category_id: crypto.randomUUID() } });
  check('txn unknown category 404', isErr(r, 404, 'not_found', 'Category not found'), r.text);
  r = await api('/transactions', { method: 'POST', token: tokenA, body: { ...txBody, account_id: crypto.randomUUID() } });
  check('txn unknown account 404', isErr(r, 404, 'not_found', 'Account not found'), r.text);

  r = await api('/transactions', { method: 'POST', token: tokenA, body: txBody });
  check('create outflow txn 201', r.status === 201, r.text);
  eq('txn shape', Object.keys(r.data).sort(), ['account_id', 'amount', 'category_id', 'category_name', 'created_at', 'date', 'id', 'notes', 'payee']);
  eq('txn values', [r.data.amount, r.data.category_name, r.data.payee, r.data.notes], [-8640, 'Groceries', 'Whole Foods', 'Weekly shop']);
  const txGroceries = r.data.id;

  r = await api(`/accounts/${acctA}`, { token: tokenA });
  eq('balance after -86.40 = 311360', r.data.balance, 311360);
  r = await api(`/budget/${M}`, { token: tokenA });
  const gro = (b) => b.groups[1].categories.find((c) => c.name === 'Groceries');
  eq('Groceries after outflow (0 budgeted)', gro(r.data), { id: cat.Groceries, name: 'Groceries', budgeted: 0, spent: 8640, available: -8640 });
  eq('To Budget unchanged by non-income outflow', r.data.to_budget, 320000);

  r = await api('/transactions', { method: 'POST', token: tokenA, body: { account_id: acctA, date: `${M}-15`, payee: 'Acme Corp Payroll', category_id: cat.Income, amount: 250000 } });
  check('create income txn 201, notes default ""', r.status === 201 && r.data.notes === '' && r.data.category_name === 'Income', r.text);
  r = await api(`/budget/${M}`, { token: tokenA });
  eq('To Budget after $2,500 income = 570000', r.data.to_budget, 570000);

  r = await api(`/accounts/${acctA}/transactions`, { token: tokenA });
  eq('txn list newest first', r.data.map((t) => t.date), [`${M}-22`, `${M}-15`]);

  // ---- budget amounts (Story 10/11) ----
  r = await api(`/budget/${M}/categories/${cat.Groceries}`, { method: 'PUT', token: tokenA, body: { budgeted: 40000 } });
  eq('PUT Groceries 400.00 response', r.data, { month: M, category_id: cat.Groceries, budgeted: 40000, spent: 8640, available: 31360, to_budget: 530000 });
  r = await api(`/budget/${M}/categories/${cat.Rent}`, { method: 'PUT', token: tokenA, body: { budgeted: 140000 } });
  eq('PUT Rent 1400.00 to_budget', [r.status, r.data.to_budget], [200, 390000]);
  r = await api(`/budget/${M}/categories/${cat['Emergency fund']}`, { method: 'PUT', token: tokenA, body: { budgeted: 220000 } });
  eq('PUT Emergency fund 2200.00 -> Story 11 To Budget 170000', [r.status, r.data.to_budget], [200, 170000]);

  r = await api(`/budget/${M}`, { token: tokenA });
  const b = r.data;
  eq('Story 11: To Budget = $1,700.00', b.to_budget, 170000);
  eq('Story 11: Groceries 400.00 / 86.40 / 313.60', gro(b), { id: cat.Groceries, name: 'Groceries', budgeted: 40000, spent: 8640, available: 31360 });
  eq('totals', b.totals, { budgeted: 400000, spent: 8640, available: 391360 });
  eq('group totals', b.groups.map((g) => [g.name, g.budgeted, g.spent, g.available]), [
    ['Bills', 140000, 0, 140000], ['Everyday', 40000, 8640, 31360], ['Savings goals', 220000, 0, 220000],
  ]);
  r = await api(`/accounts/${acctA}`, { token: tokenA });
  eq('account balance 3200 + 2500 - 86.40 = 561360', r.data.balance, 561360);

  r = await api(`/budget/${M}/categories/${cat.Groceries}`, { method: 'PUT', token: tokenA, body: { budgeted: 35000 } });
  eq('Groceries 400 -> 350 raises To Budget by 50', [r.data.budgeted, r.data.available, r.data.to_budget], [35000, 26360, 175000]);
  r = await api(`/budget/${M}/categories/${cat.Groceries}`, { method: 'PUT', token: tokenA, body: { budgeted: 40000 } });
  eq('Groceries back to 400 (upsert)', r.data.to_budget, 170000);

  // Story 12 carry-forward
  r = await api('/budget/2030-04', { token: tokenA });
  eq('next month carry-forward Groceries 0/0/313.60', gro(r.data), { id: cat.Groceries, name: 'Groceries', budgeted: 0, spent: 0, available: 31360 });
  eq('next month To Budget cumulative 170000', r.data.to_budget, 170000);

  // budget validation
  r = await api(`/budget/${M}/categories/${cat.Groceries}`, { method: 'PUT', token: tokenA, body: { budgeted: -100 } });
  check('negative budgeted 400', isErr(r, 400, 'validation_error', 'Budgeted must be a whole number of cents'), r.text);
  r = await api(`/budget/${M}/categories/${cat.Groceries}`, { method: 'PUT', token: tokenA, body: { budgeted: 12.5 } });
  check('float budgeted 400', isErr(r, 400, 'validation_error', 'Budgeted must be a whole number of cents'), r.text);
  r = await api(`/budget/${M}/categories/${cat.Income}`, { method: 'PUT', token: tokenA, body: { budgeted: 100 } });
  check('budget Income 400', isErr(r, 400, 'validation_error', 'Cannot budget to the Income category'), r.text);
  r = await api('/budget/2030-13', { token: tokenA });
  check('bad month 400', isErr(r, 400, 'validation_error', 'Month must be YYYY-MM'), r.text);
  r = await api(`/budget/${M}/categories/${crypto.randomUUID()}`, { method: 'PUT', token: tokenA, body: { budgeted: 100 } });
  check('budget unknown category 404', isErr(r, 404, 'not_found', 'Category not found'), r.text);

  // ---- edit / delete transaction (Story 13) ----
  r = await api(`/transactions/${txGroceries}`, { method: 'PUT', token: tokenA, body: { ...txBody, amount: -9000 } });
  eq('PUT txn -> -9000', [r.status, r.data?.amount], [200, -9000]);
  r = await api(`/budget/${M}`, { token: tokenA });
  eq('after edit: Groceries spent 90.00 available 310.00', [gro(r.data).spent, gro(r.data).available], [9000, 31000]);
  r = await api(`/transactions/${txGroceries}`, { token: tokenA });
  eq('GET txn', [r.status, r.data?.amount], [200, -9000]);

  // ---- categories (Story 14) ----
  r = await api('/categories', { method: 'POST', token: tokenA, body: { group_id: groups[1].id, name: 'Pets' } });
  eq('POST category Pets', [r.status, r.data?.name, r.data?.is_income, r.data?.sort_order], [201, 'Pets', false, 5]);
  const petsId = r.data.id;
  r = await api('/categories', { method: 'POST', token: tokenA, body: { group_id: groups[3].id, name: 'Bonus' } });
  check('POST into Income group 400', isErr(r, 400, 'validation_error', 'Cannot add categories to the Income group'), r.text);
  r = await api(`/categories/${petsId}`, { method: 'PUT', token: tokenA, body: { name: 'Pet care' } });
  eq('rename category', [r.status, r.data?.name], [200, 'Pet care']);
  r = await api(`/categories/${cat.Income}`, { method: 'PUT', token: tokenA, body: { name: 'Salary' } });
  check('rename Income 400', isErr(r, 400, 'validation_error', 'The Income category cannot be changed'), r.text);
  r = await api(`/categories/${cat.Groceries}`, { method: 'DELETE', token: tokenA });
  check('delete category with txns 409', isErr(r, 409, 'category_has_transactions', 'Category has transactions and cannot be deleted'), r.text);
  r = await api(`/categories/${petsId}`, { method: 'DELETE', token: tokenA });
  eq('delete empty category 204', [r.status, r.text], [204, '']);

  // ---- cross-user isolation ----
  r = await api('/auth/signup', { method: 'POST', body: { email: `qa-b-${stamp}@example.com`, password: 'password456' } });
  const tokenB = r.data.access_token;
  r = await api('/accounts', { token: tokenB });
  eq('user B sees no accounts', r.data, []);
  r = await api(`/accounts/${acctA}`, { token: tokenB });
  check('B GET A account -> 404', isErr(r, 404, 'not_found', 'Account not found'), r.text);
  r = await api(`/accounts/${acctA}/transactions`, { token: tokenB });
  check('B list A transactions -> 404', isErr(r, 404, 'not_found', 'Account not found'), r.text);
  r = await api(`/transactions/${txGroceries}`, { token: tokenB });
  check('B GET A txn -> 404', isErr(r, 404, 'not_found', 'Transaction not found'), r.text);
  r = await api(`/transactions/${txGroceries}`, { method: 'PUT', token: tokenB, body: txBody });
  check('B PUT A txn -> 404', isErr(r, 404, 'not_found', 'Transaction not found'), r.text);
  r = await api(`/transactions/${txGroceries}`, { method: 'DELETE', token: tokenB });
  check('B DELETE A txn -> 404', isErr(r, 404, 'not_found', 'Transaction not found'), r.text);
  const catsB = (await api('/categories', { token: tokenB })).data;
  const groceriesB = catsB[1].categories[0].id;
  check('B has own category ids', groceriesB !== cat.Groceries);
  r = await api('/transactions', { method: 'POST', token: tokenB, body: { ...txBody, category_id: groceriesB } });
  check('B POST txn into A account -> 404', isErr(r, 404, 'not_found', 'Account not found'), r.text);
  r = await api(`/budget/${M}/categories/${cat.Groceries}`, { method: 'PUT', token: tokenB, body: { budgeted: 100 } });
  check('B budget A category -> 404', isErr(r, 404, 'not_found', 'Category not found'), r.text);
  r = await api(`/categories/${cat.Rent}`, { method: 'PUT', token: tokenB, body: { name: 'Hacked' } });
  check('B rename A category -> 404', isErr(r, 404, 'not_found', 'Category not found'), r.text);
  r = await api(`/categories/${cat.Rent}`, { method: 'DELETE', token: tokenB });
  check('B delete A category -> 404', isErr(r, 404, 'not_found', 'Category not found'), r.text);
  r = await api(`/budget/${M}`, { token: tokenB });
  eq('B budget isolated (To Budget 0)', [r.data.to_budget, r.data.totals], [0, { budgeted: 0, spent: 0, available: 0 }]);
  r = await api(`/budget/${M}`, { token: tokenA });
  eq('A budget untouched by B', r.data.to_budget, 170000);

  // ---- delete txn, conventions ----
  r = await api(`/transactions/${txGroceries}`, { method: 'DELETE', token: tokenA });
  eq('DELETE txn 204', [r.status, r.text], [204, '']);
  r = await api(`/transactions/${txGroceries}`, { token: tokenA });
  check('deleted txn -> 404', isErr(r, 404, 'not_found', 'Transaction not found'), r.text);
  r = await api(`/budget/${M}`, { token: tokenA });
  eq('after delete Groceries spent 0 available 400', [gro(r.data).spent, gro(r.data).available], [0, 40000]);

  r = await api('/accounts', { method: 'POST', token: tokenA, raw: '{not json' });
  check('malformed JSON -> 400 validation_error (not 422)', isErr(r, 400, 'validation_error'), `${r.status} ${r.text}`);

  const dump = JSON.stringify([(await api('/accounts', { token: tokenA })).data, (await api('/auth/me', { token: tokenA })).data]);
  check('no user_id / password_hash leaked', !/user_id|password_hash/.test(dump));

  console.log(`\n${passed}/${passed + failed} passed`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
