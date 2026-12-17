import React, { useMemo, useState } from 'react';
import { CheckCircle2, Send, Info, Building2, FileEdit } from 'lucide-react';
import { submitChangeRequest } from '../db/directoryDb';
import MemberFormFields from './MemberFormFields';

const EMPTY_FORM = {
  companyName: '',
  name: '',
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
  passId: '',
  category: 'Processors',
  zone: '',
  district: '',
  supportingBanker: '',
  notes: '',
  requesterName: '',
  requesterContact: '',
};

export default function ContactTab({
  localMembers,
  nationalMembers,
  aocpaMembers = [],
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

  const sourceList =
    scope === 'local' ? localMembers : scope === 'aocpa' ? aocpaMembers : nationalMembers;

  const memberOptions = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    const list = q
      ? sourceList.filter((m) =>
          `${m.companyName || m.name} ${m.passId || ''} ${m.proprietor || ''} ${m.mobile || ''} ${m.cluster || m.district || m.city || ''}`
            .toLowerCase()
            .includes(q)
        )
      : sourceList;
    return list.slice(0, 60);
  }, [sourceList, memberSearch]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSelectExisting = (memberId) => {
    setTargetMemberId(memberId);
    const found = sourceList.find((m) => m.id === memberId);
    if (!found) return;
    setForm((prev) => ({
      ...prev,
      companyName: found.companyName || found.name || '',
      name: found.name || found.companyName || '',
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
      passId: found.passId || '',
      category: found.category || 'Processors',
      zone: found.zone || '',
      district: found.district || '',
      supportingBanker: found.supportingBanker || '',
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
    const primaryName = (form.companyName || form.name || '').trim();
    if (!primaryName) {
      setError('Company / Member Name is required.');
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
        companyName: primaryName,
      });
      setSubmittedInfo({
        companyName: primaryName,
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
                  <option value="aocpa">AOCPA Directory (Odisha)</option>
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
                    placeholder="Type name, Pass ID, or phone..."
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
                        {m.companyName || m.name}
                        {m.passId ? ` (${m.passId})` : m.proprietor ? ` (${m.proprietor})` : ''}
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
              This ready reckoner serves cashew processors, farmers, traders, and industry partners
              across Odisha and India. Flag any spelling correction, changed phone number, or
              missing unit here and our admin team will verify and publish it.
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
