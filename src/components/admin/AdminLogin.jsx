import React, { useState } from 'react';
import { Lock, ShieldPlus, ArrowLeft } from 'lucide-react';
import { bootstrapFirstAdmin, loginAdmin } from '../../db/adminApi';

export default function AdminLogin({
  needsBootstrap,
  requiresSetupKey,
  onAuthenticated,
  onBackToSite,
}) {
  const [adminId, setAdminId] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [setupKey, setSetupKey] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = needsBootstrap
        ? await bootstrapFirstAdmin({ adminId, displayName, password, setupKey })
        : await loginAdmin({ adminId, password });
      if (res.authenticated && res.admin) {
        onAuthenticated(res.admin);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-login-shell">
      <div className="admin-login-card">
        <div className="admin-login-head">
          <img src="/jcma-logo.png" alt="JCMA" className="admin-login-logo" />
          <div className="admin-login-badge">
            {needsBootstrap ? <ShieldPlus size={14} /> : <Lock size={14} />}
            <span>{needsBootstrap ? 'Initial Admin Setup' : 'Admin Console'}</span>
          </div>
          <h1>{needsBootstrap ? 'Create Primary Admin' : 'Admin Sign In'}</h1>
          <p>
            {needsBootstrap
              ? 'No administrator account exists yet. Set your primary Admin ID and password to unlock directory management.'
              : 'Sign in with your Admin ID and password to manage directory listings, requests, and exports.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {error && <div className="form-error">{error}</div>}

          <label>
            <span>Admin ID / Email *</span>
            <input
              type="text"
              value={adminId}
              onChange={(e) => setAdminId(e.target.value)}
              placeholder="e.g. name@example.com"
              autoComplete="username"
              required
            />
          </label>

          {needsBootstrap && (
            <label>
              <span>Full Name</span>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Sana Sreeraj"
              />
            </label>
          )}

          <label>
            <span>Password *</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={needsBootstrap ? 'Minimum 8 characters' : 'Enter your password'}
              autoComplete={needsBootstrap ? 'new-password' : 'current-password'}
              required
            />
          </label>

          {needsBootstrap && requiresSetupKey && (
            <label>
              <span>Setup Key *</span>
              <input
                type="password"
                value={setupKey}
                onChange={(e) => setSetupKey(e.target.value)}
                placeholder="ADMIN_SETUP_KEY from environment"
                required
              />
            </label>
          )}

          <button type="submit" className="btn-primary admin-submit-btn" disabled={submitting}>
            {submitting
              ? 'Please wait...'
              : needsBootstrap
                ? 'Create Admin & Continue'
                : 'Sign In'}
          </button>
        </form>

        <button type="button" className="btn-link admin-back-link" onClick={onBackToSite}>
          <ArrowLeft size={14} /> Return to Public Directory
        </button>
      </div>
    </div>
  );
}
