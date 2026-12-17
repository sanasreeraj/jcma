import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  FileSpreadsheet,
  FileText,
  Download,
  X,
} from 'lucide-react';
import { formatNationalLocation } from '../../utils/directory';
import { exportDirectory } from '../../utils/exportDirectory';
import { DIRECTORY_PAGE_SIZE, useDirectoryFilter } from '../../hooks/useDirectoryFilter';
import { createMember, deleteMember, updateMember } from '../../db/adminApi';
import PaginationBar from '../PaginationBar';
import ConfirmModal from '../ConfirmModal';
import MemberEditorModal from './MemberEditorModal';

export default function AdminDirectoryPanel({
  localMembers,
  nationalMembers,
  aocpaMembers = [],
  permissions = { local: true, national: true, aocpa: true, export: true },
  onDirectoryChanged,
}) {
  const allowedScopes = useMemo(() => {
    const list = [];
    if (permissions.local) list.push({ key: 'local', label: 'Local (JCMA)', count: localMembers.length });
    if (permissions.aocpa) list.push({ key: 'aocpa', label: 'AOCPA', count: aocpaMembers.length });
    if (permissions.national) {
      list.push({ key: 'national', label: 'All India (AICA)', count: nationalMembers.length });
    }
    return list;
  }, [permissions, localMembers.length, aocpaMembers.length, nationalMembers.length]);

  const [scope, setScope] = useState(() => allowedScopes[0]?.key || 'local');
  const [exporting, setExporting] = useState('');
  const [actionError, setActionError] = useState('');
  const [editorState, setEditorState] = useState({ open: false, member: null });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (allowedScopes.length > 0 && !allowedScopes.some((s) => s.key === scope)) {
      setScope(allowedScopes[0].key);
    }
  }, [allowedScopes, scope]);

  const activeList =
    scope === 'local' ? localMembers : scope === 'aocpa' ? aocpaMembers : nationalMembers;

  const {
    query,
    setQuery,
    clusterFilter,
    setClusterFilter,
    stateFilter,
    setStateFilter,
    categoryFilter,
    setCategoryFilter,
    zoneFilter,
    setZoneFilter,
    page,
    setPage,
    totalPages,
    filtered,
    pageItems,
    clusters,
    states,
    categories,
    zones,
    clearAllFilters,
  } = useDirectoryFilter(activeList, { scope });

  const activeGroupFilter =
    scope === 'local' ? clusterFilter : scope === 'aocpa' ? categoryFilter : stateFilter;
  const groupOptions =
    scope === 'local' ? clusters : scope === 'aocpa' ? categories : states;

  const filterSummary = useMemo(() => {
    const parts = [];
    if (activeGroupFilter !== 'ALL') parts.push(activeGroupFilter);
    if (scope === 'aocpa' && zoneFilter !== 'ALL') parts.push(`${zoneFilter} Zone`);
    if (query.trim()) parts.push(`Search: "${query.trim()}"`);
    return parts.length > 0 ? parts.join(' | ') : 'All records';
  }, [activeGroupFilter, scope, zoneFilter, query]);

  const handleScopeSwitch = (nextScope) => {
    setScope(nextScope);
    clearAllFilters();
    setActionError('');
  };

  const handleExport = async (format) => {
    if (filtered.length === 0 || !permissions.export) return;
    setExporting(format);
    setActionError('');
    try {
      await exportDirectory(format, filtered, scope, filterSummary);
    } catch (err) {
      setActionError(err.message || 'Export failed.');
    } finally {
      setExporting('');
    }
  };

  const handleSaveMember = async (form, existingId) => {
    if (existingId) {
      await updateMember(scope, existingId, form);
    } else {
      await createMember(scope, form);
    }
    await onDirectoryChanged();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError('');
    try {
      await deleteMember(scope, deleteTarget.id);
      setDeleteTarget(null);
      await onDirectoryChanged();
    } catch (err) {
      setActionError(err.message || 'Failed to delete member.');
    } finally {
      setDeleting(false);
    }
  };

  if (allowedScopes.length === 0) {
    return (
      <div className="empty-state">
        <h3>No Directory Permissions Assigned</h3>
        <p>Ask a superadmin to grant Local, AOCPA, or All India access to your account.</p>
      </div>
    );
  }

  return (
    <div className="admin-panel">
      <div className="admin-panel-bar">
        <div className="tab-bar">
          {allowedScopes.map((item) => (
            <button
              key={item.key}
              type="button"
              className={scope === item.key ? 'tab-btn active' : 'tab-btn'}
              onClick={() => handleScopeSwitch(item.key)}
            >
              <span>{item.label}</span>
              <span className="tab-count">{item.count}</span>
            </button>
          ))}
        </div>

        <div className="admin-export-group">
          {permissions.export && (
            <>
              <button
                type="button"
                className="btn-secondary"
                disabled={Boolean(exporting) || filtered.length === 0}
                onClick={() => handleExport('excel')}
              >
                <FileSpreadsheet size={15} />
                {exporting === 'excel' ? 'Generating...' : 'Excel (.xlsx)'}
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={Boolean(exporting) || filtered.length === 0}
                onClick={() => handleExport('csv')}
              >
                <Download size={15} /> CSV
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={Boolean(exporting) || filtered.length === 0}
                onClick={() => handleExport('pdf')}
              >
                <FileText size={15} />
                {exporting === 'pdf' ? 'Generating...' : 'PDF'}
              </button>
            </>
          )}
          <button
            type="button"
            className="btn-primary"
            onClick={() => setEditorState({ open: true, member: null })}
          >
            <Plus size={15} /> Add Member
          </button>
        </div>
      </div>

      {actionError && <div className="form-error">{actionError}</div>}

      <div className="toolbar-card">
        <div className="search-row">
          <div className="search-input-box">
            <Search size={17} className="search-icon" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                scope === 'aocpa'
                  ? 'Search name, Pass ID, mobile, email, district, banker...'
                  : 'Search name, proprietor, phone, location...'
              }
            />
            {query && (
              <button
                type="button"
                className="clear-btn"
                onClick={() => setQuery('')}
                aria-label="Clear"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <select
            className="sort-select"
            value={activeGroupFilter}
            onChange={(e) => {
              if (scope === 'local') setClusterFilter(e.target.value);
              else if (scope === 'aocpa') setCategoryFilter(e.target.value);
              else setStateFilter(e.target.value);
            }}
          >
            <option value="ALL">
              {scope === 'local'
                ? `All Areas (${groupOptions.length})`
                : scope === 'aocpa'
                  ? `All Categories (${groupOptions.length})`
                  : `All States (${groupOptions.length})`}
            </option>
            {groupOptions.map(([name, cnt]) => (
              <option key={name} value={name}>
                {name} ({cnt})
              </option>
            ))}
          </select>

          {scope === 'aocpa' && (
            <select
              className="sort-select"
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
            >
              <option value="ALL">All Zones ({zones.length})</option>
              {zones.map(([zn, cnt]) => (
                <option key={zn} value={zn}>
                  {zn} ({cnt})
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="results-bar">
          <span>
            Showing{' '}
            <strong>
              {filtered.length === 0 ? 0 : (page - 1) * DIRECTORY_PAGE_SIZE + 1}–
              {Math.min(page * DIRECTORY_PAGE_SIZE, filtered.length)}
            </strong>{' '}
            of <strong>{filtered.length.toLocaleString()}</strong> records (exports include all{' '}
            {filtered.length.toLocaleString()} matching rows)
          </span>
        </div>
      </div>

      <div className="table-scroll-wrap">
        <table className="dir-table">
          <thead>
            <tr>
              <th>{scope === 'local' ? 'Area' : scope === 'aocpa' ? 'Pass ID' : 'Body'}</th>
              <th>{scope === 'aocpa' ? 'Name' : 'Company Name'}</th>
              <th>{scope === 'aocpa' ? 'Category' : 'Proprietor'}</th>
              <th>{scope === 'aocpa' ? 'Zone / District' : 'Location'}</th>
              {scope === 'aocpa' && <th>Supporting Banker</th>}
              <th>Mobile</th>
              <th className="th-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {pageItems.map((m) => (
              <tr key={m.id}>
                <td>
                  {scope === 'local' ? (
                    <span className="cluster-tag">{m.cluster}</span>
                  ) : scope === 'aocpa' ? (
                    <span className="cluster-tag tabular-nums">{m.passId}</span>
                  ) : (
                    <span className="assoc-badge">{m.association}</span>
                  )}
                </td>
                <td className="td-strong">{scope === 'aocpa' ? m.name : m.companyName}</td>
                <td>
                  {scope === 'aocpa' ? (
                    <span className="assoc-badge">{m.category}</span>
                  ) : (
                    m.proprietor || <span className="muted-dash">—</span>
                  )}
                </td>
                <td>
                  {scope === 'local'
                    ? m.address
                    : scope === 'aocpa'
                      ? [m.zone, m.district].filter(Boolean).join(' · ')
                      : formatNationalLocation(m)}
                </td>
                {scope === 'aocpa' && (
                  <td>{m.supportingBanker || <span className="muted-dash">—</span>}</td>
                )}
                <td className="tabular-nums">{m.mobile || <span className="muted-dash">—</span>}</td>
                <td>
                  <div className="admin-row-actions">
                    <button
                      type="button"
                      className="icon-chip"
                      onClick={() => setEditorState({ open: true, member: m })}
                      title="Edit member"
                    >
                      <Pencil size={13} /> Edit
                    </button>
                    <button
                      type="button"
                      className="icon-chip danger"
                      onClick={() => setDeleteTarget(m)}
                      title="Delete member"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <PaginationBar page={page} totalPages={totalPages} onPageChange={setPage} />

      <MemberEditorModal
        isOpen={editorState.open}
        scope={scope}
        member={editorState.member}
        onClose={() => setEditorState({ open: false, member: null })}
        onSave={handleSaveMember}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Member"
        message={
          deleteTarget
            ? `Are you sure you want to permanently remove "${
                deleteTarget.companyName || deleteTarget.name
              }" from the ${
                scope === 'local' ? 'Local' : scope === 'aocpa' ? 'AOCPA' : 'All India'
              } directory?`
            : ''
        }
        confirmLabel="Delete Member"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
