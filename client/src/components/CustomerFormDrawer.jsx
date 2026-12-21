import React, { useState, useEffect } from 'react';
import { AlertCircle, Plus, X } from 'lucide-react';
import { customerApi } from '../services/api';
import SlideDrawer from './SlideDrawer';

const SUGGESTED_TAGS = ['VIP', 'Enterprise', 'Retail', 'Wholesale', 'Technology', 'Healthcare', 'Creative', 'Lead'];

export default function CustomerFormDrawer({ open, customer, onClose, onSaved }) {
  const isEditing = Boolean(customer?._id);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [status, setStatus] = useState('lead');
  const [tags, setTags] = useState(['Lead']);
  const [tagDraft, setTagDraft] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setTagDraft('');
    if (customer?._id) {
      setName(customer.name || '');
      setEmail(customer.email || '');
      setPhone(customer.phone || '');
      setCompany(customer.company || '');
      setStatus(customer.status || 'lead');
      setTags(Array.isArray(customer.tags) ? customer.tags : []);
      setNotes(customer.notes || '');
    } else {
      setName('');
      setEmail('');
      setPhone('');
      setCompany('');
      setStatus('lead');
      setTags(['Lead']);
      setNotes('');
    }
  }, [open, customer]);

  const addTag = (raw) => {
    const clean = raw.trim().replace(/,$/, '');
    if (!clean) return;
    setTags((prev) => (prev.some((t) => t.toLowerCase() === clean.toLowerCase()) ? prev : [...prev, clean]));
    setTagDraft('');
  };

  const removeTag = (tagToRemove) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagDraft);
    } else if (e.key === 'Backspace' && !tagDraft && tags.length > 0) {
      removeTag(tags[tags.length - 1]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const finalTags = tagDraft.trim()
      ? [...new Set([...tags, tagDraft.trim()])]
      : tags;

    const payload = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      company: company.trim(),
      status,
      tags: finalTags,
      notes: notes.trim(),
    };

    setLoading(true);
    try {
      const res = isEditing
        ? await customerApi.update(customer._id, payload)
        : await customerApi.create(payload);
      onSaved(res.data?.customer, isEditing);
    } catch (err) {
      setError(err.message || 'Could not save client record.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SlideDrawer
      open={open}
      onClose={onClose}
      eyebrow={isEditing ? `Account ID · ${customer._id.slice(-6).toUpperCase()}` : 'New Ledger Entry'}
      title={isEditing ? 'Edit Client Record' : 'Register New Client'}
      subtitle={isEditing ? 'Update contact details, lifecycle status, or segments.' : 'Add a customer account to the central directory.'}
      footer={(
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button type="submit" form="customer-form" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving…' : isEditing ? 'Save Changes' : 'Create Client'}
          </button>
        </>
      )}
    >
      <form id="customer-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {error && (
          <div className="callout callout-error">
            <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span>{error}</span>
          </div>
        )}

        <label className="field">
          <span className="field-label">Full Name / Entity *</span>
          <input
            className="input"
            type="text"
            required
            minLength={2}
            maxLength={120}
            placeholder="Bharat Logistics & Supply Chain Pvt Ltd"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>

        <div className="form-grid-2">
          <label className="field">
            <span className="field-label">Email Address *</span>
            <input
              className="input"
              type="email"
              required
              placeholder="procurement@company.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Phone Number</span>
            <input
              className="input"
              type="text"
              placeholder="+91 98200 11223"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
        </div>

        <div className="form-grid-2">
          <label className="field">
            <span className="field-label">Company / Group</span>
            <input
              className="input"
              type="text"
              placeholder="Bharat Logistics Group (Mumbai)"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Lifecycle Status</span>
            <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="lead">Lead</option>
              <option value="prospect">Prospect</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </label>
        </div>

        {/* Interactive Tag Chip Input */}
        <div className="field">
          <span className="field-label">
            Segments &amp; Tags
            <span className="field-hint">Press Enter to add</span>
          </span>
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '6px',
            padding: '7px 9px',
            minHeight: '42px',
            backgroundColor: 'var(--surface-raised)',
            border: '1px solid var(--border-strong)',
            borderRadius: 'var(--radius-md)',
            alignItems: 'center',
          }}>
            {tags.map((tag) => (
              <span key={tag} className="tag-chip tag-chip-removable">
                {tag}
                <button type="button" aria-label={`Remove ${tag}`} onClick={() => removeTag(tag)}>
                  <X size={11} />
                </button>
              </span>
            ))}
            <input
              type="text"
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={handleTagKeyDown}
              placeholder={tags.length ? 'Add tag…' : 'Type a tag and press Enter'}
              style={{
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontSize: '13px',
                minWidth: '110px',
                flex: 1,
                padding: '2px 4px',
              }}
            />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '4px' }}>
            {SUGGESTED_TAGS.filter((st) => !tags.some((t) => t.toLowerCase() === st.toLowerCase())).map((st) => (
              <button
                key={st}
                type="button"
                className="tag-chip"
                style={{ cursor: 'pointer', gap: '3px' }}
                onClick={() => addTag(st)}
              >
                <Plus size={10} /> {st}
              </button>
            ))}
          </div>
        </div>

        <label className="field">
          <span className="field-label">Internal Account Notes</span>
          <textarea
            className="textarea"
            rows={4}
            placeholder="Billing schedule, contract milestones, GST notes, or account context…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
      </form>
    </SlideDrawer>
  );
}
