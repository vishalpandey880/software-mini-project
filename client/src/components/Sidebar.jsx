import React from 'react';
import {
  LayoutDashboard,
  Users,
  ReceiptText,
  TrendingUp,
  LogOut,
  ArrowRightLeft,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { getDisplayName, getInitials } from '../utils/format';

const BrandMark = () => (
  <svg width="18" height="18" viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <path d="M9 27L18 8L27 27" stroke="#EDE9E0" strokeWidth="2.8" strokeLinecap="square" strokeLinejoin="miter" />
    <path d="M12.5 20.5H23.5" stroke="#D49A4A" strokeWidth="2.8" strokeLinecap="square" />
    <circle cx="28" cy="25.5" r="2.5" fill="#D49A4A" />
  </svg>
);

export default function Sidebar({
  user,
  activeView,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  stats,
  activeTagFilter,
  onSelectTag,
  onSwitchRole,
  onLogout,
}) {
  const isOwner = user?.role === 'owner';
  const topTags = stats?.topTags?.slice(0, 6) || [];
  const totalClients = stats?.totalCustomers;

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      id: 'directory',
      label: 'Directory',
      icon: Users,
      badge: typeof totalClients === 'number' ? String(totalClients) : null,
    },
    { id: 'invoices', label: 'Invoices', icon: ReceiptText },
    {
      id: 'revenue',
      label: 'Revenue',
      icon: TrendingUp,
      badge: isOwner ? 'Owner' : null,
      accentBadge: isOwner,
      locked: !isOwner,
    },
  ];

  const handleNav = (id) => {
    onNavigate(id);
    onCloseMobile();
  };

  return (
    <>
      <div
        className={`rail-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside className={`rail ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`} aria-label="Primary navigation">
        {/* Brand */}
        <div className="rail-brand">
          <div className="brand-mark">
            <BrandMark />
          </div>
          {!collapsed && (
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="brand-wordmark">
                Artha<span>.</span>
              </div>
              <div className="brand-sub">Client Ledger</div>
            </div>
          )}
          {mobileOpen && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              style={{ color: 'var(--rail-text-muted)', padding: '4px', display: 'flex' }}
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Scrollable nav & segments */}
        <div className="rail-scroll">
          <div style={{ width: '100%' }}>
            {!collapsed && <div className="rail-section-label">Workspace</div>}
            <nav className="rail-nav">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`rail-item ${active ? 'active' : ''}`}
                    onClick={() => handleNav(item.id)}
                    title={collapsed ? item.label : undefined}
                    aria-current={active ? 'page' : undefined}
                  >
                    <Icon size={17} strokeWidth={active ? 2 : 1.75} style={{ flexShrink: 0 }} />
                    {!collapsed && (
                      <>
                        <span className="truncate">{item.label}</span>
                        {item.badge && (
                          <span className={`rail-item-meta ${item.accentBadge ? 'accent' : ''}`}>
                            {item.badge}
                          </span>
                        )}
                        {item.locked && (
                          <Lock size={12} color="var(--rail-text-dim)" style={{ marginLeft: 'auto' }} />
                        )}
                      </>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Segment Quick Filters */}
          {!collapsed && topTags.length > 0 && (
            <div style={{ width: '100%' }}>
              <div className="rail-section-label">Segments</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                {topTags.map((t) => {
                  const isActive = activeView === 'directory' && activeTagFilter === t.tag;
                  return (
                    <button
                      key={t.tag}
                      type="button"
                      className={`rail-tag-row ${isActive ? 'active' : ''}`}
                      onClick={() => {
                        onSelectTag(isActive ? 'All' : t.tag);
                        onCloseMobile();
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                        <span className="rail-tag-dot" />
                        <span className="truncate">{t.tag}</span>
                      </span>
                      <span className="font-mono" style={{ fontSize: '10.5px', opacity: 0.7 }}>
                        {t.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Account Dock */}
        <div className="rail-footer">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="rail-foot-btn hide-sm"
            style={{ width: '100%', marginBottom: '2px' }}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen size={14} /> : (
              <>
                <PanelLeftClose size={14} />
                <span>Collapse Rail</span>
              </>
            )}
          </button>

          <div className="rail-user-card" title={collapsed ? `${getDisplayName(user?.name)} (${user?.role})` : undefined}>
            <div className="rail-user-avatar">{getInitials(user?.name)}</div>
            {!collapsed && (
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="truncate" style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--rail-text)' }}>
                  {getDisplayName(user?.name)}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '1px' }}>
                  <span style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    backgroundColor: isOwner ? '#d49a4a' : '#6bc7a3',
                  }} />
                  <span className="font-mono" style={{ fontSize: '10px', color: 'var(--rail-text-muted)', textTransform: 'uppercase' }}>
                    {user?.role}
                  </span>
                </div>
              </div>
            )}
          </div>

          {!collapsed ? (
            <div className="rail-actions-row">
              <button
                type="button"
                className="rail-foot-btn"
                onClick={() => onSwitchRole(isOwner ? 'staff' : 'owner')}
                title={`Switch demo session to ${isOwner ? 'Staff' : 'Owner'}`}
              >
                <ArrowRightLeft size={12} />
                <span>{isOwner ? 'Staff' : 'Owner'}</span>
              </button>
              <button
                type="button"
                className="rail-foot-btn"
                onClick={onLogout}
              >
                <LogOut size={12} />
                <span>Exit</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="rail-foot-btn"
              onClick={onLogout}
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut size={14} />
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
