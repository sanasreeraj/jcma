import React, { useState } from 'react';
import { UserPlus, Trash2, KeyRound } from 'lucide-react';
import { changeAdminPassword, createAdmin, deleteAdmin } from '../../db/adminApi';
import ConfirmModal from '../ConfirmModal';

export default function AdminUsersPanel({ admins, currentAdmin, onAdminsUpdated }) {
  const [adminId, setAdminId] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('admin');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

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
      await createAdmin({ adminId, displayName, password, role });
      setSuccess(`Added admin "${adminId}".`);
      setAdminId('');
      setDisplayName('');
      setPassword('');
      setRole('admin');
      await onAdminsUpdated();
    } catch (err) {
      setError(err.message || 'Failed to add admin.');
    } finally {
      setCreating(false);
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
        <div className="table-scroll-wrap">
          <table className="dir-table">
            <thead>
              <tr>
                <th>Admin ID / Email</th>
                <th>Name</th>
                <th>Role</th>
                <th>Last Login</th>
                <th className="th-actions">Action</th>
              </tr>
            </thead>
            <tbody>
              {admins.map((a) => {
                const isSelf = a.id === currentAdmin.id;
                return (
                  <tr key={a.id}>
                    <td className="td-strong">
                      {a.adminId} {isSelf && <span className="assoc-badge">You</span>}
                    </td>
                    <td>{a.displayName || '—'}</td>
                    <td>{a.role}</td>
                    <td>
                      {a.lastLoginAt ? new Date(a.lastLoginAt).toLocaleString('en-IN') : 'Never'}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="icon-chip danger"
                        disabled={isSelf || admins.length <= 1}
                        onClick={() => setRemoveTarget(a)}
                        title={isSelf ? 'Cannot delete active session' : 'Remove admin'}
                      >
                        <Trash2 size={13} /> Remove
                      </button>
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
            {error && <div className="form-error">{error}</div>}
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

      <ConfirmModal
        isOpen={Boolean(removeTarget)}
        title="Remove Administrator"
        message={
          removeTarget
            ? `Revoke administrator access for "${removeTarget.adminId}"?`
            : ''
        }
        confirmLabel="Remove Admin"
        busy={removing}
        onConfirm={handleConfirmRemove}
        onClose={() => setRemoveTarget(null)}
      />
    </div>
  );
}
