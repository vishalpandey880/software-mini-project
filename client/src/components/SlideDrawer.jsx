import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function SlideDrawer({
  open,
  title,
  subtitle,
  eyebrow,
  wide = false,
  onClose,
  footer,
  children,
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div
        className={`drawer-sheet ${wide ? 'wide' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-header">
          <div style={{ minWidth: 0 }}>
            {eyebrow && <div className="eyebrow" style={{ marginBottom: '4px' }}>{eyebrow}</div>}
            <h2 className="drawer-title">{title}</h2>
            {subtitle && (
              <p style={{ fontSize: '12.5px', color: 'var(--ink-muted)', marginTop: '3px' }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            aria-label="Close panel"
            onClick={onClose}
          >
            <X size={17} />
          </button>
        </div>

        <div className="drawer-body">
          {children}
        </div>

        {footer && (
          <div className="drawer-footer">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
