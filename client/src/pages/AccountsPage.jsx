import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../api/client.js';
import { formatCents } from '../lib/money.js';
import AccountForm from '../components/AccountForm.jsx';

export default function AccountsPage() {
  const api = useApi();
  const [accounts, setAccounts] = useState(null);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);

  const load = useCallback(() => {
    api.listAccounts().then(setAccounts).catch((err) => setError(err.message));
  }, [api]);

  useEffect(load, [load]);

  async function handleSave(body) {
    await api.createAccount(body);
    setAdding(false);
    load();
  }

  return (
    <section>
      <div className="page-head">
        <h1>Accounts</h1>
        {!adding && (
          <button type="button" className="btn btn-primary" data-testid="add-account-button" onClick={() => setAdding(true)}>
            Add account
          </button>
        )}
      </div>

      {adding && <AccountForm onSave={handleSave} onCancel={() => setAdding(false)} />}
      {error && <p className="error" role="alert">{error}</p>}
      {accounts === null && !error && <p className="muted">Loading…</p>}
      {accounts?.length === 0 && <p className="empty">No accounts yet</p>}

      {accounts?.length > 0 && (
        <table className="table">
          <thead>
            <tr>
              <th>Account</th>
              <th className="num">Balance</th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((a) => (
              <tr key={a.id} data-testid="account-row">
                <td><Link to={`/accounts/${a.id}`}>{a.name}</Link></td>
                <td className={`num ${a.balance < 0 ? 'negative' : ''}`}>{formatCents(a.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
