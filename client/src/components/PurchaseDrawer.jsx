import React, { useState, useEffect } from 'react';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import { purchaseApi } from '../services/api';
import { formatINR } from '../utils/format';
import SlideDrawer from './SlideDrawer';

const EMPTY_ITEM = () => ({ name: '', quantity: 1, unitPrice: '' });

export default function PurchaseDrawer({ open, customer, onClose, onSaved }) {
  const [items, setItems] = useState([EMPTY_ITEM()]);
  const [manualAmount, setManualAmount] = useState('');
  const [autoTotal, setAutoTotal] = useState(true);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('bank_transfer');
  const [paymentStatus, setPaymentStatus] = useState('paid');
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setItems([EMPTY_ITEM()]);
    setManualAmount('');
    setAutoTotal(true);
    setInvoiceNumber('');
    setPaymentMethod('bank_transfer');
    setPaymentStatus('paid');
    setDate(new Date().toISOString().slice(0, 10));
    setNotes('');
    setError('');
  }, [open, customer]);

  const computedTotal = items.reduce((sum, it) => {
    const qty = Math.max(0, Number(it.quantity) || 0);
    const price = Math.max(0, Number(it.unitPrice) || 0);
    return sum + qty * price;
  }, 0);

  const effectiveAmount = autoTotal && computedTotal > 0 ? computedTotal : Number(manualAmount) || 0;

  const updateItem = (idx, field, val) => {
    setItems((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row)));
  };

  const addItem = () => setItems((prev) => [...prev, EMPTY_ITEM()]);
  const removeItem = (idx) => setItems((prev) => (prev.length === 1 ? [EMPTY_ITEM()] : prev.filter((_, i) => i !== idx)));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customer?._id) return;
    setError('');

    const validItems = items
      .filter((it) => it.name.trim())
      .map((it) => ({
        name: it.name.trim(),
        quantity: Math.max(1, parseInt(it.quantity, 10) || 1),
        unitPrice: Math.max(0, parseFloat(it.unitPrice) || 0),
      }));

    if (effectiveAmount <= 0) {
      setError('Please enter a positive invoice total or line-item prices.');
      return;
    }

    setLoading(true);
    try {
      await purchaseApi.record(customer._id, {
        amount: effectiveAmount,
        items: validItems,
        invoiceNumber: invoiceNumber.trim() || undefined,
        paymentMethod,
        paymentStatus,
        date: date ? new Date(date).toISOString() : undefined,
        notes: notes.trim(),
      });
      onSaved();
    } catch (err) {
      setError(err.message || 'Could not record invoice.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SlideDrawer
      open={open}
      wide
      onClose={onClose}
      eyebrow={customer?.name || 'New Invoice'}
      title="Record Invoice"
      subtitle="Paid invoices automatically recalculate the client's cumulative spend."
      footer={(
        <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div>
            <div className="eyebrow" style={{ fontSize: '9px' }}>Invoice Total</div>
            <div className="font-serif tabular" style={{ fontSize: '21px', fontWeight: 500, color: 'var(--emerald-text)' }}>
              {formatINR(effectiveAmount)}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" form="purchase-form" className="btn btn-primary" disabled={loading}>
              {loading ? 'Recording…' : 'Record Invoice'}
            </button>
          </div>
        </div>
      )}
    >
      <form id="purchase-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        {error && (
          <div className="callout callout-error">
            <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span>{error}</span>
          </div>
        )}

        {/* Line Items Builder */}
        <div className="field">
          <div className="field-label" style={{ marginBottom: '4px' }}>
            <span>Line Items</span>
            <button type="button" className="btn btn-ghost btn-sm" style={{ height: '26px', padding: '0 8px' }} onClick={addItem}>
              <Plus size={12} /> Add line
            </button>
          </div>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            padding: '12px',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--surface-tint)',
            border: '1px solid var(--border)',
          }}>
            {items.map((row, idx) => (
              <div
                key={idx}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1fr) 72px 118px 28px',
                  gap: '7px',
                  alignItems: 'center',
                }}
              >
                <input
                  className="input input-sm"
                  type="text"
                  placeholder="Product or service description"
                  value={row.name}
                  onChange={(e) => updateItem(idx, 'name', e.target.value)}
                />
                <input
                  className="input input-sm font-mono"
                  type="number"
                  min="1"
                  aria-label="Quantity"
                  placeholder="Qty"
                  value={row.quantity}
                  onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                />
                <input
                  className="input input-sm font-mono"
                  type="number"
                  min="0"
                  step="0.01"
                  aria-label="Unit price in INR"
                  placeholder="₹ Unit Price"
                  value={row.unitPrice}
                  onChange={(e) => updateItem(idx, 'unitPrice', e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-ghost btn-icon-sm"
                  aria-label="Remove line item"
                  onClick={() => removeItem(idx)}
                  style={{ color: 'var(--ink-muted)' }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}

            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: '8px',
              marginTop: '2px',
              borderTop: '1px dashed var(--border)',
              fontSize: '12px',
            }}>
              <span style={{ color: 'var(--ink-muted)' }}>Line-item subtotal</span>
              <span className="font-mono" style={{ fontWeight: 500 }}>{formatINR(computedTotal)}</span>
            </div>
          </div>
        </div>

        {/* Total Override */}
        <label className="field">
          <span className="field-label">
            Total Amount (₹) *
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 400, color: 'var(--ink-muted)' }}>
              <input
                type="checkbox"
                checked={autoTotal}
                onChange={(e) => setAutoTotal(e.target.checked)}
              />
              Auto-sum line items
            </span>
          </span>
          <input
            className="input font-mono"
            type="number"
            min="0"
            step="0.01"
            disabled={autoTotal && computedTotal > 0}
            value={autoTotal && computedTotal > 0 ? computedTotal : manualAmount}
            placeholder="125000"
            onChange={(e) => {
              setAutoTotal(false);
              setManualAmount(e.target.value);
            }}
          />
        </label>

        <div className="form-grid-2">
          <label className="field">
            <span className="field-label">Payment Method</span>
            <select className="select" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
              <option value="bank_transfer">Bank Transfer / RTGS</option>
              <option value="upi">UPI</option>
              <option value="credit_card">Credit Card</option>
              <option value="cash">Cash</option>
              <option value="stripe">Stripe</option>
              <option value="paypal">PayPal</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label">Payment Status</span>
            <select className="select" value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
              <option value="paid">Paid (Settled)</option>
              <option value="pending">Pending</option>
              <option value="refunded">Refunded</option>
            </select>
          </label>
        </div>

        <div className="form-grid-2">
          <label className="field">
            <span className="field-label">
              Invoice Number <span className="field-hint">Auto if blank</span>
            </span>
            <input
              className="input font-mono"
              type="text"
              placeholder="INV-2026-0042"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Invoice Date</span>
            <input
              className="input"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
        </div>

        <label className="field">
          <span className="field-label">Notes / Reference</span>
          <textarea
            className="textarea"
            rows={2}
            placeholder="NEFT UTR reference, PO number, or payment terms…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
      </form>
    </SlideDrawer>
  );
}
