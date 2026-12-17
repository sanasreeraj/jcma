import React, { useEffect, useState } from 'react';
import { X, Save } from 'lucide-react';
import MemberFormFields from '../MemberFormFields';

function buildInitialState(scope, member) {
  return {
    companyName: member?.companyName || '',
    proprietor: member?.proprietor || '',
    address: member?.address || '',
    cluster: member?.cluster || 'Jeypore',
    district: member?.district || 'Koraput',
    state: member?.state || (scope === 'local' ? 'Odisha' : ''),
    city: member?.city || '',
    pin: member?.pin || '',
    mobile: member?.mobile || '',
    email: member?.email || '',
    website: member?.website || '',
    activity: member?.activity || '',
    association: member?.association || 'AICA',
    associationName: member?.associationName || '',
  };
}

export default function MemberEditorModal({ isOpen, scope, member, onClose, onSave }) {
  const isEditing = Boolean(member?.id);
  const [form, setForm] = useState(() => buildInitialState(scope, member));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setForm(buildInitialState(scope, member));
      setError('');
    }
  }, [isOpen, scope, member]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, saving, onClose]);

  if (!isOpen) return null;

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.companyName.trim()) {
      setError('Industry / Company Name is required.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSave(form, member?.id || null);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save directory member.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={() => !saving && onClose()}
      role="dialog"
      aria-modal="true"
    >
      <div className="modal-card modal-card-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>
            {isEditing ? 'Modify' : 'Add'}{' '}
            {scope === 'local' ? 'Local (JCMA)' : 'All India (AICA)'} Member
          </h2>
          <button
            type="button"
            className="icon-close"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {error && <div className="form-error">{error}</div>}

          <MemberFormFields
            scope={scope}
            form={form}
            onChange={updateField}
            includeLocalDistrictState
          />

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              <Save size={15} /> {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
