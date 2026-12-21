const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const INR_PRECISE_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(amount = 0, { precise = false } = {}) {
  const value = Number(amount) || 0;
  return precise ? INR_PRECISE_FORMATTER.format(value) : INR_FORMATTER.format(value);
}

export function formatINRCompact(amount = 0) {
  const value = Number(amount) || 0;
  if (Math.abs(value) >= 10000000) return `₹${(value / 10000000).toFixed(2)}Cr`;
  if (Math.abs(value) >= 100000) return `₹${(value / 100000).toFixed(2)}L`;
  if (Math.abs(value) >= 1000) return `₹${(value / 1000).toFixed(1)}k`;
  return `₹${value.toLocaleString('en-IN')}`;
}

export function formatDate(dateInput, { style = 'medium' } = {}) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  if (style === 'short') {
    return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  }
  if (style === 'long') {
    return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  }
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatRelativeDate(dateInput) {
  if (!dateInput) return 'No contact yet';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  const now = new Date();
  const diffMs = now - date;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}mo ago`;
  return formatDate(dateInput);
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatMonthYear(month, year) {
  const m = MONTH_NAMES[(Number(month) || 1) - 1] || '';
  return `${m} ${year}`;
}

export function getInitials(name = '') {
  const clean = name.replace(/\(.*?\)/g, '').trim();
  if (!clean) return '?';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function getDisplayName(name = '') {
  return name.replace(/\s*\(.*?\)\s*/g, ' ').trim() || name;
}

const AVATAR_TONES = [
  { bg: '#E3ECE8', fg: '#1B4B3C', border: '#C9DBD3' },
  { bg: '#F4ECDF', fg: '#7A5116', border: '#E4D4BA' },
  { bg: '#E3EBF0', fg: '#234C5C', border: '#C8D8E0' },
  { bg: '#EFE6E2', fg: '#763B2F', border: '#DFCEC7' },
  { bg: '#EAE8F0', fg: '#493F66', border: '#D4CFE2' },
  { bg: '#EAECE2', fg: '#4A5528', border: '#D4D9C5' },
];

export function getAvatarTone(seed = '') {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

export const STATUS_META = {
  active: { label: 'Active', className: 'badge-active', color: '#1E6049' },
  prospect: { label: 'Prospect', className: 'badge-prospect', color: '#9A6518' },
  lead: { label: 'Lead', className: 'badge-lead', color: '#2B5B6C' },
  inactive: { label: 'Inactive', className: 'badge-inactive', color: '#6B655D' },
};

export const PAYMENT_STATUS_META = {
  paid: { label: 'Paid', className: 'badge-active', color: '#1E6049' },
  pending: { label: 'Pending', className: 'badge-prospect', color: '#9A6518' },
  refunded: { label: 'Refunded', className: 'badge-danger', color: '#A63A2B' },
};

export const PAYMENT_METHOD_LABELS = {
  bank_transfer: 'Bank Transfer / RTGS',
  upi: 'UPI',
  credit_card: 'Credit Card',
  cash: 'Cash',
  stripe: 'Stripe',
  paypal: 'PayPal',
};

export const INTERACTION_META = {
  call: { label: 'Call', color: '#2B5B6C' },
  email: { label: 'Email', color: '#7A5116' },
  meeting: { label: 'Meeting', color: '#1E6049' },
  message: { label: 'Message', color: '#5A4A73' },
  note: { label: 'Note', color: '#6B655D' },
};

export const OUTCOME_META = {
  successful: { label: 'Successful', className: 'badge-active' },
  completed: { label: 'Completed', className: 'badge-neutral' },
  follow_up_needed: { label: 'Follow-up Needed', className: 'badge-prospect' },
  no_answer: { label: 'No Answer', className: 'badge-inactive' },
  cancelled: { label: 'Cancelled', className: 'badge-danger' },
};
