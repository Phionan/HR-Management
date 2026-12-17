import { useState } from 'react';
import logo from '../assets/watoto-logo.png';
import { api, auth } from '../api';
import Field from '../components/Field';

export default function Login({ onLogin, notice }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    setMessage('');

    try {
      const { data } = await api.login(username.trim(), password);
      auth.setToken(data.token);
      onLogin();
    } catch (error) {
      setErrors(error.errors);
      setMessage(error.message);
      setBusy(false);
    }
  }

  return (
    <div className="login-page">
      <form className="card login-card" onSubmit={handleSubmit} noValidate>
        <img className="login-logo" src={logo} alt="Watoto" />
        <h1>HR Management System</h1>
        <p className="muted">Sign in to continue.</p>

        {(message || notice) && <div className="alert alert-error">{message || notice}</div>}

        <Field label="Username" error={errors.username}>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoFocus
          />
        </Field>

        <Field label="Password" error={errors.password}>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </Field>

        <button className="btn login-btn" type="submit" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}
