// Add or edit a transaction. The amount stays positive; Inflow/Outflow sets the sign.
import { useState } from 'react';
import { centsToInput, parseDollars } from '../lib/money.js';
import { todayLocal } from '../lib/dates.js';

export default function TransactionForm({ accountId, categories, initial, onSave, onCancel }) {
  const [date, setDate] = useState(initial?.date || todayLocal());
  const [payee, setPayee] = useState(initial?.payee || '');
  const [categoryId, setCategoryId] = useState(initial?.category_id || '');
  const [type, setType] = useState(initial && initial.amount > 0 ? 'inflow' : 'outflow');
  const [amount, setAmount] = useState(initial ? centsToInput(initial.amount) : '');
  const [notes, setNotes] = useState(initial?.notes || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const cents = parseDollars(amount);
    // Same messages, same order as the API contract.
    if (!payee.trim()) return setError('Payee is required');
    if (cents === null || cents === 0) return setError('Amount is required');
    if (!categoryId) return setError('Category is required');

    const signed = type === 'outflow' ? -Math.abs(cents) : Math.abs(cents);
    setBusy(true);
    try {
      await onSave({ account_id: accountId, date, payee, category_id: categoryId, amount: signed, notes });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <h2>{initial ? 'Edit transaction' : 'New transaction'}</h2>
      <div className="form-row">
        <label>
          Date
          <input type="date" name="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label>
          Payee
          <input name="payee" value={payee} onChange={(e) => setPayee(e.target.value)} placeholder="Whole Foods" autoFocus />
        </label>
        <label>
          Category
          <select name="category_id" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">Choose a category</option>
            {categories.map((g) => (
              <optgroup key={g.id} label={g.name}>
                {g.categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label>
          Type
          <select name="type" data-testid="type-select" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="outflow">Outflow</option>
            <option value="inflow">Inflow</option>
          </select>
        </label>
        <label>
          Amount
          <input name="amount" inputMode="decimal" className="num" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
        </label>
        <label className="grow">
          Notes
          <input name="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
        </label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" data-testid="save-transaction" disabled={busy}>Save</button>
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
