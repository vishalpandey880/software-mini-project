import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  LayoutDashboard,
  Users,
  ReceiptText,
  TrendingUp,
  Plus,
  ArrowRightLeft,
  CornerDownLeft,
  LogOut,
} from 'lucide-react';
import { customerApi } from '../services/api';
import { formatINR, getAvatarTone, getInitials } from '../utils/format';

export default function CommandPalette({
  open,
  onClose,
  user,
  onNavigate,
  onSelectCustomer,
  onAddCustomer,
  onSwitchRole,
  onLogout,
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setResults([]);
      setActiveIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 1) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await customerApi.getAll({ search: trimmed, limit: 6 });
        if (!cancelled) {
          setResults(res.data.customers || []);
          setActiveIdx(0);
        }
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, open]);

  const actions = [
    {
      id: 'nav-overview',
      group: 'Workspace',
      label: 'Go to Overview',
      hint: 'Snapshot & recent activity',
      icon: LayoutDashboard,
      run: () => onNavigate('overview'),
    },
    {
      id: 'nav-directory',
      group: 'Workspace',
      label: 'Go to Client Directory',
      hint: 'Master-detail accounts ledger',
      icon: Users,
      run: () => onNavigate('directory'),
    },
    {
      id: 'nav-invoices',
      group: 'Workspace',
      label: 'Go to Invoices Ledger',
      hint: 'All recorded purchases',
      icon: ReceiptText,
      run: () => onNavigate('invoices'),
    },
    {
      id: 'nav-revenue',
      group: 'Workspace',
      label: 'Go to Revenue Intelligence',
      hint: user?.role === 'owner' ? 'Owner aggregation analytics' : 'Restricted (Owner only)',
      icon: TrendingUp,
      run: () => onNavigate('revenue'),
    },
    {
      id: 'act-new',
      group: 'Quick Actions',
      label: 'Register New Client',
      hint: 'Open client creation drawer',
      icon: Plus,
      run: () => onAddCustomer(),
    },
    {
      id: 'act-role',
      group: 'Quick Actions',
      label: user?.role === 'owner' ? 'Switch Demo to Staff (Priya Patel)' : 'Switch Demo to Owner (Rajesh Sharma)',
      hint: 'Test RBAC access boundaries',
      icon: ArrowRightLeft,
      run: () => onSwitchRole(user?.role === 'owner' ? 'staff' : 'owner'),
    },
    {
      id: 'act-logout',
      group: 'Quick Actions',
      label: 'Sign Out',
      hint: 'End current session',
      icon: LogOut,
      run: () => onLogout(),
    },
  ];

  const q = query.trim().toLowerCase();
  const filteredActions = q
    ? actions.filter((a) => a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q))
    : actions;

  const flatItems = [
    ...results.map((c) => ({ kind: 'customer', id: c._id, data: c })),
    ...filteredActions.map((a) => ({ kind: 'action', id: a.id, data: a })),
  ];

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (flatItems.length ? (i + 1) % flatItems.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (flatItems.length ? (i - 1 + flatItems.length) % flatItems.length : 0));
      } else if (e.key === 'Enter' && flatItems[activeIdx]) {
        e.preventDefault();
        const item = flatItems[activeIdx];
        onClose();
        if (item.kind === 'customer') onSelectCustomer(item.data._id);
        else item.data.run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, activeIdx, flatItems, onClose, onSelectCustomer]);

  if (!open) return null;

  let runningIndex = -1;

  return (
    <div className="modal-backdrop cmd-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Quick jump and search">
      <div className="modal-card cmd-card" onClick={(e) => e.stopPropagation()}>
        <div className="cmd-input-row">
          <Search size={17} color="var(--ink-muted)" />
          <input
            ref={inputRef}
            className="cmd-input"
            placeholder="Search clients by name, company, or jump to a view…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
          />
          <span className="kbd">ESC</span>
        </div>

        <div className="cmd-list">
          {searching && (
            <div style={{ padding: '12px 14px', fontSize: '12.5px', color: 'var(--ink-muted)' }}>
              Searching client ledger…
            </div>
          )}

          {!searching && results.length > 0 && (
            <div>
              <div className="cmd-group-label">Matching Clients</div>
              {results.map((c) => {
                runningIndex += 1;
                const idx = runningIndex;
                const tone = getAvatarTone(c.name);
                return (
                  <button
                    key={c._id}
                    type="button"
                    className={`cmd-item ${activeIdx === idx ? 'selected' : ''}`}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => {
                      onClose();
                      onSelectCustomer(c._id);
                    }}
                  >
                    <span
                      className="avatar"
                      style={{
                        width: '28px',
                        height: '28px',
                        fontSize: '11px',
                        backgroundColor: tone.bg,
                        color: tone.fg,
                        borderColor: tone.border,
                      }}
                    >
                      {getInitials(c.name)}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="truncate" style={{ fontWeight: 500 }}>{c.name}</div>
                      <div className="truncate" style={{ fontSize: '11.5px', color: 'var(--ink-muted)' }}>
                        {c.company || c.email}
                      </div>
                    </div>
                    <span className="font-mono" style={{ fontSize: '11.5px', color: 'var(--ink-secondary)' }}>
                      {formatINR(c.totalSpent || 0)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {filteredActions.length > 0 && (
            <div>
              <div className="cmd-group-label">Navigation & Actions</div>
              {filteredActions.map((a) => {
                runningIndex += 1;
                const idx = runningIndex;
                const Icon = a.icon;
                return (
                  <button
                    key={a.id}
                    type="button"
                    className={`cmd-item ${activeIdx === idx ? 'selected' : ''}`}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => {
                      onClose();
                      a.run();
                    }}
                  >
                    <span style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '6px',
                      backgroundColor: 'var(--canvas)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--ink-secondary)',
                      flexShrink: 0,
                    }}>
                      <Icon size={14} />
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 500 }}>{a.label}</div>
                      <div style={{ fontSize: '11.5px', color: 'var(--ink-muted)' }}>{a.hint}</div>
                    </div>
                    {activeIdx === idx && <CornerDownLeft size={13} color="var(--emerald)" />}
                  </button>
                );
              })}
            </div>
          )}

          {!searching && results.length === 0 && filteredActions.length === 0 && (
            <div style={{ padding: '28px 16px', textAlign: 'center', fontSize: '13px', color: 'var(--ink-muted)' }}>
              No clients or commands match &ldquo;{query}&rdquo;
            </div>
          )}
        </div>

        <div style={{
          padding: '8px 16px',
          borderTop: '1px solid var(--border-subtle)',
          backgroundColor: 'var(--surface-tint)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '11px',
          color: 'var(--ink-muted)',
        }}>
          <span>Use ↑ ↓ to navigate · Enter to open</span>
          <span className="font-mono">⌘K</span>
        </div>
      </div>
    </div>
  );
}
