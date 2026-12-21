import React, { useState, useEffect } from 'react';
import {
  X,
  Edit2,
  Trash2,
  MessageSquarePlus,
  ReceiptText,
  Phone,
  Mail,
  Users,
  MessageCircle,
  StickyNote,
  Building2,
  Copy,
  Check,
  Clock,
  FileText,
  UserCheck,
} from 'lucide-react';
import { customerApi, interactionApi } from '../services/api';
import {
  formatINR,
  formatDate,
  formatRelativeDate,
  getAvatarTone,
  getDisplayName,
  getInitials,
  STATUS_META,
  PAYMENT_STATUS_META,
  PAYMENT_METHOD_LABELS,
  INTERACTION_META,
  OUTCOME_META,
} from '../utils/format';
import { useToast } from './Toast';

const TYPE_ICONS = {
  call: Phone,
  email: Mail,
  meeting: Users,
  message: MessageCircle,
  note: StickyNote,
};

export default function CustomerInspector({
  customerId,
  refreshKey,
  onClose,
  onEdit,
  onDelete,
  onLogInteraction,
  onRecordPurchase,
}) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('timeline'); // 'timeline' | 'invoices' | 'profile'
  const [copiedKey, setCopiedKey] = useState('');
  const [deletingInterId, setDeletingInterId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await customerApi.getById(customerId);
        if (!cancelled) setData(res.data);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Could not load client profile.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (customerId) load();
    return () => {
      cancelled = true;
    };
  }, [customerId, refreshKey]);

  const handleCopy = async (key, value) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      toast.info(`Copied ${key.toLowerCase()} to clipboard`);
      window.setTimeout(() => setCopiedKey(''), 1600);
    } catch {
      toast.error('Clipboard permission denied.');
    }
  };

  const handleDeleteInteraction = async (interId) => {
    setDeletingInterId(interId);
    try {
      await interactionApi.delete(interId);
      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          recentInteractions: (prev.recentInteractions || []).filter((i) => i._id !== interId),
        };
      });
      toast.success('Touchpoint removed from timeline');
    } catch (err) {
      toast.error(err.message || 'Failed to delete touchpoint');
    } finally {
      setDeletingInterId(null);
    }
  };

  const customer = data?.customer;
  const interactions = data?.recentInteractions || [];
  const purchases = data?.recentPurchases || [];
  const tone = getAvatarTone(customer?.name || '');
  const sMeta = STATUS_META[customer?.status] || STATUS_META.lead;

  return (
    <aside className="inspector-panel" aria-label="Client dossier inspector">
      {loading && !customer ? (
        <div style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="skeleton" style={{ width: '48px', height: '48px', borderRadius: '10px' }} />
            <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close inspector">
              <X size={16} />
            </button>
          </div>
          <div className="skeleton" style={{ width: '70%', height: '24px' }} />
          <div className="skeleton" style={{ width: '45%', height: '14px' }} />
          <div className="skeleton" style={{ width: '100%', height: '72px', marginTop: '8px' }} />
          <div className="skeleton" style={{ width: '100%', height: '110px' }} />
          <div className="skeleton" style={{ width: '100%', height: '90px' }} />
        </div>
      ) : error ? (
        <div style={{ padding: '28px 22px', textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '12px' }}>
            <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close inspector">
              <X size={16} />
            </button>
          </div>
          <p style={{ color: 'var(--rust)', fontSize: '13.5px', fontWeight: 500 }}>{error}</p>
        </div>
      ) : customer ? (
        <>
          {/* Dossier Header */}
          <div className="inspector-header">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', minWidth: 0 }}>
                <span
                  className="avatar"
                  style={{
                    width: '44px',
                    height: '44px',
                    fontSize: '16px',
                    borderRadius: '10px',
                    backgroundColor: tone.bg,
                    color: tone.fg,
                    borderColor: tone.border,
                  }}
                >
                  {getInitials(customer.name)}
                </span>
                <div style={{ minWidth: 0 }}>
                  <h2 className="font-serif truncate" style={{ fontSize: '20px', fontWeight: 500, letterSpacing: '-0.025em', lineHeight: 1.2 }}>
                    {customer.name}
                  </h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px', flexWrap: 'wrap' }}>
                    <span className={`badge ${sMeta.className}`}>
                      <span className="badge-dot" />
                      {sMeta.label}
                    </span>
                    {customer.company && (
                      <span className="truncate" style={{ fontSize: '12px', color: 'var(--ink-muted)', maxWidth: '200px' }}>
                        {customer.company}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button type="button" className="btn btn-ghost btn-icon-sm" onClick={onClose} aria-label="Close inspector">
                <X size={16} />
              </button>
            </div>

            {/* Compact Financial Metrics Band */}
            <div style={{
              marginTop: '16px',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: '8px',
            }}>
              <div style={{
                padding: '9px 11px',
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
              }}>
                <div className="eyebrow" style={{ fontSize: '9px' }}>Total Spend</div>
                <div className="font-serif tabular" style={{ fontSize: '17px', fontWeight: 500, marginTop: '2px' }}>
                  {formatINR(customer.totalSpent || 0)}
                </div>
              </div>
              <div style={{
                padding: '9px 11px',
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
              }}>
                <div className="eyebrow" style={{ fontSize: '9px' }}>Invoices</div>
                <div className="font-serif tabular" style={{ fontSize: '17px', fontWeight: 500, marginTop: '2px' }}>
                  {customer.totalPurchases || 0}
                </div>
              </div>
              <div style={{
                padding: '9px 11px',
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
              }}>
                <div className="eyebrow" style={{ fontSize: '9px' }}>Last Contact</div>
                <div style={{ fontSize: '12.5px', fontWeight: 600, marginTop: '4px', color: 'var(--ink)' }}>
                  {formatRelativeDate(customer.lastContactDate)}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '7px', marginTop: '13px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ flex: 1 }}
                onClick={() => onLogInteraction(customer)}
              >
                <MessageSquarePlus size={13} />
                Log Touchpoint
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ flex: 1 }}
                onClick={() => onRecordPurchase(customer)}
              >
                <ReceiptText size={13} />
                New Invoice
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-icon"
                style={{ width: '30px', height: '30px' }}
                onClick={() => onEdit(customer)}
                title="Edit client"
                aria-label="Edit client"
              >
                <Edit2 size={13} />
              </button>
              <button
                type="button"
                className="btn btn-danger btn-icon"
                style={{ width: '30px', height: '30px' }}
                onClick={() => onDelete(customer)}
                title="Delete client"
                aria-label="Delete client"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>

          {/* Sub-Panel Tabs */}
          <div className="inspector-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'timeline'}
              className={`inspector-tab ${activeTab === 'timeline' ? 'active' : ''}`}
              onClick={() => setActiveTab('timeline')}
            >
              Timeline
              <span className="font-mono" style={{ fontSize: '10px', opacity: 0.7 }}>{interactions.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'invoices'}
              className={`inspector-tab ${activeTab === 'invoices' ? 'active' : ''}`}
              onClick={() => setActiveTab('invoices')}
            >
              Invoices
              <span className="font-mono" style={{ fontSize: '10px', opacity: 0.7 }}>{purchases.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'profile'}
              className={`inspector-tab ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              Profile
            </button>
          </div>

          {/* Tab Body */}
          <div className="inspector-body">
            {activeTab === 'timeline' && (
              interactions.length === 0 ? (
                <div className="empty-state" style={{ padding: '36px 16px' }}>
                  <div className="empty-icon"><Clock size={18} /></div>
                  <p style={{ fontSize: '13px', color: 'var(--ink-secondary)', fontWeight: 500 }}>No touchpoints logged yet</p>
                  <p style={{ fontSize: '12px', color: 'var(--ink-muted)', maxWidth: '240px' }}>
                    Record calls, meetings, emails, or internal notes to track account history.
                  </p>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => onLogInteraction(customer)}>
                    <MessageSquarePlus size={13} /> Log first touchpoint
                  </button>
                </div>
              ) : (
                <div className="timeline">
                  {interactions.map((inter) => {
                    const Icon = TYPE_ICONS[inter.type] || StickyNote;
                    const typeMeta = INTERACTION_META[inter.type] || INTERACTION_META.note;
                    const outMeta = OUTCOME_META[inter.outcome] || OUTCOME_META.completed;
                    return (
                      <div key={inter._id} className="timeline-item">
                        <span className="timeline-dot" style={{ borderColor: typeMeta.color }} />
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '10.5px',
                              fontFamily: 'var(--font-mono)',
                              textTransform: 'uppercase',
                              letterSpacing: '0.05em',
                              color: typeMeta.color,
                              fontWeight: 500,
                            }}>
                              <Icon size={11} />
                              {typeMeta.label}
                            </span>
                            <span className={`badge ${outMeta.className}`} style={{ fontSize: '10px', padding: '1px 6px' }}>
                              {outMeta.label}
                            </span>
                          </div>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon-sm"
                            style={{ width: '24px', height: '24px', color: 'var(--ink-dim)' }}
                            title="Delete touchpoint"
                            aria-label="Delete touchpoint"
                            disabled={deletingInterId === inter._id}
                            onClick={() => handleDeleteInteraction(inter._id)}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>

                        <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--ink)', marginTop: '5px', lineHeight: 1.35 }}>
                          {inter.summary}
                        </div>

                        {inter.details && (
                          <p style={{ fontSize: '12.5px', color: 'var(--ink-secondary)', marginTop: '4px', lineHeight: 1.5 }}>
                            {inter.details}
                          </p>
                        )}

                        <div style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginTop: '9px',
                          paddingTop: '7px',
                          borderTop: '1px solid var(--border-subtle)',
                          fontSize: '11px',
                          color: 'var(--ink-muted)',
                        }}>
                          <span>{getDisplayName(inter.staff?.name || 'Team Member')}</span>
                          <span className="font-mono">{formatDate(inter.date)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            )}

            {activeTab === 'invoices' && (
              purchases.length === 0 ? (
                <div className="empty-state" style={{ padding: '36px 16px' }}>
                  <div className="empty-icon"><ReceiptText size={18} /></div>
                  <p style={{ fontSize: '13px', color: 'var(--ink-secondary)', fontWeight: 500 }}>No invoices recorded</p>
                  <p style={{ fontSize: '12px', color: 'var(--ink-muted)', maxWidth: '240px' }}>
                    Add a purchase invoice to update this account&apos;s lifetime spend.
                  </p>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => onRecordPurchase(customer)}>
                    <ReceiptText size={13} /> Record first invoice
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {purchases.map((p) => {
                    const pMeta = PAYMENT_STATUS_META[p.paymentStatus] || PAYMENT_STATUS_META.paid;
                    return (
                      <div
                        key={p._id}
                        style={{
                          backgroundColor: 'var(--surface-raised)',
                          border: '1px solid var(--border)',
                          borderRadius: 'var(--radius-md)',
                          overflow: 'hidden',
                        }}
                      >
                        <div style={{
                          padding: '11px 14px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          borderBottom: (p.items?.length || p.notes) ? '1px solid var(--border-subtle)' : 'none',
                          backgroundColor: 'var(--surface-tint)',
                        }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                              <span className="font-mono" style={{ fontSize: '12px', fontWeight: 600 }}>
                                {p.invoiceNumber}
                              </span>
                              <span className={`badge ${pMeta.className}`} style={{ fontSize: '10px', padding: '1px 6px' }}>
                                {pMeta.label}
                              </span>
                            </div>
                            <div className="font-mono" style={{ fontSize: '10.5px', color: 'var(--ink-muted)', marginTop: '2px' }}>
                              {formatDate(p.date)} · {PAYMENT_METHOD_LABELS[p.paymentMethod] || p.paymentMethod}
                            </div>
                          </div>
                          <div className="font-serif tabular" style={{ fontSize: '18px', fontWeight: 500 }}>
                            {formatINR(p.amount)}
                          </div>
                        </div>

                        {p.items && p.items.length > 0 && (
                          <div style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                            {p.items.map((it, idx) => (
                              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', gap: '8px' }}>
                                <span style={{ color: 'var(--ink-secondary)' }}>
                                  <span className="font-mono" style={{ color: 'var(--ink-muted)', marginRight: '6px' }}>{it.quantity}×</span>
                                  {it.name}
                                </span>
                                <span className="font-mono" style={{ color: 'var(--ink)', flexShrink: 0 }}>
                                  {formatINR(it.quantity * it.unitPrice)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {p.notes && (
                          <div style={{
                            padding: '8px 14px',
                            borderTop: '1px dashed var(--border)',
                            fontSize: '11.5px',
                            color: 'var(--ink-muted)',
                            fontStyle: 'italic',
                          }}>
                            {p.notes}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )
            )}

            {activeTab === 'profile' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{
                  backgroundColor: 'var(--surface-raised)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  overflow: 'hidden',
                }}>
                  {[
                    { label: 'Email', icon: Mail, value: customer.email, copyKey: 'Email' },
                    { label: 'Phone', icon: Phone, value: customer.phone || '—', copyKey: customer.phone ? 'Phone' : '' },
                    { label: 'Organization', icon: Building2, value: customer.company || 'Private Account', copyKey: '' },
                    { label: 'Account Owner', icon: UserCheck, value: getDisplayName(customer.createdBy?.name || '—'), copyKey: '' },
                  ].map((row, i) => {
                    const Icon = row.icon;
                    return (
                      <div
                        key={row.label}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                          padding: '11px 14px',
                          borderTop: i === 0 ? 'none' : '1px solid var(--border-subtle)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                          <Icon size={14} color="var(--ink-muted)" style={{ flexShrink: 0 }} />
                          <div style={{ minWidth: 0 }}>
                            <div className="eyebrow" style={{ fontSize: '9px' }}>{row.label}</div>
                            <div className="truncate" style={{ fontSize: '13px', fontWeight: 500, color: 'var(--ink)' }}>
                              {row.value}
                            </div>
                          </div>
                        </div>
                        {row.copyKey && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon-sm"
                            aria-label={`Copy ${row.copyKey}`}
                            onClick={() => handleCopy(row.copyKey, row.value)}
                          >
                            {copiedKey === row.copyKey ? <Check size={13} color="var(--emerald)" /> : <Copy size={13} />}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div>
                  <div className="eyebrow" style={{ marginBottom: '8px' }}>Segments &amp; Tags</div>
                  {customer.tags?.length > 0 ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {customer.tags.map((tag) => (
                        <span key={tag} className="tag-chip" style={{ padding: '4px 9px' }}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p style={{ fontSize: '12.5px', color: 'var(--ink-muted)' }}>No tags assigned.</p>
                  )}
                </div>

                <div>
                  <div className="eyebrow" style={{ marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <FileText size={11} /> Account Notes
                  </div>
                  <div style={{
                    padding: '12px 14px',
                    backgroundColor: 'var(--surface-tint)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '13px',
                    lineHeight: 1.55,
                    color: customer.notes ? 'var(--ink-secondary)' : 'var(--ink-muted)',
                  }}>
                    {customer.notes || 'No internal notes recorded for this client yet.'}
                  </div>
                </div>

                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  paddingTop: '10px',
                  borderTop: '1px solid var(--border-subtle)',
                  fontSize: '11px',
                  color: 'var(--ink-muted)',
                }} className="font-mono">
                  <span>Added {formatDate(customer.createdAt)}</span>
                  <span>ID · {customer._id.slice(-6).toUpperCase()}</span>
                </div>
              </div>
            )}
          </div>
        </>
      ) : null}
    </aside>
  );
}
