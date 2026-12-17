import React, { useCallback, useEffect, useState } from 'react';
import { LogOut, ArrowLeft, Database, Inbox, Shield } from 'lucide-react';
import {
  fetchAuthSession,
  listAdmins,
  listChangeRequests,
  logoutAdmin,
} from '../../db/adminApi';
import AdminLogin from './AdminLogin';
import AdminDirectoryPanel from './AdminDirectoryPanel';
import AdminRequestsPanel from './AdminRequestsPanel';
import AdminUsersPanel from './AdminUsersPanel';

export default function AdminPortal({
  localMembers,
  nationalMembers,
  onRefreshDirectories,
  onBackToSite,
}) {
  const [authState, setAuthState] = useState({
    loading: true,
    authenticated: false,
    needsBootstrap: false,
    requiresSetupKey: false,
    admin: null,
  });
  const [subTab, setSubTab] = useState('directory');
  const [requests, setRequests] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [loadError, setLoadError] = useState('');

  const loadAdminData = useCallback(async () => {
    try {
      const [reqRes, admRes] = await Promise.all([
        listChangeRequests(),
        listAdmins(),
      ]);
      setRequests(reqRes.requests || []);
      setAdmins(admRes.admins || []);
      setLoadError('');
    } catch (err) {
      setLoadError(err.message || 'Could not load admin data.');
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchAuthSession()
      .then(async (session) => {
        if (!active) return;
        setAuthState({
          loading: false,
          authenticated: Boolean(session.authenticated),
          needsBootstrap: Boolean(session.needsBootstrap),
          requiresSetupKey: Boolean(session.requiresSetupKey),
          admin: session.admin || null,
        });
        if (session.authenticated) {
          await loadAdminData();
        }
      })
      .catch((err) => {
        if (!active) return;
        setAuthState({
          loading: false,
          authenticated: false,
          needsBootstrap: false,
          requiresSetupKey: false,
          admin: null,
        });
        setLoadError(err.message || 'Unable to verify admin session.');
      });
    return () => {
      active = false;
    };
  }, [loadAdminData]);

  const handleAuthenticated = async (admin) => {
    setAuthState({
      loading: false,
      authenticated: true,
      needsBootstrap: false,
      requiresSetupKey: false,
      admin,
    });
    await loadAdminData();
  };

  const handleLogout = async () => {
    await logoutAdmin().catch(() => {});
    setAuthState({
      loading: false,
      authenticated: false,
      needsBootstrap: false,
      requiresSetupKey: false,
      admin: null,
    });
  };

  if (authState.loading) {
    return (
      <div className="loading-panel">
        <div className="spinner" />
        <p>Checking administrator session...</p>
      </div>
    );
  }

  if (!authState.authenticated) {
    return (
      <AdminLogin
        needsBootstrap={authState.needsBootstrap}
        requiresSetupKey={authState.requiresSetupKey}
        onAuthenticated={handleAuthenticated}
        onBackToSite={onBackToSite}
      />
    );
  }

  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  return (
    <div className="admin-shell">
      <header className="top-nav-wrap">
        <div className="top-nav">
          <div className="admin-brand">
            <img src="/jcma-logo.png" alt="JCMA" className="brand-logo" />
            <div>
              <div className="admin-brand-title">JCMA Admin Console</div>
              <div className="admin-brand-sub">
                Signed in as {authState.admin.displayName || authState.admin.adminId}
              </div>
            </div>
          </div>

          <nav className="tab-bar" aria-label="Admin Navigation">
            <button
              type="button"
              className={subTab === 'directory' ? 'tab-btn active' : 'tab-btn'}
              onClick={() => setSubTab('directory')}
            >
              <Database size={14} /> <span>Directory &amp; Exports</span>
            </button>
            <button
              type="button"
              className={subTab === 'requests' ? 'tab-btn active' : 'tab-btn'}
              onClick={() => setSubTab('requests')}
            >
              <Inbox size={14} /> <span>Requests</span>
              {pendingCount > 0 && <span className="tab-count alert">{pendingCount}</span>}
            </button>
            <button
              type="button"
              className={subTab === 'admins' ? 'tab-btn active' : 'tab-btn'}
              onClick={() => setSubTab('admins')}
            >
              <Shield size={14} /> <span>Admins</span>
            </button>
          </nav>

          <div className="admin-header-actions">
            <button type="button" className="btn-secondary" onClick={onBackToSite}>
              <ArrowLeft size={14} /> Public Site
            </button>
            <button type="button" className="btn-secondary" onClick={handleLogout}>
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {loadError && <div className="form-error">{loadError}</div>}

        {subTab === 'directory' && (
          <AdminDirectoryPanel
            localMembers={localMembers}
            nationalMembers={nationalMembers}
            onDirectoryChanged={onRefreshDirectories}
          />
        )}

        {subTab === 'requests' && (
          <AdminRequestsPanel
            requests={requests}
            localMembers={localMembers}
            nationalMembers={nationalMembers}
            onUpdated={async (shouldRefreshDirectory) => {
              await loadAdminData();
              if (shouldRefreshDirectory) await onRefreshDirectories();
            }}
          />
        )}

        {subTab === 'admins' && (
          <AdminUsersPanel
            admins={admins}
            currentAdmin={authState.admin}
            onAdminsUpdated={loadAdminData}
          />
        )}
      </main>
    </div>
  );
}
