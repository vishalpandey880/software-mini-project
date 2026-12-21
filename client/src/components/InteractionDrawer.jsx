import React, { useState, useEffect } from 'react';
import {
  AlertCircle,
  Phone,
  Mail,
  Users,
  MessageCircle,
  StickyNote,
} from 'lucide-react';
import { interactionApi } from '../services/api';
import SlideDrawer from './SlideDrawer';

const TYPES = [
  { key: 'call', label: 'Call', icon: Phone },
  { key: 'email', label: 'Email', icon: Mail },
  { key: 'meeting', label: 'Meeting', icon: Users },
  { key: 'message', label: 'Message', icon: MessageCircle },
  { key: 'note', label: 'Note', icon: StickyNote },
];

export default function InteractionDrawer({ open, customer, onClose, onSaved }) {
  const [type, setType] = useState('call');
  const [summary, setSummary] = useState('');
  const [details, setDetails] = useState('');
  const [outcome, setOutcome] = useState('completed');
  const [date, setDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setType('call');
    setSummary('');
    setDetails('');
    setOutcome('completed');
    setDate(new Date().toISOString().slice(0, 10));
    setError('');
  }, [open, customer]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customer?._id) return;
    setError('');
    setLoading(true);
    try {
      await interactionApi.log(customer._id, {
        type,
        summary: summary.trim(),
        details: details.trim(),
        outcome,
        date: date ? new Date(date).toISOString() : undefined,
      });
      onSaved();
    } catch (err) {
      setError(err.message || 'Could not log touchpoint.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SlideDrawer
      open={open}
      onClose={onClose}
      eyebrow={customer?.name || 'Client Touchpoint'}
      title="Log Touchpoint"
      subtitle="Automatically updates the account's last contact timestamp."
      footer={(
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button type="submit" form="interaction-form" className="btn btn-primary" disabled={loading}>
            {loading ? 'Recording…' : 'Save Touchpoint'}
          </button>
        </>
      )}
    >
      <form id="interaction-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {error && (
          <div className="callout callout-error">
            <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span>{error}</span>
          </div>
        )}

        <div className="field">
          <span className="field-label">Channel</span>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '6px' }}>
            {TYPES.map((t) => {
              const Icon = t.icon;
              const active = type === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setType(t.key)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '10px 4px',
                    borderRadius: 'var(--radius-md)',
                    border: `1px solid ${active ? 'var(--emerald)' : 'var(--border)'}`,
                    backgroundColor: active ? 'var(--emerald-soft)' : 'var(--surface-raised)',
                    color: active ? 'var(--emerald-text)' : 'var(--ink-secondary)',
                    fontSize: '11.5px',
                    fontWeight: active ? 600 : 500,
                    transition: 'all var(--t-fast)',
                  }}
                >
                  <Icon size={15} />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <label className="field">
          <span className="field-label">
            Summary *
            <span className="field-hint font-mono">{summary.length}/200</span>
          </span>
          <input
            className="input"
            type="text"
            required
            minLength={3}
            maxLength={200}
            placeholder="Quarterly renewal discussion & SLA alignment"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
        </label>

        <div className="form-grid-2">
          <label className="field">
            <span className="field-label">Outcome</span>
            <select className="select" value={outcome} onChange={(e) => setOutcome(e.target.value)}>
              <option value="completed">Completed</option>
              <option value="successful">Successful</option>
              <option value="follow_up_needed">Follow-up Needed</option>
              <option value="no_answer">No Answer</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label">Date</span>
            <input
              className="input"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
        </div>

        <label className="field">
          <span className="field-label">Discussion Details</span>
          <textarea
            className="textarea"
            rows={5}
            placeholder="Key decisions, deliverables, or next follow-up date…"
            value={details}
            onChange={(e) => setDetails(e.target.value)}
          />
        </label>
      </form>
    </SlideDrawer>
  );
}
