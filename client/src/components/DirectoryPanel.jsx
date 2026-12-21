import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  X,
  Plus,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Users,
} from 'lucide-react';
import { customerApi } from '../services/api';
import {
  formatINR,
  formatRelativeDate,
  getAvatarTone,
  getInitials,
  STATUS_META,
} from '../utils/format';
import CustomerInspector from './CustomerInspector';

const STATUS_OPTIONS = [
  { key: '', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'prospect', label: 'Prospect' },
  { key: 'lead', label: 'Lead' },
  { key: 'inactive', label: 'Inactive' },
];

export default function DirectoryPanel({
  selectedCustomerId,
  onSelectCustomer,
  onAddCustomer,
  onEditCustomer,
  onOpenInteraction,
  onOpenPurchase,
  onDeleteCustomer,
  tagFilter,
  onChangeTagFilter,
  stats,
  refreshKey,
  onTotalChange,
}) {
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('-createdAt');
  const [page, setPage] = useState(1);

  // Debounce search input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Reset page when external tag filter changes
  useEffect(() => {
    setPage(1);
  }, [tagFilter]);

  const fetchList = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await customerApi.getAll({
        search: searchQuery || undefined,
        tag: tagFilter && tagFilter !== 'All' ? tagFilter : undefined,
        status: status || undefined,
        sort,
        page,
        limit: 12,
      });
      const rows = res.data.customers || [];
      const pag = res.data.pagination || { page: 1, limit: 12, total: rows.length, totalPages: 1 };
      setCustomers(rows);
      setPagination(pag);
      onTotalChange?.(pag.total);
    } catch (err) {
      setError(err.message || 'Could not load client directory.');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, tagFilter, status, sort, page, onTotalChange]);

  useEffect(() => {
    fetchList();
  }, [fetchList, refreshKey]);

  // Keyboard ↑ / ↓ stepping when inspector is open
  useEffect(() => {
    if (!selectedCustomerId || customers.length === 0) return;
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const idx = customers.findIndex((c) => c._id === selectedCustomerId);
        if (idx === -1) return;
        e.preventDefault();
        const nextIdx = e.key === 'ArrowDown'
          ? Math.min(customers.length - 1, idx + 1)
          : Math.max(0, idx - 1);
        onSelectCustomer(customers[nextIdx]._id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedCustomerId, customers, onSelectCustomer]);

  const statusCounts = new Map((stats?.byStatus || []).map((s) => [s.status, s.count]));
  const hasActiveFilters = Boolean(searchQuery || status || (tagFilter && tagFilter !== 'All'));

  const resetFilters = () => {
    setSearchInput('');
    setSearchQuery('');
    setStatus('');
    onChangeTagFilter('All');
    setSort('-createdAt');
    setPage(1);
  };

  return (
    <div className={`directory-shell ${selectedCustomerId ? 'has-inspector' : ''}`}>
      {/* Master Ledger Column */}
      <div className="directory-main">
        {/* Toolbar */}
        <div className="directory-toolbar">
          <div className="search-box">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              className="input"
              placeholder="Search name, company, email, or phone…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Search customers"
            />
            {searchInput && (
              <button
                type="button"
                className="search-clear"
                aria-label="Clear search"
                onClick={() => setSearchInput('')}
              >
                <X size={13} />
              </button>
            )}
          </div>

          <select
            className="select select-sm"
            style={{ width: '168px', height: '36px' }}
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            aria-label="Sort clients"
          >
            <option value="-createdAt">Newest First</option>
            <option value="createdAt">Oldest First</option>
            <option value="name:asc">Name (A → Z)</option>
            <option value="name:desc">Name (Z → A)</option>
            <option value="-totalSpent">Highest Spend</option>
            <option value="-lastContactDate">Recent Contact</option>
          </select>

          {hasActiveFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
              <RotateCcw size={13} />
              Reset
            </button>
          )}
        </div>

        {/* Status Filter Pills + Active Tag */}
        <div className="status-pills-bar">
          {STATUS_OPTIONS.map((opt) => {
            const count = opt.key ? statusCounts.get(opt.key) : stats?.totalCustomers;
            const active = status === opt.key;
            return (
              <button
                key={opt.key || 'all'}
                type="button"
                className={`filter-pill ${active ? 'active' : ''}`}
                onClick={() => {
                  setStatus(opt.key);
                  setPage(1);
                }}
              >
                <span>{opt.label}</span>
                {typeof count === 'number' && (
                  <span className="filter-pill-count">{count}</span>
                )}
              </button>
            );
          })}

          {tagFilter && tagFilter !== 'All' && (
            <span className="tag-chip tag-chip-removable" style={{ marginLeft: 'auto' }}>
              <span>Segment: {tagFilter}</span>
              <button
                type="button"
                aria-label="Remove segment filter"
                onClick={() => onChangeTagFilter('All')}
              >
                <X size={12} />
              </button>
            </span>
          )}
        </div>

        {/* Ledger Table Card */}
        <div className="directory-list-card">
          <div className="directory-list-scroll">
            {loading ? (
              <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="skeleton" style={{ height: '48px', width: '100%' }} />
                ))}
              </div>
            ) : error ? (
              <div className="empty-state">
                <p style={{ color: 'var(--rust)', fontSize: '13.5px', fontWeight: 500 }}>{error}</p>
                <button type="button" className="btn btn-secondary btn-sm" onClick={fetchList}>
                  Retry
                </button>
              </div>
            ) : customers.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon"><Users size={20} /></div>
                <h3 className="font-serif" style={{ fontSize: '19px', fontWeight: 500 }}>No matching accounts</h3>
                <p style={{ fontSize: '13px', color: 'var(--ink-muted)', maxWidth: '300px' }}>
                  {hasActiveFilters
                    ? 'Try broadening your search terms or clearing active segment filters.'
                    : 'Register your first client record to start building your ledger.'}
                </p>
                <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                  {hasActiveFilters && (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
                      Clear filters
                    </button>
                  )}
                  <button type="button" className="btn btn-primary btn-sm" onClick={onAddCustomer}>
                    <Plus size={13} /> New Client
                  </button>
                </div>
              </div>
            ) : (
              <table className="ledger-table">
                <thead>
                  <tr>
                    <th>Account</th>
                    <th>Status</th>
                    {!selectedCustomerId && <th className="hide-sm">Segments</th>}
                    {!selectedCustomerId && <th className="hide-sm">Last Touchpoint</th>}
                    <th style={{ textAlign: 'right' }}>Total Spend</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c) => {
                    const isSelected = c._id === selectedCustomerId;
                    const tone = getAvatarTone(c.name);
                    const sMeta = STATUS_META[c.status] || STATUS_META.lead;
                    return (
                      <tr
                        key={c._id}
                        className={`clickable ${isSelected ? 'selected' : ''}`}
                        onClick={() => onSelectCustomer(c._id)}
                      >
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '11px', minWidth: 0 }}>
                            <span
                              className="avatar"
                              style={{
                                width: '34px',
                                height: '34px',
                                fontSize: '12.5px',
                                backgroundColor: tone.bg,
                                color: tone.fg,
                                borderColor: tone.border,
                              }}
                            >
                              {getInitials(c.name)}
                            </span>
                            <div style={{ minWidth: 0 }}>
                              <div className="truncate" style={{ fontWeight: 600, maxWidth: selectedCustomerId ? '260px' : '300px' }}>
                                {c.name}
                              </div>
                              <div className="truncate" style={{ fontSize: '12px', color: 'var(--ink-muted)', maxWidth: selectedCustomerId ? '260px' : '300px' }}>
                                {c.company || c.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${sMeta.className}`}>
                            <span className="badge-dot" />
                            {sMeta.label}
                          </span>
                        </td>
                        {!selectedCustomerId && (
                          <td className="hide-sm">
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', maxWidth: '220px' }}>
                              {(c.tags || []).slice(0, 3).map((tag) => (
                                <span
                                  key={tag}
                                  className="tag-chip"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onChangeTagFilter(tag);
                                  }}
                                  style={{ cursor: 'pointer' }}
                                >
                                  {tag}
                                </span>
                              ))}
                              {(c.tags?.length || 0) > 3 && (
                                <span className="tag-chip">+{c.tags.length - 3}</span>
                              )}
                            </div>
                          </td>
                        )}
                        {!selectedCustomerId && (
                          <td className="hide-sm" style={{ fontSize: '12px', color: 'var(--ink-muted)', whiteSpace: 'nowrap' }}>
                            {formatRelativeDate(c.lastContactDate)}
                          </td>
                        )}
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <div className="font-mono" style={{ fontSize: '13px', fontWeight: 500 }}>
                            {formatINR(c.totalSpent || 0)}
                          </div>
                          <div className="font-mono" style={{ fontSize: '10px', color: 'var(--ink-muted)' }}>
                            {c.totalPurchases || 0} {c.totalPurchases === 1 ? 'inv' : 'invs'}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination Footer */}
          <div className="directory-pagination">
            <span className="font-mono" style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
              {pagination.total} {pagination.total === 1 ? 'account' : 'accounts'} · Page {pagination.page} of {pagination.totalPages}
              {selectedCustomerId && <span className="hide-sm"> · ↑↓ to step</span>}
            </span>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={13} /> Prev
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page >= pagination.totalPages || loading}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              >
                Next <ChevronRight size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right-Side Persistent Customer Inspector Panel */}
      {selectedCustomerId && (
        <>
          <div
            className="inspector-mobile-backdrop"
            onClick={() => onSelectCustomer(null)}
            aria-hidden="true"
          />
          <CustomerInspector
            customerId={selectedCustomerId}
            refreshKey={refreshKey}
            onClose={() => onSelectCustomer(null)}
            onEdit={onEditCustomer}
            onDelete={onDeleteCustomer}
            onLogInteraction={onOpenInteraction}
            onRecordPurchase={onOpenPurchase}
          />
        </>
      )}
    </div>
  );
}
