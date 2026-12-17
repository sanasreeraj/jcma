import React, { useEffect } from 'react';
import { X, ArrowRight } from 'lucide-react';

export default function NoticeModal({ isOpen, onClose, onGoToContact }) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-notice-title"
    >
      <div className="modal-card notice-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="notice-head-badge">
            <img src="/jcma-logo.png" alt="JCMA" className="notice-mini-logo" />
            <h2 id="welcome-notice-title">Directory Note &amp; Contribution Request</h2>
          </div>
          <button
            type="button"
            className="icon-close"
            onClick={onClose}
            aria-label="Close notice"
            title="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="notice-body">
          <p className="notice-lead">
            <strong>Note</strong> — We have curated this directory which would serve as a ready
            reckoner for basic information, serving the best use for every person related to the
            cashew industry.
          </p>

          <p>
            To fulfill the said purpose, we need your contribution to make this a full-fledged
            directory by flagging us errors &amp; omissions.
          </p>

          <div className="notice-request-box">
            <div className="notice-request-title">We request you to..</div>
            <ol className="notice-list">
              <li>
                Check your region list — Name of Proprietor / Industry Name / Contact No. etc., and
                WhatsApp or submit the correct data for us to make the changes.
              </li>
              <li>
                If you notice that the details of any member of your region are missing, please
                share full details with us.
              </li>
            </ol>
          </div>

          <div className="notice-credits-grid">
            <div className="notice-credit-card">
              <div className="credit-name">Kishore Chinnari</div>
              <div className="credit-role">Indian Air Force (Retd.)</div>
              <div className="credit-role">Jt Secy, JCMA</div>
              <div className="credit-role">Director, JCCI</div>
            </div>

            <div className="notice-credit-card">
              <div className="credit-name">Sana Sreeraj</div>
              <div className="credit-role">B Tech (Comp Science &amp; Engineering)</div>
              <div className="credit-role">SRM University, Chennai (Alumni)</div>
              <div className="credit-role">Software Developer (XStack, Dubai)</div>
            </div>
          </div>
        </div>

        <div className="modal-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              onClose();
              onGoToContact();
            }}
          >
            Submit Change / Add Request <ArrowRight size={15} />
          </button>
          <button type="button" className="btn-primary" onClick={onClose}>
            Continue to Directory
          </button>
        </div>
      </div>
    </div>
  );
}
