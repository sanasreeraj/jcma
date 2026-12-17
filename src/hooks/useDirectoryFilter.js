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
  const isNational = scope === 'national';
  const isAocpa = scope === 'aocpa';

  const [query, setQuery] = useState(initialQuery);
  const [clusterFilter, setClusterFilter] = useState(initialFilters.cluster || 'ALL');
  const [stateFilter, setStateFilter] = useState(initialFilters.state || 'ALL');
  const [assocFilter, setAssocFilter] = useState(initialFilters.association || 'ALL');
  const [activityFilter, setActivityFilter] = useState('ALL');

  const [categoryFilter, setCategoryFilter] = useState(initialFilters.category || 'ALL');
  const [zoneFilter, setZoneFilter] = useState(initialFilters.zone || 'ALL');
  const [districtFilter, setDistrictFilter] = useState(initialFilters.district || 'ALL');
  const [bankerFilter, setBankerFilter] = useState('ALL');

  const [sortBy, setSortBy] = useState(isNational ? 'companyName' : 'default');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setQuery(initialQuery || '');
    setClusterFilter(initialFilters.cluster || 'ALL');
    setStateFilter(initialFilters.state || 'ALL');
    setAssocFilter(initialFilters.association || 'ALL');
    setCategoryFilter(initialFilters.category || 'ALL');
    setZoneFilter(initialFilters.zone || 'ALL');
    setDistrictFilter(initialFilters.district || 'ALL');
    setPage(1);
  }, [
    initialQuery,
    initialFilters.cluster,
    initialFilters.state,
    initialFilters.association,
    initialFilters.category,
    initialFilters.zone,
    initialFilters.district,
  ]);

  const { clusters, states, associations, categories, zones, districts } = useMemo(() => {
    const clMap = {};
    const stMap = {};
    const asMap = {};
    const catMap = {};
    const znMap = {};
    const dtMap = {};

    for (const m of members) {
      if (m.cluster) clMap[m.cluster] = (clMap[m.cluster] || 0) + 1;
      if (m.state) stMap[m.state] = (stMap[m.state] || 0) + 1;
      if (m.association) asMap[m.association] = (asMap[m.association] || 0) + 1;
      if (m.category) catMap[m.category] = (catMap[m.category] || 0) + 1;
      if (m.zone) znMap[m.zone] = (znMap[m.zone] || 0) + 1;
      if (m.district) dtMap[m.district] = (dtMap[m.district] || 0) + 1;
    }
    const sortDesc = (map) => Object.entries(map).sort((a, b) => b[1] - a[1]);
    return {
      clusters: sortDesc(clMap),
      states: sortDesc(stMap),
      associations: sortDesc(asMap),
      categories: sortDesc(catMap),
      zones: sortDesc(znMap),
      districts: sortDesc(dtMap),
    };
  }, [members]);

  const filtered = useMemo(() => {
    const activityRule = ACTIVITY_FILTERS.find((f) => f.value === activityFilter);
    const list = members.filter((m) => {
      if (isLocal && clusterFilter !== 'ALL' && m.cluster !== clusterFilter) return false;

      if (isNational) {
        if (stateFilter !== 'ALL' && m.state !== stateFilter) return false;
        if (assocFilter !== 'ALL' && m.association !== assocFilter) return false;
        if (activityRule && !(m.activity || '').toLowerCase().includes(activityRule.match)) {
          return false;
        }
      }

      if (isAocpa) {
        if (categoryFilter !== 'ALL' && m.category !== categoryFilter) return false;
        if (zoneFilter !== 'ALL' && m.zone !== zoneFilter) return false;
        if (districtFilter !== 'ALL' && m.district !== districtFilter) return false;
        if (bankerFilter === 'WITH_BANKER' && !(m.supportingBanker || '').trim()) return false;
        if (bankerFilter === 'NO_BANKER' && (m.supportingBanker || '').trim()) return false;
      }

      return matchesQuery(m, query);
    });

    list.sort((a, b) => {
      if (sortBy === 'default') {
        if (isAocpa) return (a.passId || '').localeCompare(b.passId || '');
        return (a.slNo || 0) - (b.slNo || 0);
      }
      if (sortBy === 'name') {
        return (a.name || a.companyName || '').localeCompare(b.name || b.companyName || '');
      }
      if (sortBy === 'district') {
        return (a.district || '').localeCompare(b.district || '');
      }
      if (sortBy === 'category') {
        return (a.category || '').localeCompare(b.category || '');
      }
      if (sortBy === 'proprietor') {
        return (a.proprietor || '').localeCompare(b.proprietor || '');
      }
      if (sortBy === 'location') {
        const locA = isLocal ? a.address : `${a.state} ${a.city}`;
        const locB = isLocal ? b.address : `${b.state} ${b.city}`;
        return (locA || '').localeCompare(locB || '');
      }
      return (a.companyName || a.name || '').localeCompare(b.companyName || b.name || '');
    });

    return list;
  }, [
    members,
    isLocal,
    isNational,
    isAocpa,
    clusterFilter,
    stateFilter,
    assocFilter,
    activityFilter,
    categoryFilter,
    zoneFilter,
    districtFilter,
    bankerFilter,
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
    activityFilter !== 'ALL' ||
    categoryFilter !== 'ALL' ||
    zoneFilter !== 'ALL' ||
    districtFilter !== 'ALL' ||
    bankerFilter !== 'ALL';

  const clearAllFilters = () => {
    setQuery('');
    setClusterFilter('ALL');
    setStateFilter('ALL');
    setAssocFilter('ALL');
    setActivityFilter('ALL');
    setCategoryFilter('ALL');
    setZoneFilter('ALL');
    setDistrictFilter('ALL');
    setBankerFilter('ALL');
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
    categoryFilter,
    setCategoryFilter: (next) => {
      setCategoryFilter(next);
      setPage(1);
    },
    zoneFilter,
    setZoneFilter: (next) => {
      setZoneFilter(next);
      setPage(1);
    },
    districtFilter,
    setDistrictFilter: (next) => {
      setDistrictFilter(next);
      setPage(1);
    },
    bankerFilter,
    setBankerFilter: (next) => {
      setBankerFilter(next);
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
    categories,
    zones,
    districts,
    hasActiveFilters,
    clearAllFilters,
  };
}
