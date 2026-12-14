import React from 'react';
import { Phone, MessageCircle, Copy, Check } from 'lucide-react';
import { extractPhoneNumbers } from '../utils/directory';
import HighlightText from './HighlightText';

/**
 * Renders formatted phone text alongside Call, WhatsApp, and Copy actions.
 */
export default function PhoneActions({
  rawMobile,
  query = '',
  copiedKey,
  onCopy,
  compact = false,
}) {
  const phones = extractPhoneNumbers(rawMobile);
  if (!rawMobile) return <span className="muted-dash">—</span>;

  const primary = phones[0];
  return (
    <div className="phone-actions-wrap">
      <span className="phone-text tabular-nums">
        <HighlightText text={rawMobile} query={query} />
      </span>
      {primary && (
        <div className="phone-btn-group">
          <a
            href={`tel:${primary.tel}`}
            className="icon-chip call"
            title={`Call ${primary.tel}`}
          >
            <Phone size={13} />
            <span>Call</span>
          </a>
          {!compact && primary.digits10 && (
            <a
              href={`https://wa.me/91${primary.digits10}`}
              target="_blank"
              rel="noreferrer"
              className="icon-chip whatsapp"
              title={`WhatsApp +91 ${primary.digits10}`}
            >
              <MessageCircle size={13} />
              <span>WhatsApp</span>
            </a>
          )}
          {!compact && onCopy && (
            <button
              type="button"
              className="icon-chip copy"
              onClick={() => onCopy(primary.digits10 || primary.tel, rawMobile)}
              title="Copy mobile number"
              aria-label="Copy mobile number"
            >
              {copiedKey === rawMobile ? <Check size={13} /> : <Copy size={13} />}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
