import React, { useState } from 'react';
import { X, Plus } from 'lucide-react';
import { LOCAL_CLUSTERS } from '../utils/directory';

export default function AddMemberModal({ isOpen, onClose, onSave }) {
  const [companyName, setCompanyName] = useState('');
  const [proprietor, setProprietor] = useState('');
  const [address, setAddress] = useState('');
  const [cluster, setCluster] = useState('Jeypore');
  const [mobile, setMobile] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!companyName.trim() || !proprietor.trim()) {
      setError('Industry Name and Proprietor Name are required.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSave({ companyName, proprietor, address, cluster, mobile });
      setCompanyName('');
      setProprietor('');
      setAddress('');
      setMobile('');
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save member.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Add JCMA Local Member</h2>
          <button type="button" className="icon-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <p className="modal-note">
          Add a new cashew processing unit to the JCMA local member directory.
        </p>

        <form onSubmit={handleSubmit} className="modal-form">
          {error && <div className="form-error">{error}</div>}

          <label>
            <span>Industry / Factory Name *</span>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Sri Laxmi Cashew Industries"
              required
            />
          </label>

          <label>
            <span>Member / Proprietor Name *</span>
            <input
              type="text"
              value={proprietor}
              onChange={(e) => setProprietor(e.target.value)}
              placeholder="e.g. Rajesh Kumar"
              required
            />
          </label>

          <div className="form-row-2">
            <label>
              <span>Area / Cluster</span>
              <select value={cluster} onChange={(e) => setCluster(e.target.value)}>
                {LOCAL_CLUSTERS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Cell / WhatsApp Number</span>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="e.g. 9437012345"
              />
            </label>
          </div>

          <label>
            <span>Full Industry Location / Address</span>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. Rondapalli, Jeypore"
            />
          </label>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              <Plus size={16} /> {saving ? 'Saving...' : 'Add to Directory'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
