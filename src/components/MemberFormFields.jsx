import React from 'react';
import { LOCAL_CLUSTERS } from '../utils/directory';

/**
 * Shared member input fields reused by both ContactTab and Admin MemberEditorModal.
 */
export default function MemberFormFields({
  scope,
  form,
  onChange,
  includeLocalDistrictState = false,
}) {
  const isLocal = scope === 'local';

  return (
    <>
      <div className="form-row-2">
        <label>
          <span>Industry / Company Name *</span>
          <input
            type="text"
            value={form.companyName}
            onChange={(e) => onChange('companyName', e.target.value)}
            placeholder="e.g. Sri Sai Surya Chandra Industries"
            required
          />
        </label>

        <label>
          <span>Proprietor / Contact</span>
          <input
            type="text"
            value={form.proprietor}
            onChange={(e) => onChange('proprietor', e.target.value)}
            placeholder="e.g. Sana Srinu"
          />
        </label>
      </div>

      <div className="form-row-2">
        <label>
          <span>Mobile / WhatsApp Number</span>
          <input
            type="text"
            value={form.mobile}
            onChange={(e) => onChange('mobile', e.target.value)}
            placeholder="e.g. 9438544088"
          />
        </label>

        {isLocal ? (
          <label>
            <span>Cluster / Area</span>
            <select
              value={form.cluster}
              onChange={(e) => onChange('cluster', e.target.value)}
            >
              {LOCAL_CLUSTERS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              {!LOCAL_CLUSTERS.includes(form.cluster) && form.cluster && (
                <option value={form.cluster}>{form.cluster}</option>
              )}
            </select>
          </label>
        ) : (
          <label>
            <span>Association Body</span>
            <input
              type="text"
              value={form.association}
              onChange={(e) => onChange('association', e.target.value)}
              placeholder="e.g. AOCPA, AICA, MCMA"
            />
          </label>
        )}
      </div>

      <label>
        <span>Full Address</span>
        <input
          type="text"
          value={form.address}
          onChange={(e) => onChange('address', e.target.value)}
          placeholder="Street, Village / Industrial Estate, Town"
        />
      </label>

      {isLocal && includeLocalDistrictState && (
        <div className="form-row-2">
          <label>
            <span>District</span>
            <input
              type="text"
              value={form.district}
              onChange={(e) => onChange('district', e.target.value)}
            />
          </label>
          <label>
            <span>State</span>
            <input
              type="text"
              value={form.state}
              onChange={(e) => onChange('state', e.target.value)}
            />
          </label>
        </div>
      )}

      {!isLocal && (
        <>
          <div className="form-row-3">
            <label>
              <span>City / Town</span>
              <input
                type="text"
                value={form.city}
                onChange={(e) => onChange('city', e.target.value)}
                placeholder="City"
              />
            </label>
            <label>
              <span>State</span>
              <input
                type="text"
                value={form.state}
                onChange={(e) => onChange('state', e.target.value)}
                placeholder="e.g. Odisha, Kerala"
              />
            </label>
            <label>
              <span>PIN Code</span>
              <input
                type="text"
                value={form.pin}
                onChange={(e) => onChange('pin', e.target.value)}
                placeholder="e.g. 764001"
              />
            </label>
          </div>

          <div className="form-row-3">
            <label>
              <span>Business Activity</span>
              <input
                type="text"
                value={form.activity}
                onChange={(e) => onChange('activity', e.target.value)}
                placeholder="Processor, Exporter, Trader..."
              />
            </label>
            <label>
              <span>Email</span>
              <input
                type="email"
                value={form.email}
                onChange={(e) => onChange('email', e.target.value)}
                placeholder="contact@company.com"
              />
            </label>
            <label>
              <span>Website</span>
              <input
                type="text"
                value={form.website}
                onChange={(e) => onChange('website', e.target.value)}
                placeholder="https://..."
              />
            </label>
          </div>
        </>
      )}
    </>
  );
}
