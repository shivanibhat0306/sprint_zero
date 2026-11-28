// Create-account form. Starting balance is typed in dollars and sent as cents.
import { useState } from 'react';
import { parseDollars } from '../lib/money.js';
import { todayLocal } from '../lib/dates.js';

export default function AccountForm({ onSave, onCancel }) {
  const [name, setName] = useState('');
  const [balance, setBalance] = useState('');
  const [date, setDate] = useState(todayLocal());
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const cents = balance.trim() === '' ? 0 : parseDollars(balance);
    if (cents === null) {
      setError('Starting balance must be a number');
      return;
    }
    setBusy(true);
    try {
      await onSave({ name, starting_balance: cents, starting_date: date });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <h2>New account</h2>
      <div className="form-row">
        <label>
          Name
          <input name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Chase Checking" autoFocus />
        </label>
        <label>
          Starting balance
          <input name="starting_balance" inputMode="decimal" className="num" value={balance} onChange={(e) => setBalance(e.target.value)} placeholder="0.00" />
        </label>
        <label>
          Starting date
          <input type="date" name="starting_date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" data-testid="save-account" disabled={busy}>Save</button>
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
