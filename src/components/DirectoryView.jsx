import React, { useEffect, useRef, useState } from 'react';
import {
  Search,
  X,
  LayoutGrid,
  Table as TableIcon,
  FileEdit,
  Filter,
} from 'lucide-react';
import {
  ACTIVITY_FILTERS,
  DIRECTORY_PAGE_SIZE,
  useDirectoryFilter,
} from '../hooks/useDirectoryFilter';
import MemberCard from './MemberCard';
import MemberTable from './MemberTable';
import PaginationBar from './PaginationBar';

const HEADER_COPY = {
  local: {
    kicker: 'Local Repository · JCMA Master List (Dec 2026)',
    title: 'JCMA Local Member Directory',
    subtitle:
      'Search across all Jeypore & Koraput cashew units by industry name, proprietor, mobile/WhatsApp number, or location.',
    placeholder:
      'Search anything: industry name, proprietor, mobile number, Borigumma, Ambaguda... (Press /)',
  },
  national: {
    kicker: 'National Repository · All India Cashew Association (2025)',
    title: 'All India Cashew Directory',
    subtitle:
      'Search across 1,300+ cashew processors, exporters, traders, and state associations across India.',
    placeholder:
      'Search anything: company, proprietor, mobile, address, city, state, PIN, email, processor... (Press /)',
  },
  aocpa: {
    kicker: 'State Association · All Odisha Cashew Processors Association',
    title: 'AOCPA Directory',
    subtitle:
      'Search registered processors, farmers, government officials, and sponsors across Odisha zones, districts, and supporting banks.',
    placeholder:
      'Search anything: name, Pass ID (GE-CS-...), mobile, email, Ganjam, Koraput, Union Bank... (Press /)',
  },
};

export default function DirectoryView({
  mode,
  members,
  initialQuery = '',
  initialFilters = {},
  onRequestChange,
}) {
  const isLocal = mode === 'local';
  const isAocpa = mode === 'aocpa';
  const copy = HEADER_COPY[mode] || HEADER_COPY.local;

  const [viewMode, setViewMode] = useState('cards');
  const [copiedKey, setCopiedKey] = useState('');
  const copyTimerRef = useRef(null);
  const searchInputRef = useRef(null);
  const topRef = useRef(null);

  const {
    query,
    setQuery,
    clusterFilter,
    setClusterFilter,
    stateFilter,
    setStateFilter,
    assocFilter,
    setAssocFilter,
    activityFilter,
    setActivityFilter,
    categoryFilter,
    setCategoryFilter,
    zoneFilter,
    setZoneFilter,
    districtFilter,
    setDistrictFilter,
    bankerFilter,
    setBankerFilter,
    sortBy,
    setSortBy,
    page,
    setPage,
    totalPages,
    filtered,
    pageItems,
    clusters,
    states,
    associations,
    categories,
    zones,
    districts,
    hasActiveFilters,
    clearAllFilters,
  } = useDirectoryFilter(members, { scope: mode, initialQuery, initialFilters });

  const goToPage = (nextPage) => {
    setPage(nextPage);
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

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

  const handleCopy = (textToCopy, key) => {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(textToCopy);
    setCopiedKey(key);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedKey(''), 1500);
  };

  return (
    <div className="directory-container" ref={topRef}>
      <div className="dir-header">
        <div>
          <div className="dir-kicker">{copy.kicker}</div>
          <h1 className="dir-title">{copy.title}</h1>
          <p className="dir-subtitle">{copy.subtitle}</p>
        </div>

        {onRequestChange && (
          <div className="dir-header-actions">
            <button type="button" className="btn-secondary" onClick={onRequestChange}>
              <FileEdit size={15} /> Request Add / Change
            </button>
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
              onChange={(e) => setQuery(e.target.value)}
              placeholder={copy.placeholder}
              aria-label="Search directory"
            />
            {query && (
              <button
                type="button"
                className="clear-btn"
                onClick={() => setQuery('')}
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
          {isLocal && (
            <div className="cluster-filter-pills">
              <button
                type="button"
                className={clusterFilter === 'ALL' ? 'filter-pill active' : 'filter-pill'}
                onClick={() => setClusterFilter('ALL')}
              >
                All Areas ({members.length})
              </button>
              {clusters.map(([cl, cnt]) => (
                <button
                  key={cl}
                  type="button"
                  className={clusterFilter === cl ? 'filter-pill active' : 'filter-pill'}
                  onClick={() => setClusterFilter(cl)}
                >
                  {cl} ({cnt})
                </button>
              ))}
            </div>
          )}

          {mode === 'national' && (
            <div className="national-selects">
              <div className="select-wrap">
                <Filter size={14} />
                <select
                  value={stateFilter}
                  onChange={(e) => setStateFilter(e.target.value)}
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
                  onChange={(e) => setAssocFilter(e.target.value)}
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
                  onChange={(e) => setActivityFilter(e.target.value)}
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

          {isAocpa && (
            <div className="aocpa-filters-col">
              <div className="cluster-filter-pills">
                <button
                  type="button"
                  className={categoryFilter === 'ALL' ? 'filter-pill active' : 'filter-pill'}
                  onClick={() => setCategoryFilter('ALL')}
                >
                  All Categories ({members.length})
                </button>
                {categories.map(([cat, cnt]) => (
                  <button
                    key={cat}
                    type="button"
                    className={categoryFilter === cat ? 'filter-pill active' : 'filter-pill'}
                    onClick={() => setCategoryFilter(cat)}
                  >
                    {cat} ({cnt})
                  </button>
                ))}
              </div>

              <div className="national-selects">
                <div className="select-wrap">
                  <Filter size={14} />
                  <select
                    value={zoneFilter}
                    onChange={(e) => setZoneFilter(e.target.value)}
                    aria-label="Filter by zone"
                  >
                    <option value="ALL">All Zones ({zones.length})</option>
                    {zones.map(([zn, cnt]) => (
                      <option key={zn} value={zn}>
                        {zn} ({cnt})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="select-wrap">
                  <select
                    value={districtFilter}
                    onChange={(e) => setDistrictFilter(e.target.value)}
                    aria-label="Filter by district"
                  >
                    <option value="ALL">All Districts ({districts.length})</option>
                    {districts.map(([dt, cnt]) => (
                      <option key={dt} value={dt}>
                        {dt} ({cnt})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="select-wrap">
                  <select
                    value={bankerFilter}
                    onChange={(e) => setBankerFilter(e.target.value)}
                    aria-label="Filter by supporting banker"
                  >
                    <option value="ALL">All Banker Status</option>
                    <option value="WITH_BANKER">Supporting Banker Listed</option>
                    <option value="NO_BANKER">No Banker Listed</option>
                  </select>
                </div>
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
              {isAocpa ? (
                <>
                  <option value="default">Sort: Pass ID</option>
                  <option value="name">Sort: Name (A–Z)</option>
                  <option value="district">Sort: District (A–Z)</option>
                  <option value="category">Sort: Category</option>
                </>
              ) : (
                <>
                  <option value="companyName">Sort: Company Name (A–Z)</option>
                  <option value="proprietor">Sort: Proprietor (A–Z)</option>
                  <option value="location">Sort: Location (A–Z)</option>
                </>
              )}
            </select>
          </div>
        </div>

        <div className="results-bar">
          <span>
            Showing{' '}
            <strong>
              {filtered.length === 0 ? 0 : (page - 1) * DIRECTORY_PAGE_SIZE + 1}–
              {Math.min(page * DIRECTORY_PAGE_SIZE, filtered.length)}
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
            Try searching with a shorter keyword, partial mobile number, village/city/district name,
            or clear active filters.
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
              mode={mode}
              query={query}
              copiedKey={copiedKey}
              onCopy={handleCopy}
            />
          ))}
        </div>
      ) : (
        <MemberTable
          members={pageItems}
          mode={mode}
          query={query}
          copiedKey={copiedKey}
          onCopy={handleCopy}
        />
      )}

      <PaginationBar page={page} totalPages={totalPages} onPageChange={goToPage} />
    </div>
  );
}
