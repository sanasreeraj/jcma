import React, { useCallback, useEffect, useState } from 'react';
import HomeTab from './components/HomeTab';
import DirectoryView from './components/DirectoryView';
import ContactTab from './components/ContactTab';
import NoticeModal from './components/NoticeModal';
import AdminPortal from './components/admin/AdminPortal';
import { loadDirectories } from './db/directoryDb';

function checkIsAdminPath() {
  if (typeof window === 'undefined') return false;
  return window.location.pathname.replace(/\/+$/, '') === '/admin';
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState(checkIsAdminPath);
  const [activeTab, setActiveTab] = useState('home');
  const [localMembers, setLocalMembers] = useState([]);
  const [nationalMembers, setNationalMembers] = useState([]);
  const [aocpaMembers, setAocpaMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [quickQuery, setQuickQuery] = useState('');
  const [quickFilters, setQuickFilters] = useState({});
  const [contactScope, setContactScope] = useState('local');
  const [showNotice, setShowNotice] = useState(() => !checkIsAdminPath());

  const refreshDirectories = useCallback(async () => {
    const res = await loadDirectories();
    setLocalMembers(res.localMembers);
    setNationalMembers(res.nationalMembers);
    setAocpaMembers(res.aocpaMembers || []);
  }, []);

  useEffect(() => {
    let active = true;
    loadDirectories()
      .then((res) => {
        if (!active) return;
        setLocalMembers(res.localMembers);
        setNationalMembers(res.nationalMembers);
        setAocpaMembers(res.aocpaMembers || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setIsAdminRoute(checkIsAdminPath());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleNavigate = (tab) => {
    setQuickQuery('');
    setQuickFilters({});
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickSearch = (scope, query, filters = {}) => {
    setQuickQuery(query || '');
    setQuickFilters(filters || {});
    setActiveTab(scope);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRequestChange = (scope = 'local') => {
    setContactScope(scope);
    setActiveTab('contact');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExitAdmin = () => {
    window.history.pushState({}, '', '/');
    setIsAdminRoute(false);
    setActiveTab('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (isAdminRoute) {
    return (
      <AdminPortal
        localMembers={localMembers}
        nationalMembers={nationalMembers}
        aocpaMembers={aocpaMembers}
        onRefreshDirectories={refreshDirectories}
        onBackToSite={handleExitAdmin}
      />
    );
  }

  return (
    <div className="app-shell">
      <header className="top-nav-wrap">
        <div className="top-nav">
          <button
            type="button"
            className="brand-btn"
            onClick={() => handleNavigate('home')}
            aria-label="JCMA Home"
          >
            <img src="/jcma-logo.png" alt="JCMA" className="brand-logo" />
          </button>

          <nav className="tab-bar" aria-label="Main Navigation">
            <button
              type="button"
              className={activeTab === 'home' ? 'tab-btn active' : 'tab-btn'}
              onClick={() => handleNavigate('home')}
            >
              <span>Home</span>
            </button>

            <button
              type="button"
              className={activeTab === 'local' ? 'tab-btn active' : 'tab-btn'}
              onClick={() => handleNavigate('local')}
            >
              <span>Local Repository</span>
              <span className="tab-count">{localMembers.length}</span>
            </button>

            <button
              type="button"
              className={activeTab === 'aocpa' ? 'tab-btn active' : 'tab-btn'}
              onClick={() => handleNavigate('aocpa')}
            >
              <span>AOCPA</span>
              <span className="tab-count">{aocpaMembers.length}</span>
            </button>

            <button
              type="button"
              className={activeTab === 'national' ? 'tab-btn active' : 'tab-btn'}
              onClick={() => handleNavigate('national')}
            >
              <span>All India</span>
              <span className="tab-count">{nationalMembers.length}</span>
            </button>

            <button
              type="button"
              className={activeTab === 'contact' ? 'tab-btn active' : 'tab-btn'}
              onClick={() => handleNavigate('contact')}
            >
              <span>Contact</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="main-content">
        {loading ? (
          <div className="loading-panel">
            <div className="spinner" />
            <p>Loading directory…</p>
          </div>
        ) : (
          <>
            {activeTab === 'home' && (
              <HomeTab
                localMembers={localMembers}
                nationalMembers={nationalMembers}
                aocpaMembers={aocpaMembers}
                onNavigate={handleNavigate}
                onQuickSearch={handleQuickSearch}
              />
            )}

            {activeTab === 'local' && (
              <DirectoryView
                mode="local"
                members={localMembers}
                initialQuery={quickQuery}
                initialFilters={quickFilters}
                onRequestChange={() => handleRequestChange('local')}
              />
            )}

            {activeTab === 'aocpa' && (
              <DirectoryView
                mode="aocpa"
                members={aocpaMembers}
                initialQuery={quickQuery}
                initialFilters={quickFilters}
                onRequestChange={() => handleRequestChange('aocpa')}
              />
            )}

            {activeTab === 'national' && (
              <DirectoryView
                mode="national"
                members={nationalMembers}
                initialQuery={quickQuery}
                initialFilters={quickFilters}
                onRequestChange={() => handleRequestChange('national')}
              />
            )}

            {activeTab === 'contact' && (
              <ContactTab
                key={contactScope}
                localMembers={localMembers}
                nationalMembers={nationalMembers}
                aocpaMembers={aocpaMembers}
                initialScope={contactScope}
                onOpenNotice={() => setShowNotice(true)}
              />
            )}
          </>
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-credit">
            <span>
              Developed by <strong>Sana Sreeraj</strong>
            </span>
          </div>
          <div className="footer-socials" aria-label="Developer social links">
            <a
              href="https://www.linkedin.com/in/sana-sreeraj/"
              target="_blank"
              rel="noreferrer"
              className="social-link"
              aria-label="LinkedIn"
              title="LinkedIn"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
              </svg>
            </a>
            <a
              href="https://www.instagram.com/iamsanasreeraj/"
              target="_blank"
              rel="noreferrer"
              className="social-link"
              aria-label="Instagram"
              title="Instagram"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z" />
              </svg>
            </a>
          </div>
        </div>
      </footer>

      <NoticeModal
        isOpen={showNotice}
        onClose={() => setShowNotice(false)}
        onGoToContact={() => handleRequestChange('local')}
      />
    </div>
  );
}
