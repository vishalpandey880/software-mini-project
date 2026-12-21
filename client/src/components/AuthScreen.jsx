import React, { useState } from 'react';
import {
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  BookOpen,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { authApi } from '../services/api';

const BrandMark = () => (
  <svg width="22" height="22" viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <path d="M9 27L18 8L27 27" stroke="#EDE9E0" strokeWidth="2.4" strokeLinecap="square" strokeLinejoin="miter" />
    <path d="M12.5 20.5H23.5" stroke="#D49A4A" strokeWidth="2.4" strokeLinecap="square" />
    <circle cx="28" cy="25.5" r="2.2" fill="#D49A4A" />
  </svg>
);

const DEMO_ACCOUNTS = [
  {
    name: 'Rajesh Sharma',
    role: 'Owner',
    email: 'owner@crm.com',
    password: 'Owner@123',
    access: 'Full ledger & sales analytics',
  },
  {
    name: 'Priya Patel',
    role: 'Staff',
    email: 'priya.staff@crm.com',
    password: 'Staff@123',
    access: 'Client CRUD & touchpoints',
  },
  {
    name: 'Amit Verma',
    role: 'Staff',
    email: 'amit.staff@crm.com',
    password: 'Staff@123',
    access: 'Key account operations',
  },
];

export default function AuthScreen({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('staff');
  const [phone, setPhone] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'register') {
        const data = await authApi.register({ name, email, password, role, phone });
        onAuthSuccess(data.user);
      } else {
        const data = await authApi.login(email, password);
        onAuthSuccess(data.user);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Check your credentials and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (acct) => {
    setError('');
    setLoading(true);
    try {
      const data = await authApi.login(acct.email, acct.password);
      onAuthSuccess(data.user);
    } catch (err) {
      setError(err.message || 'Could not sign in with demo account. Ensure the database is seeded.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {/* Left Deep Forest Editorial Showcase */}
      <section className="auth-showcase">
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="brand-mark">
            <BrandMark />
          </div>
          <div>
            <div className="brand-wordmark">
              Artha<span>.</span>
            </div>
            <div className="brand-sub">Client &amp; Revenue Ledger</div>
          </div>
        </div>

        <div style={{ position: 'relative', zIndex: 1, margin: '48px 0' }}>
          <div className="font-mono" style={{
            fontSize: '11px',
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: 'var(--rail-accent)',
            marginBottom: '18px',
          }}>
            Private Business Operations Workspace
          </div>
          <h1 className="auth-headline">
            Every relationship, <em>accounted</em> with clarity.
          </h1>
          <p style={{
            marginTop: '20px',
            fontSize: '15px',
            lineHeight: 1.65,
            color: 'var(--rail-text-muted)',
            maxWidth: '460px',
          }}>
            A calm, structured ledger for managing B2B client dossiers, logging team touchpoints, recording INR invoices, and safeguarding owner-level revenue intelligence.
          </p>
        </div>

        <div style={{ position: 'relative', zIndex: 1, maxWidth: '480px' }}>
          <div className="auth-pillar">
            <BookOpen size={17} color="#d49a4a" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--rail-text)' }}>
                Split-Pane Client Dossiers
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--rail-text-muted)', marginTop: '2px' }}>
                Inspect timelines, invoices, and tags without losing your place in the directory.
              </div>
            </div>
          </div>
          <div className="auth-pillar">
            <TrendingUp size={17} color="#d49a4a" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--rail-text)' }}>
                Live MongoDB Aggregation
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--rail-text-muted)', marginTop: '2px' }}>
                Date-bounded sales pipelines broken down by client, payment rail, and month.
              </div>
            </div>
          </div>
          <div className="auth-pillar">
            <ShieldCheck size={17} color="#d49a4a" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--rail-text)' }}>
                Role-Gated Financial Access
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--rail-text-muted)', marginTop: '2px' }}>
                JWT authentication enforces strict owner-only access on revenue summaries.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Right Warm Alabaster Form Pane */}
      <section className="auth-form-pane">
        <div className="auth-form-card">
          <div style={{ marginBottom: '22px' }}>
            <div className="eyebrow" style={{ marginBottom: '6px' }}>Workspace Access</div>
            <h2 className="font-serif" style={{ fontSize: '28px', fontWeight: 500, letterSpacing: '-0.025em', lineHeight: 1.15 }}>
              {mode === 'login' ? 'Welcome back' : 'Create your ledger seat'}
            </h2>
          </div>

          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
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
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="callout callout-error" style={{ marginBottom: '16px' }}>
              <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '1px' }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {mode === 'register' && (
              <>
                <label className="field">
                  <span className="field-label">Full Name</span>
                  <input
                    className="input"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    placeholder="Ananya Deshmukh"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>

                <div className="form-grid-2">
                  <label className="field">
                    <span className="field-label">Role</span>
                    <select
                      className="select"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                    >
                      <option value="staff">Staff</option>
                      <option value="owner">Owner</option>
                    </select>
                  </label>
                  <label className="field">
                    <span className="field-label">
                      Phone <span className="field-hint">Optional</span>
                    </span>
                    <input
                      className="input"
                      type="text"
                      placeholder="+91 98200 00000"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </label>
                </div>
              </>
            )}

            <label className="field">
              <span className="field-label">Work Email</span>
              <input
                className="input"
                type="email"
                required
                autoComplete="email"
                placeholder="name@company.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className="field">
              <span className="field-label">Password</span>
              <div style={{ position: 'relative' }}>
                <input
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ paddingRight: '40px' }}
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--ink-muted)',
                    display: 'flex',
                    padding: '4px',
                  }}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </label>

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={loading}
              style={{ width: '100%', marginTop: '4px' }}
            >
              {loading
                ? 'Verifying credentials…'
                : mode === 'login'
                  ? 'Enter Workspace'
                  : 'Create Ledger Seat'}
              <ArrowRight size={15} />
            </button>
          </form>

          {/* One-Click Demo Accounts */}
          <div style={{ marginTop: '24px', paddingTop: '18px', borderTop: '1px solid var(--border-subtle)' }}>
            <div className="eyebrow" style={{ marginBottom: '10px' }}>Quick Demo Access</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.email}
                  type="button"
                  className="demo-card"
                  disabled={loading}
                  onClick={() => handleDemoLogin(acct)}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                      <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink)' }}>
                        {acct.name}
                      </span>
                      <span className={`badge ${acct.role === 'Owner' ? 'badge-owner' : 'badge-neutral'}`}>
                        {acct.role}
                      </span>
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--ink-muted)', marginTop: '1px' }}>
                      {acct.access}
                    </div>
                  </div>
                  <ArrowRight size={14} color="var(--ink-muted)" style={{ flexShrink: 0 }} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
