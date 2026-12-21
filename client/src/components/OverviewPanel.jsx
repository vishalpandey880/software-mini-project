import React, { useState, useEffect } from 'react';
import {
  Users,
  CheckCircle2,
  Compass,
  IndianRupee,
  ReceiptText,
  ArrowUpRight,
  Plus,
  Lock,
  Sparkles,
} from 'lucide-react';
import { customerApi, purchaseApi, salesApi } from '../services/api';
import {
  formatINR,
  formatINRCompact,
  formatDate,
  formatRelativeDate,
  getAvatarTone,
  getDisplayName,
  getInitials,
  STATUS_META,
  PAYMENT_STATUS_META,
  PAYMENT_METHOD_LABELS,
} from '../utils/format';
import { StatusDistributionBar } from './Charts';

export default function OverviewPanel({
  user,
  stats,
  refreshKey,
  onOpenCustomer,
  onNavigate,
  onSelectTag,
  onAddCustomer,
  onSwitchRole,
}) {
  const isOwner = user?.role === 'owner';
  const [recentCustomers, setRecentCustomers] = useState([]);
  const [recentInvoices, setRecentInvoices] = useState([]);
  const [salesOverview, setSalesOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const requests = [
          customerApi.getAll({ sort: '-totalSpent', limit: 6 }),
          purchaseApi.getAll({ limit: 5 }),
        ];
        if (isOwner) {
          requests.push(salesApi.getSummary({ limit: 5 }).catch(() => null));
        }
        const [custRes, invRes, salesRes] = await Promise.all(requests);
        if (!cancelled) {
          setRecentCustomers(custRes?.data?.customers || []);
          setRecentInvoices(invRes?.data?.purchases || []);
          setSalesOverview(salesRes?.data?.overview || null);
        }
      } catch {
        // Keep partial state gracefully
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [isOwner, refreshKey]);

  const statusMap = new Map((stats?.byStatus || []).map((s) => [s.status, s.count]));
  const totalClients = stats?.totalCustomers ?? recentCustomers.length;
  const activeClients = statusMap.get('active') || 0;
  const pipelineCount = (statusMap.get('lead') || 0) + (statusMap.get('prospect') || 0);
  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Editorial Header Banner */}
      <section style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: '16px',
        paddingBottom: '18px',
        borderBottom: '1px solid var(--border)',
      }}>
        <div>
          <div className="eyebrow" style={{ marginBottom: '6px' }}>{todayLabel}</div>
          <h2 className="font-serif" style={{ fontSize: 'clamp(26px, 3vw, 34px)', fontWeight: 500, letterSpacing: '-0.03em', lineHeight: 1.1 }}>
            Good day, {getDisplayName(user?.name).split(' ')[0]}.
          </h2>
          <p style={{ fontSize: '13.5px', color: 'var(--ink-secondary)', marginTop: '6px' }}>
            {isOwner
              ? 'Full owner ledger active — client accounts, invoices, and aggregated revenue intelligence.'
              : 'Staff workspace active — client records and touchpoints enabled. Revenue aggregation is restricted to owners.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('directory')}>
            Open Directory
            <ArrowUpRight size={13} />
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={onAddCustomer}>
            <Plus size={14} />
            Register Client
          </button>
        </div>
      </section>

      {/* KPI Strip */}
      <section className="kpi-grid">
        <div className="kpi-card accent-emerald">
          <div className="kpi-top">
            <span className="eyebrow">Total Accounts</span>
            <span className="kpi-icon"><Users size={14} /></span>
          </div>
          <div className="kpi-value">{totalClients}</div>
          <div className="kpi-foot">Registered across all segments</div>
        </div>

        <div className="kpi-card accent-teal">
          <div className="kpi-top">
            <span className="eyebrow">Active Clients</span>
            <span className="kpi-icon"><CheckCircle2 size={14} /></span>
          </div>
          <div className="kpi-value">{activeClients}</div>
          <div className="kpi-foot">
            {totalClients ? `${Math.round((activeClients / totalClients) * 100)}% of ledger active` : 'No records yet'}
          </div>
        </div>

        <div className="kpi-card accent-brass">
          <div className="kpi-top">
            <span className="eyebrow">Open Pipeline</span>
            <span className="kpi-icon"><Compass size={14} /></span>
          </div>
          <div className="kpi-value">{pipelineCount}</div>
          <div className="kpi-foot">
            {statusMap.get('lead') || 0} leads · {statusMap.get('prospect') || 0} prospects
          </div>
        </div>

        {isOwner ? (
          <div
            className="kpi-card accent-emerald"
            style={{ cursor: 'pointer' }}
            onClick={() => onNavigate('revenue')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onNavigate('revenue')}
          >
            <div className="kpi-top">
              <span className="eyebrow">Gross Revenue</span>
              <span className="kpi-icon" style={{ color: 'var(--emerald)', backgroundColor: 'var(--emerald-soft)' }}>
                <IndianRupee size={14} />
              </span>
            </div>
            <div className="kpi-value">
              {salesOverview ? formatINRCompact(salesOverview.totalRevenue) : '—'}
            </div>
            <div className="kpi-foot" style={{ color: 'var(--emerald-text)', fontWeight: 500 }}>
              {salesOverview
                ? `${salesOverview.totalTransactions} settled invoices · View report →`
                : 'Owner sales summary →'}
            </div>
          </div>
        ) : (
          <div
            className="kpi-card accent-rust"
            style={{ cursor: 'pointer' }}
            onClick={() => onSwitchRole('owner')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onSwitchRole('owner')}
          >
            <div className="kpi-top">
              <span className="eyebrow">Revenue Summary</span>
              <span className="kpi-icon" style={{ color: 'var(--brass-text)', backgroundColor: 'var(--brass-soft)' }}>
                <Lock size={14} />
              </span>
            </div>
            <div className="kpi-value" style={{ fontSize: '22px', color: 'var(--ink-secondary)', paddingTop: '4px' }}>
              Owner Only
            </div>
            <div className="kpi-foot" style={{ color: 'var(--brass-text)', fontWeight: 500 }}>
              RBAC protected · Switch to Owner →
            </div>
          </div>
        )}
      </section>

      {/* Main Two-Column Editorial Spread */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
        gap: '18px',
        alignItems: 'start',
      }}>
        {/* Left: Key Accounts Ledger */}
        <div className="panel" style={{ overflow: 'hidden' }}>
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Top Client Accounts</h3>
              <p style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>Ordered by cumulative recorded spend</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('directory')}>
              View all <ArrowUpRight size={13} />
            </button>
          </div>

          {loading ? (
            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="skeleton" style={{ height: '42px', width: '100%' }} />
              ))}
            </div>
          ) : recentCustomers.length === 0 ? (
            <div className="empty-state">
              <p style={{ color: 'var(--ink-muted)', fontSize: '13px' }}>No clients registered yet.</p>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onAddCustomer}>
                <Plus size={13} /> Add first client
              </button>
            </div>
          ) : (
            <div className="ledger-table-wrap">
              <table className="ledger-table">
                <thead>
                  <tr>
                    <th>Client</th>
                    <th>Status</th>
                    <th className="hide-sm">Last Contact</th>
                    <th style={{ textAlign: 'right' }}>Total Spend</th>
                  </tr>
                </thead>
                <tbody>
                  {recentCustomers.map((c) => {
                    const tone = getAvatarTone(c.name);
                    const status = STATUS_META[c.status] || STATUS_META.lead;
                    return (
                      <tr
                        key={c._id}
                        className="clickable"
                        onClick={() => onOpenCustomer(c._id)}
                      >
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                            <span
                              className="avatar"
                              style={{
                                width: '32px',
                                height: '32px',
                                fontSize: '12px',
                                backgroundColor: tone.bg,
                                color: tone.fg,
                                borderColor: tone.border,
                              }}
                            >
                              {getInitials(c.name)}
                            </span>
                            <div style={{ minWidth: 0 }}>
                              <div className="truncate" style={{ fontWeight: 600, maxWidth: '210px' }}>{c.name}</div>
                              <div className="truncate" style={{ fontSize: '11.5px', color: 'var(--ink-muted)', maxWidth: '210px' }}>
                                {c.company || c.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${status.className}`}>
                            <span className="badge-dot" />
                            {status.label}
                          </span>
                        </td>
                        <td className="hide-sm" style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
                          {formatRelativeDate(c.lastContactDate)}
                        </td>
                        <td className="font-mono" style={{ textAlign: 'right', fontWeight: 500 }}>
                          {formatINR(c.totalSpent || 0)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Column: Funnel + Segments + Recent Invoices */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Pipeline Composition */}
          <div className="panel">
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Account Composition</h3>
                <p style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>Distribution across lifecycle stages</p>
              </div>
              <Sparkles size={15} color="var(--brass)" />
            </div>
            <div className="panel-body">
              <StatusDistributionBar byStatus={stats?.byStatus || []} total={totalClients} />

              {(stats?.topTags?.length || 0) > 0 && (
                <div style={{ marginTop: '18px', paddingTop: '16px', borderTop: '1px solid var(--border-subtle)' }}>
                  <div className="eyebrow" style={{ marginBottom: '10px' }}>Top Segments</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {stats.topTags.slice(0, 8).map((t) => (
                      <button
                        key={t.tag}
                        type="button"
                        className="tag-chip"
                        style={{ cursor: 'pointer', padding: '4px 9px' }}
                        onClick={() => onSelectTag(t.tag)}
                      >
                        <span>{t.tag}</span>
                        <span style={{ opacity: 0.6 }}>· {t.count}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Recent Invoices */}
          <div className="panel" style={{ overflow: 'hidden' }}>
            <div className="panel-header">
              <div>
                <h3 className="panel-title">Recent Ledger Entries</h3>
                <p style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>Latest recorded invoices</p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('invoices')}>
                Full ledger <ArrowUpRight size={13} />
              </button>
            </div>

            {loading ? (
              <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {[1, 2, 3].map((i) => (
                  <div key={i} className="skeleton" style={{ height: '38px' }} />
                ))}
              </div>
            ) : recentInvoices.length === 0 ? (
              <div className="empty-state" style={{ padding: '28px 16px' }}>
                <ReceiptText size={20} color="var(--ink-muted)" />
                <p style={{ fontSize: '12.5px', color: 'var(--ink-muted)' }}>No invoices recorded yet.</p>
              </div>
            ) : (
              <div>
                {recentInvoices.map((inv, idx) => {
                  const pMeta = PAYMENT_STATUS_META[inv.paymentStatus] || PAYMENT_STATUS_META.paid;
                  return (
                    <div
                      key={inv._id}
                      onClick={() => onNavigate('invoices')}
                      style={{
                        padding: '12px 20px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        borderTop: idx === 0 ? 'none' : '1px solid var(--border-subtle)',
                        cursor: 'pointer',
                        transition: 'background-color var(--t-fast)',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--surface-hover)'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span className="font-mono" style={{ fontSize: '12px', fontWeight: 500, color: 'var(--ink)' }}>
                            {inv.invoiceNumber}
                          </span>
                          <span className={`badge ${pMeta.className}`} style={{ fontSize: '10px', padding: '1.5px 6px' }}>
                            {pMeta.label}
                          </span>
                        </div>
                        <div className="truncate" style={{ fontSize: '12px', color: 'var(--ink-muted)', marginTop: '2px' }}>
                          {inv.customer?.name || 'Client'} · {PAYMENT_METHOD_LABELS[inv.paymentMethod] || inv.paymentMethod}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div className="font-mono" style={{ fontSize: '13px', fontWeight: 500, color: 'var(--ink)' }}>
                          {formatINR(inv.amount)}
                        </div>
                        <div className="font-mono" style={{ fontSize: '10.5px', color: 'var(--ink-muted)' }}>
                          {formatDate(inv.date, { style: 'short' })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
