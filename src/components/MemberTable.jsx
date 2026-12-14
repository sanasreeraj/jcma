import React from 'react';
import { formatNationalLocation, normalizeUrl } from '../utils/directory';
import HighlightText from './HighlightText';
import PhoneActions from './PhoneActions';

/**
 * Compact table view shared between Local (JCMA) and National (AICA) directories.
 */
export default function MemberTable({
  members,
  isLocal,
  query,
  copiedKey,
  onCopy,
}) {
  return (
    <div className="table-scroll-wrap">
      <table className="dir-table">
        <thead>
          <tr>
            <th>{isLocal ? 'Area' : 'Body'}</th>
            <th>{isLocal ? 'Industry Name' : 'Company Name'}</th>
            <th>Proprietor / Contact</th>
            <th>{isLocal ? 'Location' : 'Address / City / State'}</th>
            <th>Mobile / WhatsApp</th>
            {!isLocal && <th>Activity &amp; Links</th>}
          </tr>
        </thead>
        <tbody>
          {members.map((m) => (
            <tr key={m.id}>
              <td>
                {isLocal ? (
                  <span className="cluster-tag">
                    <HighlightText text={m.cluster} query={query} />
                  </span>
                ) : (
                  <span className="assoc-badge" title={m.associationName}>
                    {m.association}
                  </span>
                )}
              </td>
              <td className="td-strong">
                <HighlightText text={m.companyName} query={query} />
              </td>
              <td>
                {m.proprietor ? (
                  <HighlightText text={m.proprietor} query={query} />
                ) : (
                  <span className="muted-dash">—</span>
                )}
              </td>
              <td>
                <HighlightText
                  text={isLocal ? m.address : formatNationalLocation(m)}
                  query={query}
                />
              </td>
              <td>
                <PhoneActions
                  rawMobile={m.mobile}
                  query={query}
                  copiedKey={copiedKey}
                  onCopy={onCopy}
                />
              </td>
              {!isLocal && (
                <td>
                  <div className="table-extra">
                    {m.activity && (
                      <div className="activity-small">
                        <HighlightText text={m.activity} query={query} />
                      </div>
                    )}
                    {m.email && (
                      <a href={`mailto:${m.email}`} className="table-link">
                        <HighlightText text={m.email} query={query} />
                      </a>
                    )}
                    {m.website && (
                      <a
                        href={normalizeUrl(m.website)}
                        target="_blank"
                        rel="noreferrer"
                        className="table-link"
                      >
                        <HighlightText text={m.website} query={query} />
                      </a>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
