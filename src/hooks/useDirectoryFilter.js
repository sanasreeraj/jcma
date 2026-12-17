import { useEffect, useMemo, useState } from 'react';
import { matchesQuery } from '../utils/directory';

export const DIRECTORY_PAGE_SIZE = 30;

export const ACTIVITY_FILTERS = [
  { value: 'processor', label: 'Processors', match: 'process' },
  { value: 'exporter', label: 'Exporters', match: 'export' },
  { value: 'trader', label: 'Traders', match: 'trad' },
  { value: 'importer', label: 'Importers', match: 'import' },
  { value: 'broker', label: 'Brokers', match: 'brok' },
  { value: 'agent', label: 'Agents', match: 'agent' },
];

/**
 * Shared filtering, sorting, grouping, and pagination hook for public and admin directories.
 */
export function useDirectoryFilter(
  members,
  { scope, initialQuery = '', initialFilters = {} }
) {
  const isLocal = scope === 'local';
  const [query, setQuery] = useState(initialQuery);
  const [clusterFilter, setClusterFilter] = useState(initialFilters.cluster || 'ALL');
  const [stateFilter, setStateFilter] = useState(initialFilters.state || 'ALL');
  const [assocFilter, setAssocFilter] = useState(initialFilters.association || 'ALL');
  const [activityFilter, setActivityFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState(isLocal ? 'default' : 'companyName');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setQuery(initialQuery || '');
    setClusterFilter(initialFilters.cluster || 'ALL');
    setStateFilter(initialFilters.state || 'ALL');
    setAssocFilter(initialFilters.association || 'ALL');
    setPage(1);
  }, [initialQuery, initialFilters.cluster, initialFilters.state, initialFilters.association]);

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

  const totalPages = Math.max(1, Math.ceil(filtered.length / DIRECTORY_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(() => {
    const start = (safePage - 1) * DIRECTORY_PAGE_SIZE;
    return filtered.slice(start, start + DIRECTORY_PAGE_SIZE);
  }, [filtered, safePage]);

  const hasActiveFilters =
    query.trim() !== '' ||
    clusterFilter !== 'ALL' ||
    stateFilter !== 'ALL' ||
    assocFilter !== 'ALL' ||
    activityFilter !== 'ALL';

  const clearAllFilters = () => {
    setQuery('');
    setClusterFilter('ALL');
    setStateFilter('ALL');
    setAssocFilter('ALL');
    setActivityFilter('ALL');
    setPage(1);
  };

  return {
    query,
    setQuery: (next) => {
      setQuery(next);
      setPage(1);
    },
    clusterFilter,
    setClusterFilter: (next) => {
      setClusterFilter(next);
      setPage(1);
    },
    stateFilter,
    setStateFilter: (next) => {
      setStateFilter(next);
      setPage(1);
    },
    assocFilter,
    setAssocFilter: (next) => {
      setAssocFilter(next);
      setPage(1);
    },
    activityFilter,
    setActivityFilter: (next) => {
      setActivityFilter(next);
      setPage(1);
    },
    sortBy,
    setSortBy,
    page: safePage,
    setPage,
    totalPages,
    filtered,
    pageItems,
    clusters,
    states,
    associations,
    hasActiveFilters,
    clearAllFilters,
  };
}
