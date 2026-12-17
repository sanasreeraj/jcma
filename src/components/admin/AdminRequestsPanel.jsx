import React, { useState } from 'react';
import { Check, XCircle, Trash2 } from 'lucide-react';
import { deleteChangeRequest, reviewChangeRequest } from '../../db/adminApi';

const SCOPE_LABELS = {
  local: 'Local (JCMA)',
  national: 'All India',
  aocpa: 'AOCPA (Odisha)',
};

export default function AdminRequestsPanel({
  requests,
  localMembers,
  nationalMembers,
  aocpaMembers = [],
  permissions = { local: true, national: true, aocpa: true },
  onUpdated,
}) {
  const [statusFilter, setStatusFilter] = useState('pending');
  const [busyId, setBusyId] = useState('');
  const [targetOverrides, setTargetOverrides] = useState({});
  const [noteOverrides, setNoteOverrides] = useState({});
  const [error, setError] = useState('');

  const filtered = requests.filter((r) =>
    statusFilter === 'all' ? true : r.status === statusFilter
  );

  const handleReview = async (req, action) => {
    setBusyId(req.id);
    setError('');
    try {
      await reviewChangeRequest({
        id: req.id,
        action,
        adminNote: noteOverrides[req.id] || '',
        targetMemberId: targetOverrides[req.id] ?? req.targetMemberId ?? '',
      });
      await onUpdated(action === 'approve');
    } catch (err) {
      setError(err.message || 'Could not process request.');
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (id) => {
    setBusyId(id);
    setError('');
    try {
      await deleteChangeRequest(id);
      await onUpdated(false);
    } catch (err) {
      setError(err.message || 'Could not delete request.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="admin-panel">
      <div className="admin-panel-bar">
        <div className="cluster-filter-pills">
          {['pending', 'approved', 'rejected', 'all'].map((st) => {
            const count =
              st === 'all'
                ? requests.length
                : requests.filter((r) => r.status === st).length;
            return (
              <button
                key={st}
                type="button"
                className={statusFilter === st ? 'filter-pill active' : 'filter-pill'}
                onClick={() => setStatusFilter(st)}
              >
                {st[0].toUpperCase() + st.slice(1)} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {error && <div className="form-error">{error}</div>}

      {filtered.length === 0 ? (
        <div className="empty-state">
          <h3>No {statusFilter === 'all' ? '' : statusFilter} requests</h3>
          <p>Requests submitted from the public Contact tab appear here for approval.</p>
        </div>
      ) : (
        <div className="admin-requests-list">
          {filtered.map((req) => {
            const sourceMembers =
              req.scope === 'local'
                ? localMembers
                : req.scope === 'aocpa'
                  ? aocpaMembers
                  : nationalMembers;
            const selectedTarget =
              targetOverrides[req.id] !== undefined
                ? targetOverrides[req.id]
                : req.targetMemberId || '';
            const canApplyScope = Boolean(permissions?.[req.scope]);

            return (
              <div key={req.id} className="request-card">
                <div className="request-card-head">
                  <div className="request-badges">
                    <span className={`req-type-badge type-${req.requestType}`}>
                      {req.requestType.toUpperCase()}
                    </span>
                    <span className="assoc-badge">
                      {SCOPE_LABELS[req.scope] || req.scope}
                    </span>
                    <span className={`req-status-badge status-${req.status}`}>
                      {req.status}
                    </span>
                  </div>
                  <span className="req-date">
                    {new Date(req.createdAt).toLocaleString('en-IN')}
                  </span>
                </div>

                <h3 className="request-company">{req.companyName}</h3>

                <div className="request-meta-grid">
                  {req.passId && (
                    <div>
                      <strong>Pass ID:</strong> {req.passId}
                    </div>
                  )}
                  {req.category && (
                    <div>
                      <strong>Category:</strong> {req.category}
                    </div>
                  )}
                  {req.proprietor && (
                    <div>
                      <strong>Proprietor:</strong> {req.proprietor}
                    </div>
                  )}
                  {req.mobile && (
                    <div>
                      <strong>Mobile:</strong> {req.mobile}
                    </div>
                  )}
                  {(req.cluster || req.zone || req.district || req.city || req.state) && (
                    <div>
                      <strong>Location:</strong>{' '}
                      {[req.cluster, req.zone, req.district, req.city, req.state, req.pin]
                        .filter(Boolean)
                        .join(', ')}
                    </div>
                  )}
                  {req.address && (
                    <div>
                      <strong>Address:</strong> {req.address}
                    </div>
                  )}
                  {req.supportingBanker && (
                    <div>
                      <strong>Supporting Banker:</strong> {req.supportingBanker}
                    </div>
                  )}
                  {req.activity && (
                    <div>
                      <strong>Activity:</strong> {req.activity}
                    </div>
                  )}
                  {(req.email || req.website) && (
                    <div>
                      <strong>Web / Email:</strong>{' '}
                      {[req.email, req.website].filter(Boolean).join(' · ')}
                    </div>
                  )}
                </div>

                {req.notes && (
                  <div className="request-notes">
                    <strong>Notes:</strong> {req.notes}
                  </div>
                )}

                {(req.requesterName || req.requesterContact) && (
                  <div className="request-submitter">
                    Submitted by:{' '}
                    {[req.requesterName, req.requesterContact].filter(Boolean).join(' · ')}
                  </div>
                )}

                {req.status === 'pending' ? (
                  <div className="request-review-box">
                    {req.requestType !== 'add' && (
                      <select
                        value={selectedTarget}
                        onChange={(e) =>
                          setTargetOverrides((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        aria-label="Target member record"
                      >
                        <option value="">-- Select target member record --</option>
                        {sourceMembers.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.companyName || m.name}
                            {m.passId ? ` (${m.passId})` : m.proprietor ? ` (${m.proprietor})` : ''}
                          </option>
                        ))}
                      </select>
                    )}

                    <input
                      type="text"
                      value={noteOverrides[req.id] || ''}
                      onChange={(e) =>
                        setNoteOverrides((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder="Optional admin remark..."
                    />

                    <div className="request-actions">
                      <button
                        type="button"
                        className="btn-primary"
                        disabled={busyId === req.id || !canApplyScope}
                        onClick={() => handleReview(req, 'approve')}
                        title={
                          canApplyScope
                            ? 'Approve and update database'
                            : `Requires ${req.scope} directory permission`
                        }
                      >
                        <Check size={14} /> Approve &amp; Apply
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={busyId === req.id}
                        onClick={() => handleReview(req, 'reject')}
                      >
                        <XCircle size={14} /> Reject
                      </button>
                      <button
                        type="button"
                        className="icon-chip danger"
                        disabled={busyId === req.id}
                        onClick={() => handleDelete(req.id)}
                        title="Delete request"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="request-reviewed-foot">
                    <span>
                      Reviewed by <strong>{req.reviewedBy || 'admin'}</strong>
                      {req.adminNote ? ` — "${req.adminNote}"` : ''}
                    </span>
                    <button
                      type="button"
                      className="icon-chip danger"
                      disabled={busyId === req.id}
                      onClick={() => handleDelete(req.id)}
                      title="Delete archived request"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
