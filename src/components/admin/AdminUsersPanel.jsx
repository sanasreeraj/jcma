import React, { useState } from 'react';
import { UserPlus, Trash2, KeyRound, SlidersHorizontal, Save, X } from 'lucide-react';
import {
  changeAdminPassword,
  createAdmin,
  deleteAdmin,
  updateAdminPermissions,
} from '../../db/adminApi';
import ConfirmModal from '../ConfirmModal';

const PERMISSION_DEFS = [
  { key: 'local', label: 'Local Directory' },
  { key: 'aocpa', label: 'AOCPA Directory' },
  { key: 'national', label: 'All India Directory' },
  { key: 'requests', label: 'Review Requests' },
  { key: 'export', label: 'Excel / CSV / PDF Exports' },
  { key: 'admins', label: 'Manage Admins' },
];

const DEFAULT_PERMS = {
  local: true,
  aocpa: true,
  national: true,
  requests: true,
  export: true,
  admins: false,
};

function PermissionCheckboxes({ role, permissions, onChange }) {
  const isSuper = role === 'superadmin';
  return (
    <div className="permissions-box">
      <div className="permissions-title">
        Permission Rights {isSuper && <span>(Super Admin has full access)</span>}
      </div>
      <div className="permissions-grid">
        {PERMISSION_DEFS.map((item) => {
          const checked = isSuper ? true : Boolean(permissions?.[item.key]);
          return (
            <label key={item.key} className="perm-check-label">
              <input
                type="checkbox"
                checked={checked}
                disabled={isSuper}
                onChange={(e) => onChange({ ...permissions, [item.key]: e.target.checked })}
              />
              <span>{item.label}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminUsersPanel({ admins, currentAdmin, onAdminsUpdated }) {
  const [adminId, setAdminId] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('admin');
  const [newPerms, setNewPerms] = useState(DEFAULT_PERMS);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  const [editingAdmin, setEditingAdmin] = useState(null);
  const [savingPerms, setSavingPerms] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwError, setPwError] = useState('');

  const handleAddAdmin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setCreating(true);
    try {
      await createAdmin({
        adminId,
        displayName,
        password,
        role,
        permissions: newPerms,
      });
      setSuccess(`Added admin "${adminId}".`);
      setAdminId('');
      setDisplayName('');
      setPassword('');
      setRole('admin');
      setNewPerms(DEFAULT_PERMS);
      await onAdminsUpdated();
    } catch (err) {
      setError(err.message || 'Failed to add admin.');
    } finally {
      setCreating(false);
    }
  };

  const handleSavePermissions = async (e) => {
    e.preventDefault();
    if (!editingAdmin) return;
    setSavingPerms(true);
    setError('');
    try {
      await updateAdminPermissions(editingAdmin.id, {
        displayName: editingAdmin.displayName,
        role: editingAdmin.role,
        permissions: editingAdmin.permissions,
      });
      setEditingAdmin(null);
      await onAdminsUpdated();
    } catch (err) {
      setError(err.message || 'Failed to update admin permissions.');
    } finally {
      setSavingPerms(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    setError('');
    setSuccess('');
    try {
      await deleteAdmin(removeTarget.id);
      setRemoveTarget(null);
      await onAdminsUpdated();
    } catch (err) {
      setError(err.message || 'Failed to remove admin.');
    } finally {
      setRemoving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwMsg('');
    try {
      await changeAdminPassword({ currentPassword, newPassword });
      setPwMsg('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPwError(err.message || 'Failed to update password.');
    }
  };

  return (
    <div className="admin-users-grid">
      <div className="admin-card">
        <h2>Authorized Administrators ({admins.length})</h2>
        {error && <div className="form-error">{error}</div>}
        <div className="table-scroll-wrap">
          <table className="dir-table">
            <thead>
              <tr>
                <th>Admin ID / Email</th>
                <th>Name</th>
                <th>Role &amp; Rights</th>
                <th>Last Login</th>
                <th className="th-actions">Action</th>
              </tr>
            </thead>
            <tbody>
              {admins.map((a) => {
                const isSelf = a.id === currentAdmin.id;
                const activeRights =
                  a.role === 'superadmin'
                    ? 'Full Access'
                    : PERMISSION_DEFS.filter((d) => a.permissions?.[d.key])
                        .map((d) => d.key)
                        .join(', ') || 'None';

                return (
                  <tr key={a.id}>
                    <td className="td-strong">
                      {a.adminId} {isSelf && <span className="assoc-badge">You</span>}
                    </td>
                    <td>{a.displayName || '—'}</td>
                    <td>
                      <div className="td-strong">{a.role}</div>
                      <div className="perm-summary">{activeRights}</div>
                    </td>
                    <td>
                      {a.lastLoginAt ? new Date(a.lastLoginAt).toLocaleString('en-IN') : 'Never'}
                    </td>
                    <td>
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="icon-chip"
                          onClick={() =>
                            setEditingAdmin({
                              id: a.id,
                              adminId: a.adminId,
                              displayName: a.displayName || '',
                              role: a.role,
                              permissions: { ...DEFAULT_PERMS, ...(a.permissions || {}) },
                            })
                          }
                          title="Edit permissions"
                        >
                          <SlidersHorizontal size={13} /> Rights
                        </button>
                        <button
                          type="button"
                          className="icon-chip danger"
                          disabled={isSelf || admins.length <= 1}
                          onClick={() => setRemoveTarget(a)}
                          title={isSelf ? 'Cannot delete active session' : 'Remove admin'}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="admin-users-side">
        <div className="admin-card">
          <h3>Add New Admin</h3>
          <form onSubmit={handleAddAdmin} className="modal-form">
            {success && <div className="success-inline">{success}</div>}

            <label>
              <span>Admin ID / Email *</span>
              <input
                type="text"
                value={adminId}
                onChange={(e) => setAdminId(e.target.value)}
                placeholder="e.g. name@example.com"
                required
              />
            </label>

            <label>
              <span>Full Name</span>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Kishore Chinnari"
              />
            </label>

            <div className="form-row-2">
              <label>
                <span>Password *</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  required
                />
              </label>

              <label>
                <span>Role</span>
                <select value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="admin">Admin</option>
                  <option value="superadmin">Super Admin</option>
                </select>
              </label>
            </div>

            <PermissionCheckboxes
              role={role}
              permissions={newPerms}
              onChange={setNewPerms}
            />

            <button type="submit" className="btn-primary" disabled={creating}>
              <UserPlus size={15} /> {creating ? 'Adding...' : 'Add Admin'}
            </button>
          </form>
        </div>

        <div className="admin-card">
          <h3>Change My Password</h3>
          <form onSubmit={handleChangePassword} className="modal-form">
            {pwError && <div className="form-error">{pwError}</div>}
            {pwMsg && <div className="success-inline">{pwMsg}</div>}

            <label>
              <span>Current Password *</span>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </label>

            <label>
              <span>New Password *</span>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 characters"
                required
              />
            </label>

            <button type="submit" className="btn-secondary">
              <KeyRound size={15} /> Update Password
            </button>
          </form>
        </div>
      </div>

      {editingAdmin && (
        <div
          className="modal-backdrop"
          onClick={() => !savingPerms && setEditingAdmin(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>Manage Rights — {editingAdmin.adminId}</h2>
              <button
                type="button"
                className="icon-close"
                onClick={() => setEditingAdmin(null)}
                disabled={savingPerms}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSavePermissions} className="modal-form">
              <label>
                <span>Full Name</span>
                <input
                  type="text"
                  value={editingAdmin.displayName}
                  onChange={(e) =>
                    setEditingAdmin((prev) => ({ ...prev, displayName: e.target.value }))
                  }
                />
              </label>

              <label>
                <span>Role</span>
                <select
                  value={editingAdmin.role}
                  onChange={(e) => setEditingAdmin((prev) => ({ ...prev, role: e.target.value }))}
                >
                  <option value="admin">Admin</option>
                  <option value="superadmin">Super Admin</option>
                </select>
              </label>

              <PermissionCheckboxes
                role={editingAdmin.role}
                permissions={editingAdmin.permissions}
                onChange={(perms) =>
                  setEditingAdmin((prev) => ({ ...prev, permissions: perms }))
                }
              />

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setEditingAdmin(null)}
                  disabled={savingPerms}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={savingPerms}>
                  <Save size={15} /> {savingPerms ? 'Saving...' : 'Save Rights'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(removeTarget)}
        title="Remove Administrator"
        message={
          removeTarget ? `Revoke administrator access for "${removeTarget.adminId}"?` : ''
        }
        confirmLabel="Remove Admin"
        busy={removing}
        onConfirm={handleConfirmRemove}
        onClose={() => setRemoveTarget(null)}
      />
    </div>
  );
}
