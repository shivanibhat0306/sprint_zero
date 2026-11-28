import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApi } from '../api/client.js';
import { formatCents } from '../lib/money.js';
import TransactionForm from '../components/TransactionForm.jsx';

export default function AccountPage() {
  const { id } = useParams();
  const api = useApi();
  const [account, setAccount] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');
  // null = no form, 'new' = add form, otherwise the transaction being edited
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    try {
      const [acct, txns] = await Promise.all([api.getAccount(id), api.listTransactions(id)]);
      setAccount(acct);
      setTransactions(txns);
    } catch (err) {
      if (err.status === 404) setNotFound(true);
      else setError(err.message);
    }
  }, [api, id]);

  useEffect(() => {
    setNotFound(false);
    setAccount(null);
    setEditing(null);
    load();
    api.listCategories().then(setCategories).catch(() => {});
  }, [api, load]);

  async function handleSave(body) {
    if (editing === 'new') await api.createTransaction(body);
    else await api.updateTransaction(editing.id, body);
    setEditing(null);
    await load();
  }

  async function handleDelete(t) {
    if (!window.confirm(`Delete the ${t.payee} transaction?`)) return;
    try {
      await api.deleteTransaction(t.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (notFound) {
    return (
      <section>
        <h1>Account not found</h1>
        <Link to="/accounts">Back to accounts</Link>
      </section>
    );
  }
  if (!account) {
    return error ? <p className="error" role="alert">{error}</p> : <p className="muted">Loading…</p>;
  }

  return (
    <section>
      <Link to="/accounts" className="muted back">&larr; Accounts</Link>
      <div className="page-head">
        <div>
          <h1>{account.name}</h1>
          <p className="balance">
            Balance{' '}
            <span className={`num ${account.balance < 0 ? 'negative' : ''}`} data-testid="account-balance">
              {formatCents(account.balance)}
            </span>
          </p>
        </div>
        {editing === null && (
          <button type="button" className="btn btn-primary" data-testid="add-transaction-button" onClick={() => setEditing('new')}>
            Add transaction
          </button>
        )}
      </div>

      {editing !== null && (
        <TransactionForm
          key={editing === 'new' ? 'new' : editing.id}
          accountId={account.id}
          categories={categories}
          initial={editing === 'new' ? null : editing}
          onSave={handleSave}
          onCancel={() => setEditing(null)}
        />
      )}
      {error && <p className="error" role="alert">{error}</p>}

      {transactions.length === 0 ? (
        <p className="empty">No transactions yet</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Payee</th>
              <th>Category</th>
              <th>Notes</th>
              <th className="num">Amount</th>
              <th aria-label="Actions"></th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((t) => (
              <tr key={t.id} data-testid="transaction-row">
                <td className="date">{t.date}</td>
                <td>{t.payee}</td>
                <td>{t.category_name}</td>
                <td className="muted">{t.notes}</td>
                <td className={`num ${t.amount > 0 ? 'positive' : ''}`}>{formatCents(t.amount)}</td>
                <td className="row-actions">
                  <button type="button" className="link-btn" onClick={() => setEditing(t)}>Edit</button>
                  <button type="button" className="link-btn danger" onClick={() => handleDelete(t)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
