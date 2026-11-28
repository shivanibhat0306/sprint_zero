// Shared email + password form used by LoginPage and SignupPage.
import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function AuthForm({ title, submitLabel, submitTestId, onSubmit, switchText, switchLabel, switchTo, switchTestId }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onSubmit(email, password);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <Link to="/" className="wordmark auth-wordmark">Mini Actual</Link>
      <form className="card auth-card" onSubmit={handleSubmit} noValidate>
        <h1>{title}</h1>
        <label>
          Email
          <input
            type="email"
            name="email"
            autoComplete="email"
            data-testid="email-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            data-testid="password-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary" data-testid={submitTestId} disabled={busy}>
          {submitLabel}
        </button>
        <p className="muted switch">
          {switchText} <Link to={switchTo} data-testid={switchTestId}>{switchLabel}</Link>
        </p>
      </form>
    </div>
  );
}
