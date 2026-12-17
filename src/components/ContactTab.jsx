import React, { useMemo, useState } from 'react';
import { CheckCircle2, Send, Info, Building2, FileEdit } from 'lucide-react';
import { submitChangeRequest } from '../db/directoryDb';
import MemberFormFields from './MemberFormFields';

const EMPTY_FORM = {
  companyName: '',
  proprietor: '',
  mobile: '',
  cluster: 'Jeypore',
  address: '',
  city: '',
  state: '',
  pin: '',
  email: '',
  website: '',
  activity: '',
  association: '',
  notes: '',
  requesterName: '',
  requesterContact: '',
};

export default function ContactTab({
  localMembers,
  nationalMembers,
  initialScope = 'local',
  onOpenNotice,
}) {
  const [requestType, setRequestType] = useState('add');
  const [scope, setScope] = useState(initialScope);
  const [targetMemberId, setTargetMemberId] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedInfo, setSubmittedInfo] = useState(null);

  const memberOptions = useMemo(() => {
    const source = scope === 'local' ? localMembers : nationalMembers;
    const q = memberSearch.trim().toLowerCase();
    const list = q
      ? source.filter((m) =>
          `${m.companyName} ${m.proprietor} ${m.mobile} ${m.cluster || ''} ${m.city || ''}`
            .toLowerCase()
            .includes(q)
        )
      : source;
    return list.slice(0, 60);
  }, [scope, localMembers, nationalMembers, memberSearch]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSelectExisting = (memberId) => {
    setTargetMemberId(memberId);
    const source = scope === 'local' ? localMembers : nationalMembers;
    const found = source.find((m) => m.id === memberId);
    if (!found) return;
    setForm((prev) => ({
      ...prev,
      companyName: found.companyName || '',
      proprietor: found.proprietor || '',
      mobile: found.mobile || '',
      cluster: found.cluster || 'Jeypore',
      address: found.address || '',
      city: found.city || '',
      state: found.state || '',
      pin: found.pin || '',
      email: found.email || '',
      website: found.website || '',
      activity: found.activity || '',
      association: found.association || '',
    }));
  };

  const handleScopeChange = (nextScope) => {
    setScope(nextScope);
    setTargetMemberId('');
    setMemberSearch('');
    setSubmittedInfo(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.companyName.trim()) {
      setError('Company / Industry Name is required.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await submitChangeRequest({
        requestType,
        scope,
        targetMemberId,
        ...form,
      });
      setSubmittedInfo({
        companyName: form.companyName.trim(),
        requestType,
        mode: res.mode,
      });
      setForm(EMPTY_FORM);
      setTargetMemberId('');
      setMemberSearch('');
    } catch (err) {
      setError(err.message || 'Failed to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="contact-container">
      <div className="dir-header">
        <div>
          <div className="dir-kicker">Contributions &amp; Corrections</div>
          <h1 className="dir-title">Contact &amp; Directory Request</h1>
          <p className="dir-subtitle">
            Spot a missing factory, outdated phone number, or proprietor name? Submit a correction or
            new member request directly to our directory administrators for verification.
          </p>
        </div>
        {onOpenNotice && (
          <div className="dir-header-actions">
            <button type="button" className="btn-secondary" onClick={onOpenNotice}>
              <Info size={15} /> Read Editorial Note
            </button>
          </div>
        )}
      </div>

      <div className="contact-layout">
        <div className="contact-form-card">
          {submittedInfo && (
            <div className="success-banner" role="status">
              <CheckCircle2 size={18} />
              <div>
                <strong>Request submitted for {submittedInfo.companyName}</strong>
                <div className="success-sub">
                  Our admin team will review and apply verified updates to the live directory.
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="contact-form">
            {error && <div className="form-error">{error}</div>}

            <div className="form-row-2">
              <label>
                <span>Request Type *</span>
                <select value={requestType} onChange={(e) => setRequestType(e.target.value)}>
                  <option value="add">Add New Member</option>
                  <option value="modify">Correct / Modify Existing Member</option>
                  <option value="delete">Remove / Duplicate Entry</option>
                </select>
              </label>

              <label>
                <span>Directory *</span>
                <select value={scope} onChange={(e) => handleScopeChange(e.target.value)}>
                  <option value="local">Local Repository (JCMA)</option>
                  <option value="national">All India Directory (AICA)</option>
                </select>
              </label>
            </div>

            {requestType !== 'add' && (
              <div className="existing-picker-box">
                <div className="existing-picker-head">
                  <FileEdit size={15} />
                  <span>Select existing member to prefill details (optional)</span>
                </div>
                <div className="form-row-2">
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Type name or phone to narrow list..."
                    aria-label="Filter existing members"
                  />
                  <select
                    value={targetMemberId}
                    onChange={(e) => handleSelectExisting(e.target.value)}
                    aria-label="Select existing member"
                  >
                    <option value="">-- Choose existing record --</option>
                    {memberOptions.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.companyName}
                        {m.proprietor ? ` (${m.proprietor})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <MemberFormFields scope={scope} form={form} onChange={updateField} />

            <label>
              <span>Correction Details / Notes</span>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                placeholder="Describe what needs to be added or updated (optional)"
              />
            </label>

            <div className="form-row-2">
              <label>
                <span>Your Name (Optional)</span>
                <input
                  type="text"
                  value={form.requesterName}
                  onChange={(e) => updateField('requesterName', e.target.value)}
                  placeholder="Who is submitting this request?"
                />
              </label>

              <label>
                <span>Your Mobile / Email (Optional)</span>
                <input
                  type="text"
                  value={form.requesterContact}
                  onChange={(e) => updateField('requesterContact', e.target.value)}
                  placeholder="So admins can clarify if needed"
                />
              </label>
            </div>

            <div className="form-submit-row">
              <button type="submit" className="btn-primary" disabled={submitting}>
                <Send size={15} /> {submitting ? 'Submitting...' : 'Submit Request for Review'}
              </button>
            </div>
          </form>
        </div>

        <aside className="contact-side">
          <div className="bento-card">
            <div className="bento-kicker">
              <Building2 size={14} /> Association Note
            </div>
            <h3>Help Keep This Directory Accurate</h3>
            <p>
              This ready reckoner serves cashew processors, traders, and industry partners across
              Koraput and India. Flag any spelling correction, changed phone number, or missing
              unit here and our admin team will verify and publish it.
            </p>
          </div>

          <div className="bento-card">
            <div className="bento-kicker">Curated &amp; Maintained By</div>
            <div className="contact-person">
              <strong>Kishore Chinnari</strong>
              <span>Indian Air Force (Retd.)</span>
              <span>Jt Secy, JCMA · Director, JCCI</span>
            </div>
            <div className="contact-person">
              <strong>Sana Sreeraj</strong>
              <span>B Tech (Comp Science &amp; Engineering), SRM University, Chennai (Alumni)</span>
              <span>Software Developer (XStack, Dubai)</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
