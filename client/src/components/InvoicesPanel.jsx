import React, { useState, useEffect, useCallback } from 'react';
import {
  ReceiptText,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  RotateCcw,
} from 'lucide-react';
import { purchaseApi } from '../services/api';
import {
  formatINR,
  formatDate,
  getDisplayName,
  PAYMENT_STATUS_META,
  PAYMENT_METHOD_LABELS,
} from '../utils/format';
import SlideDrawer from './SlideDrawer';

const STATUS_FILTERS = [
  { key: '', label: 'All Entries' },
  { key: 'paid', label: 'Paid' },
  { key: 'pending', label: 'Pending' },
  { key: 'refunded', label: 'Refunded' },
];

export default function InvoicesPanel({ refreshKey, onOpenCustomer }) {
  const [purchases, setPurchases] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [paymentStatus, setPaymentStatus] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [page, setPage] = useState(1);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await purchaseApi.getAll({
        paymentStatus: paymentStatus || undefined,
        paymentMethod: paymentMethod || undefined,
        page,
        limit: 15,
      });
      setPurchases(res.data?.purchases || []);
      setPagination(res.data?.pagination || { page: 1, limit: 15, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message || 'Could not load invoice ledger.');
    } finally {
      setLoading(false);
    }
  }, [paymentStatus, paymentMethod, page]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices, refreshKey]);

  const pageTotal = purchases.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const hasFilters = Boolean(paymentStatus || paymentMethod);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Editorial Intro & Summary */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: '14px',
        paddingBottom: '16px',
        borderBottom: '1px solid var(--border)',
      }}>
        <div>
          <div className="eyebrow" style={{ marginBottom: '5px' }}>Transaction Register</div>
          <h2 className="font-serif" style={{ fontSize: '28px', fontWeight: 500, letterSpacing: '-0.025em', lineHeight: 1.15 }}>
            Invoices &amp; Receipts
          </h2>
        </div>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '20px',
          padding: '10px 18px',
          backgroundColor: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)',
        }}>
          <div>
            <div className="eyebrow" style={{ fontSize: '9px' }}>Matching Entries</div>
            <div className="font-serif tabular" style={{ fontSize: '20px', fontWeight: 500 }}>{pagination.total}</div>
          </div>
          <div style={{ width: '1px', height: '28px', backgroundColor: 'var(--border)' }} />
          <div>
            <div className="eyebrow" style={{ fontSize: '9px' }}>Page Value</div>
            <div className="font-serif tabular" style={{ fontSize: '20px', fontWeight: 500, color: 'var(--emerald-text)' }}>
              {formatINR(pageTotal)}
            </div>
          </div>
        </div>
      </div>

      {/* Filters Row */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.key || 'all'}
              type="button"
              className={`filter-pill ${paymentStatus === f.key ? 'active' : ''}`}
              onClick={() => {
                setPaymentStatus(f.key);
                setPage(1);
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <select
            className="select select-sm"
            style={{ width: '190px' }}
            value={paymentMethod}
            onChange={(e) => {
              setPaymentMethod(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by payment method"
          >
            <option value="">All Payment Rails</option>
            <option value="bank_transfer">Bank Transfer / RTGS</option>
            <option value="upi">UPI</option>
            <option value="credit_card">Credit Card</option>
            <option value="cash">Cash</option>
            <option value="stripe">Stripe</option>
            <option value="paypal">PayPal</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setPaymentStatus('');
                setPaymentMethod('');
                setPage(1);
              }}
            >
              <RotateCcw size={12} /> Reset
            </button>
          )}
        </div>
      </div>

      {/* Ledger Table */}
      <div className="panel" style={{ overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="skeleton" style={{ height: '44px' }} />
            ))}
          </div>
        ) : error ? (
          <div className="empty-state">
            <p style={{ color: 'var(--rust)', fontSize: '13.5px' }}>{error}</p>
            <button type="button" className="btn btn-secondary btn-sm" onClick={fetchInvoices}>
              Retry
            </button>
          </div>
        ) : purchases.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><ReceiptText size={20} /></div>
            <h3 className="font-serif" style={{ fontSize: '19px', fontWeight: 500 }}>No ledger entries found</h3>
            <p style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>
              {hasFilters ? 'Adjust your status or payment rail filter.' : 'Record an invoice from any client dossier to populate this register.'}
            </p>
          </div>
        ) : (
          <div className="ledger-table-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Client</th>
                  <th>Date</th>
                  <th className="hide-sm">Payment Rail</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {purchases.map((inv) => {
                  const pMeta = PAYMENT_STATUS_META[inv.paymentStatus] || PAYMENT_STATUS_META.paid;
                  return (
                    <tr
                      key={inv._id}
                      className="clickable"
                      onClick={() => setSelectedInvoice(inv)}
                    >
                      <td>
                        <span className="font-mono" style={{ fontWeight: 500, fontSize: '12.5px' }}>
                          {inv.invoiceNumber}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 500 }}>{inv.customer?.name || 'Deleted Account'}</div>
                        <div style={{ fontSize: '11.5px', color: 'var(--ink-muted)' }}>
                          {inv.customer?.company || inv.customer?.email || '—'}
                        </div>
                      </td>
                      <td className="font-mono" style={{ fontSize: '12px', color: 'var(--ink-secondary)', whiteSpace: 'nowrap' }}>
                        {formatDate(inv.date)}
                      </td>
                      <td className="hide-sm" style={{ fontSize: '12.5px', color: 'var(--ink-secondary)' }}>
                        {PAYMENT_METHOD_LABELS[inv.paymentMethod] || inv.paymentMethod}
                      </td>
                      <td>
                        <span className={`badge ${pMeta.className}`}>
                          <span className="badge-dot" />
                          {pMeta.label}
                        </span>
                      </td>
                      <td className="font-mono" style={{ textAlign: 'right', fontWeight: 500, whiteSpace: 'nowrap' }}>
                        {formatINR(inv.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="directory-pagination">
          <span className="font-mono" style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} entries)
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

      {/* Receipt Inspector Side Drawer */}
      <SlideDrawer
        open={Boolean(selectedInvoice)}
        onClose={() => setSelectedInvoice(null)}
        eyebrow="Ledger Receipt"
        title={selectedInvoice?.invoiceNumber || ''}
        subtitle={selectedInvoice ? `Issued ${formatDate(selectedInvoice.date, { style: 'long' })}` : ''}
        footer={selectedInvoice?.customer?._id && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const id = selectedInvoice.customer._id;
              setSelectedInvoice(null);
              onOpenCustomer(id);
            }}
          >
            Open Client Dossier <ArrowUpRight size={14} />
          </button>
        )}
      >
        {selectedInvoice && (() => {
          const pMeta = PAYMENT_STATUS_META[selectedInvoice.paymentStatus] || PAYMENT_STATUS_META.paid;
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Formal Receipt Summary Band */}
              <div style={{
                padding: '20px',
                borderRadius: 'var(--radius-lg)',
                backgroundColor: 'var(--rail-bg)',
                color: 'var(--rail-text)',
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                gap: '12px',
              }}>
                <div>
                  <div className="font-mono" style={{ fontSize: '10px', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--rail-accent)' }}>
                    Invoice Amount
                  </div>
                  <div className="font-serif tabular" style={{ fontSize: '34px', fontWeight: 500, lineHeight: 1.1, marginTop: '4px' }}>
                    {formatINR(selectedInvoice.amount)}
                  </div>
                </div>
                <span className={`badge ${pMeta.className}`}>
                  <span className="badge-dot" />
                  {pMeta.label}
                </span>
              </div>

              {/* Metadata Grid */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '14px',
                padding: '16px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--surface-tint)',
                border: '1px solid var(--border)',
              }}>
                <div>
                  <div className="eyebrow" style={{ fontSize: '9px' }}>Billed To</div>
                  <div style={{ fontSize: '13.5px', fontWeight: 600, marginTop: '3px' }}>
                    {selectedInvoice.customer?.name || 'Deleted Account'}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
                    {selectedInvoice.customer?.company || selectedInvoice.customer?.email}
                  </div>
                </div>
                <div>
                  <div className="eyebrow" style={{ fontSize: '9px' }}>Payment Rail</div>
                  <div style={{ fontSize: '13.5px', fontWeight: 600, marginTop: '3px' }}>
                    {PAYMENT_METHOD_LABELS[selectedInvoice.paymentMethod] || selectedInvoice.paymentMethod}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
                    Recorded by {getDisplayName(selectedInvoice.recordedBy?.name || 'System')}
                  </div>
                </div>
              </div>

              {/* Line Items Table */}
              <div>
                <div className="eyebrow" style={{ marginBottom: '8px' }}>Itemized Breakdown</div>
                {selectedInvoice.items?.length > 0 ? (
                  <div style={{
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                  }}>
                    <table className="ledger-table">
                      <thead>
                        <tr>
                          <th>Description</th>
                          <th style={{ textAlign: 'right' }}>Qty</th>
                          <th style={{ textAlign: 'right' }}>Unit</th>
                          <th style={{ textAlign: 'right' }}>Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedInvoice.items.map((it, idx) => (
                          <tr key={idx}>
                            <td style={{ fontWeight: 500 }}>{it.name}</td>
                            <td className="font-mono" style={{ textAlign: 'right' }}>{it.quantity}</td>
                            <td className="font-mono" style={{ textAlign: 'right', color: 'var(--ink-secondary)' }}>
                              {formatINR(it.unitPrice)}
                            </td>
                            <td className="font-mono" style={{ textAlign: 'right', fontWeight: 500 }}>
                              {formatINR(it.quantity * it.unitPrice)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p style={{ fontSize: '13px', color: 'var(--ink-muted)', fontStyle: 'italic' }}>
                    No itemized line items attached to this entry.
                  </p>
                )}
              </div>

              {selectedInvoice.notes && (
                <div>
                  <div className="eyebrow" style={{ marginBottom: '6px' }}>Payment Notes</div>
                  <div style={{
                    padding: '12px 14px',
                    backgroundColor: 'var(--surface-tint)',
                    border: '1px dashed var(--border-strong)',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '13px',
                    color: 'var(--ink-secondary)',
                  }}>
                    {selectedInvoice.notes}
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </SlideDrawer>
    </div>
  );
}
