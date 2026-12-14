import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  X,
  LayoutGrid,
  Table as TableIcon,
  Plus,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Filter,
} from 'lucide-react';
import { matchesQuery } from '../utils/directory';
import MemberCard from './MemberCard';
import MemberTable from './MemberTable';

const PAGE_SIZE = 30;

const ACTIVITY_FILTERS = [
  { value: 'processor', label: 'Processors', match: 'process' },
  { value: 'exporter', label: 'Exporters', match: 'export' },
  { value: 'trader', label: 'Traders', match: 'trad' },
  { value: 'importer', label: 'Importers', match: 'import' },
  { value: 'broker', label: 'Brokers', match: 'brok' },
  { value: 'agent', label: 'Agents', match: 'agent' },
];

export default function DirectoryView({
  mode,
  members,
  initialQuery = '',
  initialFilters = {},
  onAddLocalMember,
  onResetLocalDb,
  hasCustomLocal,
}) {
  const isLocal = mode === 'local';

  const [query, setQuery] = useState(initialQuery);
  const [clusterFilter, setClusterFilter] = useState(initialFilters.cluster || 'ALL');
  const [stateFilter, setStateFilter] = useState(initialFilters.state || 'ALL');
  const [assocFilter, setAssocFilter] = useState(initialFilters.association || 'ALL');
  const [activityFilter, setActivityFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState(isLocal ? 'default' : 'companyName');
  const [viewMode, setViewMode] = useState('cards');
  const [page, setPage] = useState(1);
  const [copiedKey, setCopiedKey] = useState('');
  const copyTimerRef = useRef(null);
  const searchInputRef = useRef(null);
  const topRef = useRef(null);

  const goToPage = (nextPage) => {
    setPage(nextPage);
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    setQuery(initialQuery || '');
    setClusterFilter(initialFilters.cluster || 'ALL');
    setStateFilter(initialFilters.state || 'ALL');
    setAssocFilter(initialFilters.association || 'ALL');
    setPage(1);
  }, [initialQuery, initialFilters.cluster, initialFilters.state, initialFilters.association]);

  useEffect(() => {
    const onKey = (e) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'SELECT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const { clusters, states, associations } = useMemo(() => {
    const clMap = {};
    const stMap = {};
    const asMap = {};
    for (const m of members) {
      if (m.cluster) clMap[m.cluster] = (clMap[m.cluster] || 0) + 1;
      if (m.state) stMap[m.state] = (stMap[m.state] || 0) + 1;
      if (m.association) asMap[m.association] = (asMap[m.association] || 0) + 1;
    }
    return {
      clusters: Object.entries(clMap).sort((a, b) => b[1] - a[1]),
      states: Object.entries(stMap).sort((a, b) => b[1] - a[1]),
      associations: Object.entries(asMap).sort((a, b) => b[1] - a[1]),
    };
  }, [members]);

  const filtered = useMemo(() => {
    const activityRule = ACTIVITY_FILTERS.find((f) => f.value === activityFilter);
    const list = members.filter((m) => {
      if (isLocal && clusterFilter !== 'ALL' && m.cluster !== clusterFilter) return false;
      if (!isLocal) {
        if (stateFilter !== 'ALL' && m.state !== stateFilter) return false;
        if (assocFilter !== 'ALL' && m.association !== assocFilter) return false;
        if (activityRule && !(m.activity || '').toLowerCase().includes(activityRule.match)) {
          return false;
        }
      }
      return matchesQuery(m, query);
    });

    list.sort((a, b) => {
      if (sortBy === 'default') return (a.slNo || 0) - (b.slNo || 0);
      if (sortBy === 'proprietor') {
        return (a.proprietor || '').localeCompare(b.proprietor || '');
      }
      if (sortBy === 'location') {
        const locA = isLocal ? a.address : `${a.state} ${a.city}`;
        const locB = isLocal ? b.address : `${b.state} ${b.city}`;
        return (locA || '').localeCompare(locB || '');
      }
      return (a.companyName || '').localeCompare(b.companyName || '');
    });

    return list;
  }, [
    members,
    isLocal,
    clusterFilter,
    stateFilter,
    assocFilter,
    activityFilter,
    query,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const handleCopy = (textToCopy, key) => {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(textToCopy);
    setCopiedKey(key);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedKey(''), 1500);
  };

  const clearAllFilters = () => {
    setQuery('');
    setClusterFilter('ALL');
    setStateFilter('ALL');
    setAssocFilter('ALL');
    setActivityFilter('ALL');
    setPage(1);
  };

  const hasActiveFilters =
    query.trim() !== '' ||
    clusterFilter !== 'ALL' ||
    stateFilter !== 'ALL' ||
    assocFilter !== 'ALL' ||
    activityFilter !== 'ALL';

  const pageNumbers = useMemo(
    () =>
      Array.from({ length: totalPages }, (_, i) => i + 1)
        .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 2)
        .reduce((acc, p, idx, arr) => {
          if (idx > 0 && p - arr[idx - 1] > 1) acc.push('...');
          acc.push(p);
          return acc;
        }, []),
    [totalPages, safePage]
  );

  return (
    <div className="directory-container" ref={topRef}>
      <div className="dir-header">
        <div>
          <div className="dir-kicker">
            {isLocal
              ? 'Local Repository · JCMA Master List (Dec 2026)'
              : 'National Repository · All India Cashew Association (2025)'}
          </div>
          <h1 className="dir-title">
            {isLocal ? 'JCMA Local Member Directory' : 'All India Cashew Directory'}
          </h1>
          <p className="dir-subtitle">
            {isLocal
              ? 'Search across all Jeypore & Koraput cashew units by industry name, proprietor, mobile/WhatsApp number, or location.'
              : 'Search across 1,300+ cashew processors, exporters, traders, and state associations across India.'}
          </p>
        </div>

        {isLocal && (onAddLocalMember || (hasCustomLocal && onResetLocalDb)) && (
          <div className="dir-header-actions">
            {onAddLocalMember && (
              <button type="button" className="btn-primary" onClick={onAddLocalMember}>
                <Plus size={16} /> Add Member
              </button>
            )}
            {hasCustomLocal && onResetLocalDb && (
              <button
                type="button"
                className="btn-secondary"
                onClick={onResetLocalDb}
                title="Restore original JCMA Master List"
              >
                <RotateCcw size={15} /> Reset
              </button>
            )}
          </div>
        )}
      </div>

      <div className="toolbar-card">
        <div className="search-row">
          <div className="search-input-box">
            <Search size={18} className="search-icon" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder={
                isLocal
                  ? 'Search anything: industry name, proprietor, mobile number, Borigumma, Ambaguda... (Press /)'
                  : 'Search anything: company, proprietor, mobile, address, city, state, PIN, email, processor... (Press /)'
              }
              aria-label="Search directory"
            />
            {query && (
              <button
                type="button"
                className="clear-btn"
                onClick={() => {
                  setQuery('');
                  setPage(1);
                }}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="view-toggle" role="group" aria-label="View mode">
            <button
              type="button"
              className={viewMode === 'cards' ? 'toggle-btn active' : 'toggle-btn'}
              onClick={() => setViewMode('cards')}
              title="Card Grid View"
            >
              <LayoutGrid size={16} /> Cards
            </button>
            <button
              type="button"
              className={viewMode === 'table' ? 'toggle-btn active' : 'toggle-btn'}
              onClick={() => setViewMode('table')}
              title="Compact Table View"
            >
              <TableIcon size={16} /> Table
            </button>
          </div>
        </div>

        <div className="filters-row">
          {isLocal ? (
            <div className="cluster-filter-pills">
              <button
                type="button"
                className={clusterFilter === 'ALL' ? 'filter-pill active' : 'filter-pill'}
                onClick={() => {
                  setClusterFilter('ALL');
                  setPage(1);
                }}
              >
                All Areas ({members.length})
              </button>
              {clusters.map(([cl, cnt]) => (
                <button
                  key={cl}
                  type="button"
                  className={clusterFilter === cl ? 'filter-pill active' : 'filter-pill'}
                  onClick={() => {
                    setClusterFilter(cl);
                    setPage(1);
                  }}
                >
                  {cl} ({cnt})
                </button>
              ))}
            </div>
          ) : (
            <div className="national-selects">
              <div className="select-wrap">
                <Filter size={14} />
                <select
                  value={stateFilter}
                  onChange={(e) => {
                    setStateFilter(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by state"
                >
                  <option value="ALL">All States ({states.length})</option>
                  {states.map(([st, cnt]) => (
                    <option key={st} value={st}>
                      {st} ({cnt})
                    </option>
                  ))}
                </select>
              </div>

              <div className="select-wrap">
                <select
                  value={assocFilter}
                  onChange={(e) => {
                    setAssocFilter(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by association"
                >
                  <option value="ALL">All Associations ({associations.length})</option>
                  {associations.map(([as, cnt]) => (
                    <option key={as} value={as}>
                      {as} ({cnt})
                    </option>
                  ))}
                </select>
              </div>

              <div className="select-wrap">
                <select
                  value={activityFilter}
                  onChange={(e) => {
                    setActivityFilter(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by business activity"
                >
                  <option value="ALL">All Activities</option>
                  {ACTIVITY_FILTERS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="sort-and-count">
            <select
              className="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort directory"
            >
              {isLocal && <option value="default">Sort: Default Order</option>}
              <option value="companyName">Sort: Company Name (A–Z)</option>
              <option value="proprietor">Sort: Proprietor (A–Z)</option>
              <option value="location">Sort: Location (A–Z)</option>
            </select>
          </div>
        </div>

        <div className="results-bar">
          <span>
            Showing{' '}
            <strong>
              {filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filtered.length)}
            </strong>{' '}
            of <strong>{filtered.length.toLocaleString()}</strong> matching{' '}
            {filtered.length === 1 ? 'record' : 'records'}
            {filtered.length !== members.length &&
              ` (filtered from ${members.length.toLocaleString()})`}
          </span>

          {hasActiveFilters && (
            <button type="button" className="btn-clear-inline" onClick={clearAllFilters}>
              <X size={14} /> Clear all filters
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <Search size={36} />
          <h3>No matching members found</h3>
          <p>
            Try searching with a shorter keyword, partial mobile number, village/city name, or clear active filters.
          </p>
          <button type="button" className="btn-primary" onClick={clearAllFilters}>
            Reset Search &amp; Filters
          </button>
        </div>
      ) : viewMode === 'cards' ? (
        <div className="directory-grid">
          {pageItems.map((m) => (
            <MemberCard
              key={m.id}
              member={m}
              isLocal={isLocal}
              query={query}
              copiedKey={copiedKey}
              onCopy={handleCopy}
            />
          ))}
        </div>
      ) : (
        <MemberTable
          members={pageItems}
          isLocal={isLocal}
          query={query}
          copiedKey={copiedKey}
          onCopy={handleCopy}
        />
      )}

      {totalPages > 1 && (
        <div className="pagination-bar">
          <button
            type="button"
            className="page-btn"
            disabled={safePage <= 1}
            onClick={() => goToPage(Math.max(1, safePage - 1))}
          >
            <ChevronLeft size={16} /> Prev
          </button>

          <div className="page-numbers">
            {pageNumbers.map((item, idx) =>
              item === '...' ? (
                <span key={`dots-${idx}`} className="page-dots">
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  className={item === safePage ? 'page-num active' : 'page-num'}
                  onClick={() => goToPage(item)}
                >
                  {item}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            className="page-btn"
            disabled={safePage >= totalPages}
            onClick={() => goToPage(Math.min(totalPages, safePage + 1))}
          >
            Next <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
