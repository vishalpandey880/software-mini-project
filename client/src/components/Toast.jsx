import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

let toastSeq = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback((message, { title, type = 'success', duration = 3600 } = {}) => {
    toastSeq += 1;
    const id = toastSeq;
    setToasts((prev) => [...prev.slice(-3), { id, message, title, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
    return id;
  }, []);

  const toast = useCallback(
    (msg, opts) => push(msg, opts),
    [push]
  );

  toast.success = (msg, opts) => push(msg, { ...opts, type: 'success' });
  toast.error = (msg, opts) => push(msg, { ...opts, type: 'error', duration: 4800 });
  toast.info = (msg, opts) => push(msg, { ...opts, type: 'info' });

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="true">
        {toasts.map((t) => {
          const Icon = t.type === 'error' ? AlertCircle : t.type === 'info' ? Info : CheckCircle2;
          const iconColor = t.type === 'error' ? '#f2988b' : t.type === 'info' ? '#d49a4a' : '#6bc7a3';
          return (
            <div key={t.id} className={`toast-item ${t.type}`} role="status">
              <Icon size={17} color={iconColor} style={{ flexShrink: 0, marginTop: '1px' }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                {t.title && (
                  <div style={{ fontSize: '12.5px', fontWeight: 600, marginBottom: '2px' }}>
                    {t.title}
                  </div>
                )}
                <div style={{ fontSize: '12.5px', color: 'rgba(237,233,224,0.88)', lineHeight: 1.4 }}>
                  {t.message}
                </div>
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismiss(t.id)}
                style={{
                  color: 'rgba(237,233,224,0.55)',
                  padding: '2px',
                  display: 'flex',
                  flexShrink: 0,
                }}
              >
                <X size={14} />
              </button>
              <span className="toast-accent" />
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
