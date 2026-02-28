import { useState } from 'react';
import { setAdminSession, checkAdminLogin } from '../api';

const LANDING_DONE_KEY = 'braz_landing_done';

export function hasPassedLanding() {
  try {
    return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(LANDING_DONE_KEY) === '1';
  } catch (_) {
    return false;
  }
}

export function setLandingDone() {
  try {
    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(LANDING_DONE_KEY, '1');
  } catch (_) {}
}

export default function LoginScreen({ onSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [adminError, setAdminError] = useState('');

  const enterAsGuest = () => {
    setLandingDone();
    onSuccess?.();
  };

  const handleAdminSubmit = (e) => {
    e.preventDefault();
    setAdminError('');
    if (checkAdminLogin(username, password)) {
      setAdminSession(true);
      setLandingDone();
      onSuccess?.();
    } else {
      setAdminError('Invalid username or password.');
    }
  };

  return (
    <div
      className="d-flex flex-column align-items-center justify-content-center min-vh-100"
      style={{
        background: 'var(--lex-bg)',
        color: 'var(--lex-text)',
      }}
    >
      <div
        className="rounded-3 p-4 p-md-5 text-center shadow"
        style={{
          maxWidth: 400,
          width: '100%',
          background: 'var(--lex-card)',
          border: '1px solid var(--lex-border)',
        }}
      >
        <div
          className="d-inline-flex align-items-center justify-content-center rounded-3 mb-3"
          style={{
            width: 64,
            height: 64,
            background: 'linear-gradient(135deg, var(--lex-cyan), var(--lex-blue))',
          }}
        >
          <i className="bi bi-journal-richtext text-dark" style={{ fontSize: '2rem' }} />
        </div>
        <h1 className="h4 mb-1" style={{ color: 'var(--lex-cyan)' }}>
          BRAZ
        </h1>
        <p className="small text-secondary mb-4">
          Brazilian legislation & case law · URN mapping & citation tracing
        </p>

        <button
          type="button"
          className="btn w-100 py-2 mb-3 text-dark fw-semibold"
          style={{ background: 'var(--lex-cyan)', border: 'none' }}
          onClick={enterAsGuest}
        >
          <i className="bi bi-person me-2" />
          Continue as guest
        </button>
        <p className="small text-secondary mb-3">Guests can browse list, map, stats and all documents.</p>

        <hr className="my-3" style={{ borderColor: 'var(--lex-border)' }} />

        <form onSubmit={handleAdminSubmit} className="text-start">
          <p className="small text-secondary mb-2">Admin login (to refresh refs/trace)</p>
          <input
            type="text"
            className="form-control form-control-lex mb-2"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
          />
          <input
            type="password"
            className="form-control form-control-lex mb-2"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
          {adminError && <p className="small text-danger mb-2">{adminError}</p>}
          <button type="submit" className="btn btn-outline-secondary w-100">
            <i className="bi bi-shield-check me-1" /> Sign in as admin
          </button>
        </form>
      </div>
      <p className="small text-secondary mt-3 mb-0">
        Choose guest or admin to enter.
      </p>
    </div>
  );
}
