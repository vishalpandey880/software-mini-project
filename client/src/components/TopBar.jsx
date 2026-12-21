import React from 'react';
import { Menu, Search, Plus } from 'lucide-react';

const VIEW_HEADERS = {
  overview: { title: 'Overview', sub: 'Executive Ledger' },
  directory: { title: 'Client Directory', sub: 'Master–Detail View' },
  invoices: { title: 'Invoices Ledger', sub: 'Recorded Transactions' },
  revenue: { title: 'Revenue Intelligence', sub: 'Owner Aggregation' },
};

export default function TopBar({
  activeView,
  subtitleOverride,
  onOpenMobileMenu,
  onOpenCommandPalette,
  onAddCustomer,
}) {
  const meta = VIEW_HEADERS[activeView] || VIEW_HEADERS.overview;

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="btn btn-ghost btn-icon mobile-menu-btn"
          aria-label="Open navigation menu"
          onClick={onOpenMobileMenu}
        >
          <Menu size={19} />
        </button>

        <div className="topbar-title-group">
          <h1 className="topbar-title truncate">{meta.title}</h1>
          <span className="topbar-sub">{subtitleOverride || meta.sub}</span>
        </div>
      </div>

      <div className="topbar-right">
        <button
          type="button"
          className="cmd-trigger"
          onClick={onOpenCommandPalette}
          aria-label="Search clients and commands"
        >
          <Search size={14} />
          <span className="cmd-text">Quick jump…</span>
          <span className="kbd">⌘K</span>
        </button>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          style={{ height: '34px', padding: '0 13px' }}
          onClick={onAddCustomer}
        >
          <Plus size={14} />
          <span className="hide-sm">New Client</span>
        </button>
      </div>
    </header>
  );
}
