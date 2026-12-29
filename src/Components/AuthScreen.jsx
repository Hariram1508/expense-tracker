import { useState } from 'react';
import { Wallet, ShieldCheck, TrendingUp, PieChart, ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthScreen() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password, currency);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      await login('demo@expensetracker.app', 'Demo@1234');
    } catch (err) {
      setError(err.message || 'Demo login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-showcase">
        <div className="auth-brand">
          <div className="brand-icon">
            <Wallet size={24} />
          </div>
          <span>SpendWise</span>
        </div>

        <h1 className="auth-hero-title">
          Master your money, <br />
          <span>track every rupee.</span>
        </h1>
        <p className="auth-hero-subtitle">
          A complete full-stack personal finance tracker with real SQLite storage, JWT
          authentication, category budgets, interactive analytics, and CSV exports.
        </p>

        <div className="auth-features">
          <div className="auth-feature-item">
            <div className="feature-icon"><TrendingUp size={18} /></div>
            <div>
              <strong>Real-time Cashflow</strong>
              <p>Track income, expenses, and 6-month trends automatically.</p>
            </div>
          </div>
          <div className="auth-feature-item">
            <div className="feature-icon"><PieChart size={18} /></div>
            <div>
              <strong>Smart Budgets</strong>
              <p>Set monthly & category limits with live warning alerts.</p>
            </div>
          </div>
          <div className="auth-feature-item">
            <div className="feature-icon"><ShieldCheck size={18} /></div>
            <div>
              <strong>Private & Secure</strong>
              <p>Salted password hashing, JWT sessions, isolated user data.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="auth-card-wrapper">
        <div className="auth-card">
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Create Account
            </button>
          </div>

          <h2>{mode === 'login' ? 'Welcome back' : 'Get started free'}</h2>
          <p className="auth-card-sub">
            {mode === 'login'
              ? 'Enter your credentials to open your dashboard.'
              : 'Create your account to start tracking your finances.'}
          </p>

          {error && <div className="alert-error">{error}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            {mode === 'register' && (
              <div className="form-group">
                <label htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Hariram S"
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label htmlFor="auth-email">Email Address</label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                minLength={6}
                required
              />
            </div>

            {mode === 'register' && (
              <div className="form-group">
                <label htmlFor="auth-currency">Preferred Currency</label>
                <select
                  id="auth-currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  <option value="INR">INR (₹) — Indian Rupee</option>
                  <option value="USD">USD ($) — US Dollar</option>
                  <option value="EUR">EUR (€) — Euro</option>
                  <option value="GBP">GBP (£) — British Pound</option>
                </select>
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
              {!submitting && <ArrowRight size={16} />}
            </button>
          </form>

          <div className="auth-divider">
            <span>or explore instantly</span>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-block demo-btn"
            onClick={handleDemoLogin}
            disabled={submitting}
          >
            <Sparkles size={16} />
            Try Demo Account (Pre-loaded Data)
          </button>

          <p className="demo-hint">
            Demo: <code>demo@expensetracker.app</code> / <code>Demo@1234</code>
          </p>
        </div>
      </div>
    </div>
  );
}
