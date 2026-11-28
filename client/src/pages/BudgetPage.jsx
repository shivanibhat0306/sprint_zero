// The monthly envelope budget: To Budget, plus budgeted / spent / available per category.
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApi } from '../api/client.js';
import { formatCents } from '../lib/money.js';
import { currentMonth, isValidMonth, monthLabel, shiftMonth } from '../lib/dates.js';
import BudgetGroup from '../components/BudgetRows.jsx';

export default function BudgetPage() {
  const api = useApi();
  const [params, setParams] = useSearchParams();
  const month = isValidMonth(params.get('month')) ? params.get('month') : currentMonth();
  const [budget, setBudget] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    return api
      .getBudget(month)
      .then((b) => setBudget(b))
      .catch((err) => setError(err.message));
  }, [api, month]);

  useEffect(() => {
    setError('');
    load();
  }, [load]);

  // Run an API change, show the server's message on failure, then refetch the month.
  const mutate = (fn) => async (...args) => {
    setError('');
    try {
      await fn(...args);
    } catch (err) {
      setError(err.message);
    }
    await load();
  };

  const actions = {
    setBudgeted: mutate((category, cents) => api.setBudgeted(month, category.id, cents)),
    addCategory: mutate((group, name) => api.createCategory({ group_id: group.id, name })),
    renameCategory: mutate((category, name) => api.renameCategory(category.id, name)),
    deleteCategory: async (category) => {
      if (!window.confirm(`Delete the ${category.name} category?`)) return;
      await mutate(() => api.deleteCategory(category.id))();
    },
  };

  const goTo = (delta) => setParams({ month: shiftMonth(month, delta) });

  return (
    <section>
      <div className="page-head">
        <div className="month-nav">
          <button type="button" className="btn" data-testid="prev-month" onClick={() => goTo(-1)}>
            Previous month
          </button>
          <h1 data-testid="month-heading">{monthLabel(month)}</h1>
          <button type="button" className="btn" data-testid="next-month" onClick={() => goTo(1)}>
            Next month
          </button>
        </div>
        <div className={`to-budget ${budget && budget.to_budget < 0 ? 'is-negative' : ''}`}>
          <span className="to-budget-label">To Budget</span>
          <span className="to-budget-amount num" data-testid="to-budget">
            {budget ? formatCents(budget.to_budget) : '—'}
          </span>
        </div>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {!budget && !error && <p className="muted">Loading…</p>}

      {budget && (
        <table className="table budget-table">
          <thead>
            <tr>
              <th>Category</th>
              <th className="num">Budgeted</th>
              <th className="num">Spent</th>
              <th className="num">Available</th>
            </tr>
          </thead>
          {budget.groups.map((g) => (
            <BudgetGroup key={g.id} group={g} actions={actions} />
          ))}
          <tfoot>
            <tr className="totals-row">
              <th>Total</th>
              <td className="num">{formatCents(budget.totals.budgeted)}</td>
              <td className="num">{formatCents(budget.totals.spent)}</td>
              <td className={`num ${budget.totals.available < 0 ? 'negative' : ''}`}>
                {formatCents(budget.totals.available)}
              </td>
            </tr>
          </tfoot>
        </table>
      )}
    </section>
  );
}
