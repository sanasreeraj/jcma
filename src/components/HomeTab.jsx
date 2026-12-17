import React, { useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { ASSOCIATION_DETAILS } from '../utils/directory';
import MemberCard from './MemberCard';

export default function HomeTab({
  localMembers,
  nationalMembers,
  aocpaMembers = [],
  onNavigate,
  onQuickSearch,
}) {
  const [heroQuery, setHeroQuery] = useState('');
  const [heroScope, setHeroScope] = useState('local');

  const clusterMap = {};
  for (const m of localMembers) {
    const c = m.cluster || 'Koraput Region';
    clusterMap[c] = (clusterMap[c] || 0) + 1;
  }
  const topClusters = Object.entries(clusterMap).sort((a, b) => b[1] - a[1]);

  const assocMap = {};
  const stateSet = new Set();
  for (const m of nationalMembers) {
    if (m.association) assocMap[m.association] = (assocMap[m.association] || 0) + 1;
    if (m.state) stateSet.add(m.state);
  }
  const assocList = Object.entries(assocMap).sort((a, b) => b[1] - a[1]);

  const featuredLocal = localMembers.slice(0, 6);

  const handleHeroSubmit = (e) => {
    e.preventDefault();
    onQuickSearch(heroScope, heroQuery);
  };

  return (
    <div className="home-container">
      {/* Centered Minimal Hero */}
      <section className="hero-section">
        <img
          src="/jcma-logo.png"
          alt="Jeypore Cashew Manufacturers Association"
          className="hero-logo"
        />
        <div className="hero-eyebrow">Jeypore · Koraput District, Odisha</div>
        <h1 className="hero-title">
          Jeypore Cashew Manufacturers Association.
        </h1>
        <p className="hero-subtitle">
          A unified directory connecting Jeypore &amp; Koraput cashew processors with state and national cashew bodies across India.
        </p>

        {/* Spotlight Search */}
        <form className="hero-search-shell" onSubmit={handleHeroSubmit}>
          <div className="hero-search-top">
            <Search size={18} className="search-icon" />
            <input
              type="text"
              value={heroQuery}
              onChange={(e) => setHeroQuery(e.target.value)}
              placeholder={
                heroScope === 'local'
                  ? 'Search JCMA by industry, proprietor, Borigumma, mobile…'
                  : heroScope === 'aocpa'
                    ? 'Search AOCPA by name, Pass ID, Ganjam, Koraput, bank…'
                    : 'Search All India by company, city, state, PIN, mobile…'
              }
              aria-label="Quick directory search"
            />
          </div>

          <div className="hero-search-bottom">
            <div className="hero-scope-toggle" role="group" aria-label="Directory scope">
              <button
                type="button"
                className={heroScope === 'local' ? 'scope-btn active' : 'scope-btn'}
                onClick={() => setHeroScope('local')}
              >
                Local JCMA ({localMembers.length})
              </button>
              <button
                type="button"
                className={heroScope === 'national' ? 'scope-btn active' : 'scope-btn'}
                onClick={() => setHeroScope('national')}
              >
                All India ({nationalMembers.length})
              </button>
              <button
                type="button"
                className={heroScope === 'aocpa' ? 'scope-btn active' : 'scope-btn'}
                onClick={() => setHeroScope('aocpa')}
              >
                AOCPA ({aocpaMembers.length})
              </button>
            </div>

            <button type="submit" className="btn-primary">
              Search <ArrowRight size={15} />
            </button>
          </div>
        </form>

        {/* Clean Metrics Strip */}
        <div className="metrics-strip">
          <button
            type="button"
            className="metric-item"
            onClick={() => onNavigate('local')}
          >
            <div className="metric-value">{localMembers.length}</div>
            <div className="metric-label">JCMA Local Units</div>
            <div className="metric-sub">Master List · Dec 2026</div>
          </button>

          <button
            type="button"
            className="metric-item"
            onClick={() => onNavigate('local')}
          >
            <div className="metric-value">{topClusters.length}</div>
            <div className="metric-label">Koraput Clusters</div>
            <div className="metric-sub">Jeypore, Borigumma, Ambaguda</div>
          </button>

          <button
            type="button"
            className="metric-item"
            onClick={() => onNavigate('national')}
          >
            <div className="metric-value">{nationalMembers.length.toLocaleString()}</div>
            <div className="metric-label">All India Directory</div>
            <div className="metric-sub">AICA Edition 2025</div>
          </button>

          <button
            type="button"
            className="metric-item"
            onClick={() => onNavigate('aocpa')}
          >
            <div className="metric-value">{aocpaMembers.length}</div>
            <div className="metric-label">AOCPA Odisha</div>
            <div className="metric-sub">Processors, Farmers &amp; Partners</div>
          </button>

          <button
            type="button"
            className="metric-item"
            onClick={() => onNavigate('national')}
          >
            <div className="metric-value">{stateSet.size}</div>
            <div className="metric-label">States &amp; {assocList.length} Bodies</div>
            <div className="metric-sub">Pan-India Network</div>
          </button>
        </div>
      </section>

      {/* Bento Overview */}
      <section className="bento-row">
        <div className="bento-card">
          <div>
            <h2>Built for the Jeypore cashew ecosystem.</h2>
            <p className="panel-copy">
              The <strong>Jeypore Cashew Manufacturers Association (JCMA)</strong> brings together cashew processing units across Jeypore, Borigumma, Ambaguda, Rondapalli, Kotpad, Boipariguda, and Kundra in Koraput district, Odisha.
            </p>
            <p className="panel-copy">
              Alongside the <strong>All Odisha Cashew Processors Association (AOCPA)</strong> and the <strong>All India Cashew Association (AICA)</strong>, this portal makes verified local and national contacts easy to discover.
            </p>
          </div>
          <div className="panel-actions">
            <button className="btn-primary" onClick={() => onNavigate('local')}>
              Open Local Repository <ArrowRight size={15} />
            </button>
            <button className="btn-secondary" onClick={() => onNavigate('aocpa')}>
              AOCPA Odisha
            </button>
            <button className="btn-secondary" onClick={() => onNavigate('national')}>
              All India Directory
            </button>
          </div>
        </div>

        <div className="bento-card">
          <div>
            <h2>Koraput Clusters</h2>
            <p className="panel-copy">
              Select any regional hub to jump straight to its units in the Local Repository.
            </p>
          </div>
          <div className="cluster-pill-grid">
            {topClusters.map(([cluster, count]) => (
              <button
                key={cluster}
                className="cluster-chip"
                onClick={() => onQuickSearch('local', '', { cluster })}
              >
                <span>{cluster}</span>
                <span className="cluster-count">{count}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Member Spotlight */}
      <section className="section-block">
        <div className="section-head">
          <div>
            <h2>JCMA Members</h2>
            <p className="section-sub">
              Previewing {featuredLocal.length} of {localMembers.length} verified units in Jeypore &amp; Koraput
            </p>
          </div>
          <button className="btn-link" onClick={() => onNavigate('local')}>
            View all {localMembers.length} members <ArrowRight size={15} />
          </button>
        </div>

        <div className="preview-grid">
          {featuredLocal.map((m) => (
            <MemberCard key={m.id} member={m} isLocal compact />
          ))}
        </div>
      </section>

      {/* National Associations */}
      <section className="section-block">
        <div className="section-head">
          <div>
            <h2>All India Cashew Bodies</h2>
            <p className="section-sub">
              {nationalMembers.length.toLocaleString()} members across {assocList.length} associations in the AICA 2025 directory
            </p>
          </div>
          <button className="btn-link" onClick={() => onNavigate('national')}>
            Browse all <ArrowRight size={15} />
          </button>
        </div>

        <div className="assoc-grid">
          {assocList.map(([code, count]) => {
            const info = ASSOCIATION_DETAILS[code] || { name: code, state: 'India' };
            return (
              <button
                key={code}
                className="assoc-card"
                onClick={() => onQuickSearch('national', '', { association: code })}
              >
                <div className="assoc-top">
                  <span className="assoc-code">{code}</span>
                  <span className="assoc-count">{count}</span>
                </div>
                <div className="assoc-name">{info.name}</div>
                <div className="assoc-state">{info.state}</div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
