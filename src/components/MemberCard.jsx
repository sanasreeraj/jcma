import React from 'react';
import { Building2, User, MapPin, Mail, Globe, Landmark, Calendar } from 'lucide-react';
import { formatNationalLocation, normalizeUrl } from '../utils/directory';
import HighlightText from './HighlightText';
import PhoneActions from './PhoneActions';

/**
 * Unified member card for Local (JCMA), National (AICA), and AOCPA directories.
 */
export default function MemberCard({
  member,
  mode,
  isLocal: isLocalProp,
  query = '',
  copiedKey,
  onCopy,
  compact = false,
}) {
  const effectiveMode = mode || (isLocalProp ? 'local' : 'national');
  const isLocal = effectiveMode === 'local';
  const isAocpa = effectiveMode === 'aocpa';

  if (isAocpa) {
    const locationLine =
      [member.zone && `${member.zone} Zone`, member.district && `${member.district} Dist.`]
        .filter(Boolean)
        .join(' · ') || 'Odisha';

    return (
      <article className="member-card">
        <div className="card-top-row">
          <span className="assoc-badge">
            <HighlightText text={member.category || 'Member'} query={query} />
          </span>
          {member.passId && (
            <span className="state-tag tabular-nums">
              <HighlightText text={member.passId} query={query} />
            </span>
          )}
        </div>

        <h3 className="card-title">
          <User size={16} className="title-icon" />
          <span>
            <HighlightText text={member.name} query={query} />
          </span>
        </h3>

        <div className="card-details">
          <div className="detail-row">
            <MapPin size={14} className="detail-icon" />
            <div>
              <span className="detail-label">Zone / District: </span>
              <span className="detail-val">
                <HighlightText text={locationLine} query={query} />
              </span>
            </div>
          </div>

          {member.supportingBanker && (
            <div className="detail-row">
              <Landmark size={14} className="detail-icon" />
              <div>
                <span className="detail-label">Supporting Banker: </span>
                <span className="detail-val">
                  <HighlightText text={member.supportingBanker} query={query} />
                </span>
              </div>
            </div>
          )}

          {member.registeredAt && (
            <div className="detail-row">
              <Calendar size={14} className="detail-icon" />
              <div>
                <span className="detail-label">Registered: </span>
                <span className="detail-val tabular-nums">{member.registeredAt}</span>
              </div>
            </div>
          )}
        </div>

        <div className="card-footer">
          <PhoneActions
            rawMobile={member.mobile}
            query={query}
            copiedKey={copiedKey}
            onCopy={onCopy}
            compact={compact}
          />

          {member.email && (
            <div className="web-links-row">
              <a href={`mailto:${member.email}`} className="link-chip" title={member.email}>
                <Mail size={13} />
                <span className="truncate">
                  <HighlightText text={member.email} query={query} />
                </span>
              </a>
            </div>
          )}
        </div>
      </article>
    );
  }

  const addressText = isLocal
    ? member.address || 'Jeypore, Koraput'
    : formatNationalLocation(member) || 'Location not listed';

  return (
    <article className="member-card">
      <div className="card-top-row">
        {isLocal ? (
          <span className="cluster-tag">
            <HighlightText text={member.cluster} query={query} />
          </span>
        ) : (
          <>
            <span className="assoc-badge" title={member.associationName}>
              {member.association}
            </span>
            {member.state && (
              <span className="state-tag">
                <HighlightText text={member.state} query={query} />
              </span>
            )}
          </>
        )}
      </div>

      <h3 className="card-title">
        <Building2 size={16} className="title-icon" />
        <span>
          <HighlightText text={member.companyName} query={query} />
        </span>
      </h3>

      <div className="card-details">
        {member.proprietor && (
          <div className="detail-row">
            <User size={14} className="detail-icon" />
            <div>
              <span className="detail-label">Proprietor / Contact: </span>
              <span className="detail-val">
                <HighlightText text={member.proprietor} query={query} />
              </span>
            </div>
          </div>
        )}

        <div className="detail-row">
          <MapPin size={14} className="detail-icon" />
          <div>
            <span className="detail-label">Address: </span>
            <span className="detail-val">
              <HighlightText text={addressText} query={query} />
            </span>
          </div>
        </div>

        {!isLocal && member.activity && (
          <div className="activity-pill">
            <HighlightText text={member.activity} query={query} />
          </div>
        )}
      </div>

      <div className="card-footer">
        <PhoneActions
          rawMobile={member.mobile}
          query={query}
          copiedKey={copiedKey}
          onCopy={onCopy}
          compact={compact}
        />

        {!isLocal && (member.email || member.website) && (
          <div className="web-links-row">
            {member.email && (
              <a href={`mailto:${member.email}`} className="link-chip" title={member.email}>
                <Mail size={13} />
                <span className="truncate">
                  <HighlightText text={member.email} query={query} />
                </span>
              </a>
            )}
            {member.website && (
              <a
                href={normalizeUrl(member.website)}
                target="_blank"
                rel="noreferrer"
                className="link-chip"
                title={member.website}
              >
                <Globe size={13} />
                <span className="truncate">
                  <HighlightText text={member.website} query={query} />
                </span>
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
