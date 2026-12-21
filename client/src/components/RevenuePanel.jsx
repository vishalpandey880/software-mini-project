import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldAlert,
  ArrowRight,
  RefreshCw,
  IndianRupee,
  ReceiptText,
  Scale,
  Users,
  Code2,
  Calendar,
  Check,
  Minus,
} from 'lucide-react';
import { salesApi } from '../services/api';
import {
  formatINR,
  formatINRCompact,
  getAvatarTone,
  getInitials,
} from '../utils/format';
import { MonthlyRevenueChart, PaymentMethodBreakdown } from './Charts';
import SlideDrawer from './SlideDrawer';

export default function RevenuePanel({ user, refreshKey, onSwitchToOwner, onOpenCustomer }) {
  const isOwner = user?.role === 'owner';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [appliedRange, setAppliedRange] = useState({ startDate: '', endDate: '' });
  const [showPipelineDrawer, setShowPipelineDrawer] = useState(false);

  const fetchSummary = useCallback(async (range = appliedRange) => {
    if (!isOwner) return;
    setLoading(true);
    setError('');
    try {
      const res = await salesApi.getSummary({
        startDate: range.startDate || undefined,
        endDate: range.endDate || undefined,
      });
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Failed to execute sales aggregation pipeline.');
    } finally {
      setLoading(false);
    }
  }, [isOwner, appliedRange]);

  useEffect(() => {
    if (isOwner) fetchSummary();
  }, [isOwner, refreshKey, fetchSummary]);

  const handleApplyDateRange = (e) => {
    e.preventDefault();
    const next = { startDate, endDate };
    setAppliedRange(next);
  };

  const handleClearDates = () => {
    setStartDate('');
    setEndDate('');
    setAppliedRange({ startDate: '', endDate: '' });
  };

  // RBAC Restricted State for Staff Accounts
  if (!isOwner) {
    return (
      <div className="rbac-card">
        <div className="rbac-banner">
          <div>
            <div className="font-mono" style={{
              fontSize: '10.5px',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: 'var(--rail-accent)',
              marginBottom: '8px',
            }}>
              HTTP 403 · Role-Based Access Guard
            </div>
            <h2 className="font-serif" style={{ fontSize: '28px', fontWeight: 500, letterSpacing: '-0.025em', lineHeight: 1.15 }}>
              Revenue intelligence is reserved for Business Owners.
            </h2>
          </div>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '12px',
            backgroundColor: 'rgba(212, 154, 74, 0.16)',
            border: '1px solid rgba(212, 154, 74, 0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--rail-accent)',
            flexShrink: 0,
          }}>
            <ShieldAlert size={22} />
          </div>
        </div>

        <div style={{ padding: '26px 32px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <p style={{ fontSize: '13.5px', color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
            Your active session holds the <strong style={{ color: 'var(--ink)' }}>{user?.role}</strong> role. Financial aggregation pipelines served from <code className="font-mono" style={{ fontSize: '12px', backgroundColor: 'var(--canvas)', padding: '2px 6px', borderRadius: '4px', border: '1px solid var(--border)' }}>GET /api/sales-summary</code> are strictly enforced server-side via JWT role middleware.
          </p>

          {/* Role Permission Matrix */}
          <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Capability</th>
                  <th style={{ textAlign: 'center' }}>Staff</th>
                  <th style={{ textAlign: 'center' }}>Owner</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { label: 'Client directory CRUD & filtering', staff: true, owner: true },
                  { label: 'Touchpoint timelines & notes', staff: true, owner: true },
                  { label: 'Invoice entry & ledger browsing', staff: true, owner: true },
                  { label: 'Aggregated revenue & sales pipeline', staff: false, owner: true },
                ].map((row) => (
                  <tr key={row.label}>
                    <td style={{ fontSize: '13px' }}>{row.label}</td>
                    <td style={{ textAlign: 'center' }}>
                      {row.staff ? <Check size={15} color="var(--emerald)" /> : <Minus size={15} color="var(--ink-dim)" />}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <Check size={15} color="var(--emerald)" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '4px' }}>
            <button type="button" className="btn btn-primary" onClick={onSwitchToOwner}>
              Switch to Owner Session (Rajesh Sharma)
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const overview = data?.overview || {};
  const perCustomer = data?.totalSalesPerCustomer || [];
  const paymentMethods = data?.paymentMethodsBreakdown || [];
  const monthlyTrends = data?.monthlyTrends || [];
  const maxCustomerSpend = Math.max(...perCustomer.map((c) => Number(c.totalSpent) || 0), 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Editorial Header + Date Filter Bar */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: '16px',
        paddingBottom: '18px',
        borderBottom: '1px solid var(--border)',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <span className="badge badge-owner">Owner Authorized</span>
            <span className="font-mono" style={{ fontSize: '10.5px', color: 'var(--ink-muted)' }}>
              GET /api/sales-summary
            </span>
          </div>
          <h2 className="font-serif" style={{ fontSize: '30px', fontWeight: 500, letterSpacing: '-0.03em', lineHeight: 1.1 }}>
            Revenue Intelligence
          </h2>
        </div>

        <form
          onSubmit={handleApplyDateRange}
          style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}
        >
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '0 10px',
            height: '34px',
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--border-strong)',
            borderRadius: 'var(--radius-md)',
          }}>
            <Calendar size={13} color="var(--ink-muted)" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label="Start date"
              style={{ border: 'none', background: 'transparent', fontSize: '12px', outline: 'none' }}
            />
            <span style={{ color: 'var(--ink-dim)', fontSize: '12px' }}>→</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label="End date"
              style={{ border: 'none', background: 'transparent', fontSize: '12px', outline: 'none' }}
            />
          </div>

          <button type="submit" className="btn btn-primary btn-sm" style={{ height: '34px' }} disabled={loading}>
            Apply
          </button>
          {(appliedRange.startDate || appliedRange.endDate) && (
            <button type="button" className="btn btn-ghost btn-sm" style={{ height: '34px' }} onClick={handleClearDates}>
              Clear
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ height: '34px' }}
            onClick={() => setShowPipelineDrawer(true)}
          >
            <Code2 size={13} />
            <span className="hide-sm">Pipeline</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-icon"
            style={{ width: '34px', height: '34px' }}
            title="Refresh aggregation"
            aria-label="Refresh aggregation"
            onClick={() => fetchSummary()}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'spin' : undefined} />
          </button>
        </form>
      </div>

      {error && (
        <div className="callout callout-error">
          <span>{error}</span>
        </div>
      )}

      {/* KPI Strip */}
      {loading && !data ? (
        <div className="kpi-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton" style={{ height: '112px', borderRadius: '12px' }} />
          ))}
        </div>
      ) : (
        <section className="kpi-grid">
          <div className="kpi-card accent-emerald">
            <div className="kpi-top">
              <span className="eyebrow">Gross Revenue</span>
              <span className="kpi-icon" style={{ color: 'var(--emerald)', backgroundColor: 'var(--emerald-soft)' }}>
                <IndianRupee size={14} />
              </span>
            </div>
            <div className="kpi-value">{formatINRCompact(overview.totalRevenue || 0)}</div>
            <div className="kpi-foot font-mono" style={{ fontSize: '11.5px' }}>{formatINR(overview.totalRevenue || 0)} settled</div>
          </div>

          <div className="kpi-card accent-brass">
            <div className="kpi-top">
              <span className="eyebrow">Average Order</span>
              <span className="kpi-icon"><Scale size={14} /></span>
            </div>
            <div className="kpi-value">{formatINRCompact(overview.averageTransactionValue || 0)}</div>
            <div className="kpi-foot font-mono" style={{ fontSize: '11.5px' }}>
              Peak {formatINRCompact(overview.maxTransaction || 0)}
            </div>
          </div>

          <div className="kpi-card accent-teal">
            <div className="kpi-top">
              <span className="eyebrow">Settled Invoices</span>
              <span className="kpi-icon"><ReceiptText size={14} /></span>
            </div>
            <div className="kpi-value">{overview.totalTransactions || 0}</div>
            <div className="kpi-foot">Paid transactions in scope</div>
          </div>

          <div className="kpi-card accent-emerald">
            <div className="kpi-top">
              <span className="eyebrow">Paying Accounts</span>
              <span className="kpi-icon"><Users size={14} /></span>
            </div>
            <div className="kpi-value">{overview.payingCustomersCount || 0}</div>
            <div className="kpi-foot">Distinct customer IDs</div>
          </div>
        </section>
      )}

      {/* Charts Row */}
      <div className="analytics-grid">
        <div className="panel" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Monthly Settlement Trajectory</h3>
              <p style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>Hover any period for invoice volume and INR total</p>
            </div>
          </div>
          <div className="panel-body" style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
            <MonthlyRevenueChart data={monthlyTrends} />
          </div>
        </div>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Settlement by Payment Rail</h3>
              <p style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>Proportional share of gross revenue</p>
            </div>
          </div>
          <div className="panel-body" style={{ flex: 1 }}>
            <PaymentMethodBreakdown data={paymentMethods} totalRevenue={overview.totalRevenue || 0} />
          </div>
        </div>
      </div>

      {/* Customer Revenue Leaderboard */}
      <div className="panel" style={{ overflow: 'hidden' }}>
        <div className="panel-header">
          <div>
            <h3 className="panel-title">Client Revenue Leaderboard</h3>
            <p style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
              Total sales grouped per account · click any client to open dossier
            </p>
          </div>
          <span className="font-mono" style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
            {perCustomer.length} accounts
          </span>
        </div>

        {perCustomer.length === 0 ? (
          <div className="empty-state">
            <p style={{ color: 'var(--ink-muted)', fontSize: '13px' }}>No paid sales found for the selected date range.</p>
          </div>
        ) : (
          <div className="ledger-table-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th style={{ width: '54px' }}>Rank</th>
                  <th>Client</th>
                  <th className="hide-sm">Revenue Share</th>
                  <th style={{ textAlign: 'right' }}>Orders</th>
                  <th className="hide-sm" style={{ textAlign: 'right' }}>Avg Order</th>
                  <th style={{ textAlign: 'right' }}>Total Spent</th>
                </tr>
              </thead>
              <tbody>
                {perCustomer.map((item, idx) => {
                  const tone = getAvatarTone(item.customerName || '');
                  const pct = ((Number(item.totalSpent) || 0) / (overview.totalRevenue || maxCustomerSpend || 1)) * 100;
                  const barPct = ((Number(item.totalSpent) || 0) / maxCustomerSpend) * 100;
                  return (
                    <tr
                      key={item.customerId || idx}
                      className="clickable"
                      onClick={() => item.customerId && onOpenCustomer(item.customerId)}
                    >
                      <td>
                        <span
                          className="font-mono"
                          style={{
                            fontSize: '12px',
                            fontWeight: idx < 3 ? 600 : 400,
                            color: idx === 0 ? 'var(--brass-text)' : 'var(--ink-muted)',
                          }}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                          <span
                            className="avatar"
                            style={{
                              width: '30px',
                              height: '30px',
                              fontSize: '11.5px',
                              backgroundColor: tone.bg,
                              color: tone.fg,
                              borderColor: tone.border,
                            }}
                          >
                            {getInitials(item.customerName)}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div className="truncate" style={{ fontWeight: 600, maxWidth: '280px' }}>{item.customerName}</div>
                            <div className="truncate" style={{ fontSize: '11.5px', color: 'var(--ink-muted)', maxWidth: '280px' }}>
                              {item.customerCompany || item.customerEmail}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="hide-sm" style={{ minWidth: '170px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{
                            flex: 1,
                            height: '7px',
                            borderRadius: '99px',
                            backgroundColor: 'var(--canvas-subtle)',
                            overflow: 'hidden',
                          }}>
                            <div style={{
                              width: `${Math.max(barPct, 3)}%`,
                              height: '100%',
                              borderRadius: '99px',
                              backgroundColor: idx === 0 ? 'var(--brass)' : 'var(--emerald)',
                              transition: 'width 320ms var(--ease-out)',
                            }} />
                          </div>
                          <span className="font-mono" style={{ fontSize: '11px', color: 'var(--ink-muted)', width: '38px', textAlign: 'right' }}>
                            {pct.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                      <td className="font-mono" style={{ textAlign: 'right' }}>
                        {item.purchaseCount}
                      </td>
                      <td className="font-mono hide-sm" style={{ textAlign: 'right', color: 'var(--ink-secondary)' }}>
                        {formatINR(item.averageOrderValue || 0)}
                      </td>
                      <td className="font-mono" style={{ textAlign: 'right', fontWeight: 600, color: 'var(--ink)' }}>
                        {formatINR(item.totalSpent || 0)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MongoDB Aggregation Pipeline Inspector Drawer */}
      <SlideDrawer
        open={showPipelineDrawer}
        onClose={() => setShowPipelineDrawer(false)}
        eyebrow="Technical Inspector"
        title="Aggregation Pipeline"
        subtitle="Exact stages executed by GET /api/sales-summary on MongoDB."
      >
        <div className="callout callout-info">
          <Code2 size={15} style={{ flexShrink: 0, marginTop: '1px' }} />
          <span>
            Both the per-client leaderboard and <code>$facet</code> overview run concurrently via <code>Promise.all</code>.
          </span>
        </div>

        <div>
          <div className="eyebrow" style={{ marginBottom: '6px' }}>Active Filter Parameters</div>
          <pre
            className="font-mono"
            style={{
              padding: '12px 14px',
              backgroundColor: 'var(--rail-bg)',
              color: 'var(--rail-text)',
              borderRadius: 'var(--radius-md)',
              fontSize: '11.5px',
              lineHeight: 1.6,
              overflowX: 'auto',
            }}
          >
{JSON.stringify(data?.filtersApplied || { startDate: null, endDate: null, limit: 50 }, null, 2)}
          </pre>
        </div>

        <div>
          <div className="eyebrow" style={{ marginBottom: '6px' }}>Pipeline 1 · Sales Per Customer</div>
          <pre
            className="font-mono"
            style={{
              padding: '14px',
              backgroundColor: 'var(--rail-bg)',
              color: '#d9e3df',
              borderRadius: 'var(--radius-md)',
              fontSize: '11.5px',
              lineHeight: 1.6,
              overflowX: 'auto',
            }}
          >
{`Purchase.aggregate([
  { $match: { paymentStatus: 'paid'${appliedRange.startDate || appliedRange.endDate ? ', date: { ... }' : ''} } },
  {
    $group: {
      _id: '$customer',
      totalSpent: { $sum: '$amount' },
      purchaseCount: { $sum: 1 },
      averageOrderValue: { $avg: '$amount' }
    }
  },
  {
    $lookup: {
      from: 'customers',
      localField: '_id',
      foreignField: '_id',
      as: 'customerDetails'
    }
  },
  { $unwind: '$customerDetails' },
  { $sort: { totalSpent: -1 } },
  { $limit: ${data?.filtersApplied?.limit || 50} }
])`}
          </pre>
        </div>
      </SlideDrawer>
    </div>
  );
}
