const createInitialData = require('./seedData');

const state = global.__arthaDemoStore || (global.__arthaDemoStore = createInitialData());

const makeId = () => `${Date.now().toString(16)}${Math.floor(Math.random() * 1e8).toString(16).padStart(8, '0')}`.slice(0, 24);

const sanitizeUser = (u) => ({
  id: u._id,
  _id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  phone: u.phone || '',
  createdAt: u.createdAt,
});

const populateUser = (userId) => {
  const u = state.users.find((x) => x._id === userId);
  return u ? { _id: u._id, name: u.name, email: u.email, role: u.role } : null;
};

const populateCustomer = (customerId) => {
  const c = state.customers.find((x) => x._id === customerId);
  return c ? { _id: c._id, name: c.name, email: c.email, company: c.company } : null;
};

function recalcCustomerTotals(customerId) {
  const c = state.customers.find((x) => x._id === customerId);
  if (!c) return;
  const paid = state.purchases.filter((p) => p.customer === customerId && p.paymentStatus === 'paid');
  c.totalSpent = Math.round(paid.reduce((sum, p) => sum + Number(p.amount || 0), 0) * 100) / 100;
  c.totalPurchases = paid.length;
}

function parseSort(sortStr = '-createdAt') {
  if (sortStr.includes(':')) {
    const [field, dir] = sortStr.split(':');
    return { field, dir: dir.toLowerCase() === 'asc' ? 1 : -1 };
  }
  if (sortStr.startsWith('-')) {
    return { field: sortStr.slice(1), dir: -1 };
  }
  return { field: sortStr, dir: 1 };
}

function parseTags(tags) {
  if (!tags) return ['Lead'];
  if (Array.isArray(tags)) return tags.map((t) => String(t).trim()).filter(Boolean);
  if (typeof tags === 'string') return tags.split(',').map((t) => t.trim()).filter(Boolean);
  return ['Lead'];
}

module.exports = {
  // Auth
  findUserByEmail: (email) => state.users.find((u) => u.email.toLowerCase() === String(email).toLowerCase()),
  findUserById: (id) => state.users.find((u) => u._id === id),
  sanitizeUser,
  createUser: ({ name, email, password, role = 'staff', phone = '' }) => {
    const user = {
      _id: `demo_user_${makeId()}`,
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      password: String(password),
      role: role === 'owner' ? 'owner' : 'staff',
      phone: String(phone || '').trim(),
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    state.users.push(user);
    return user;
  },

  // Customers
  listCustomers: (query = {}) => {
    const {
      search,
      tag,
      status,
      minLastContactDate,
      maxLastContactDate,
      sort = '-createdAt',
      page = 1,
      limit = 10,
    } = query;

    let rows = [...state.customers];

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      rows = rows.filter(
        (c) =>
          (c.name || '').toLowerCase().includes(q) ||
          (c.email || '').toLowerCase().includes(q) ||
          (c.company || '').toLowerCase().includes(q) ||
          (c.phone || '').toLowerCase().includes(q)
      );
    }

    if (tag) {
      const wanted = tag.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);
      if (wanted.length > 0) {
        rows = rows.filter((c) => (c.tags || []).some((ct) => wanted.includes(ct.toLowerCase())));
      }
    }

    if (status) {
      const s = status.toLowerCase();
      rows = rows.filter((c) => (c.status || '').toLowerCase() === s);
    }

    if (minLastContactDate) {
      const minTs = new Date(minLastContactDate).getTime();
      rows = rows.filter((c) => c.lastContactDate && new Date(c.lastContactDate).getTime() >= minTs);
    }

    if (maxLastContactDate) {
      const maxTs = new Date(maxLastContactDate).getTime();
      rows = rows.filter((c) => c.lastContactDate && new Date(c.lastContactDate).getTime() <= maxTs);
    }

    const { field, dir } = parseSort(sort);
    rows.sort((a, b) => {
      const av = a[field];
      const bv = b[field];
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      if (field.includes('Date') || field.endsWith('At')) {
        return (new Date(av).getTime() - new Date(bv).getTime()) * dir;
      }
      return String(av).localeCompare(String(bv)) * dir;
    });

    const total = rows.length;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const totalPages = Math.ceil(total / limitNum) || 1;
    const start = (pageNum - 1) * limitNum;

    const customers = rows.slice(start, start + limitNum).map((c) => ({
      ...c,
      createdBy: populateUser(c.createdBy),
    }));

    return {
      customers,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1,
      },
      filters: {
        search: search || null,
        tag: tag || null,
        status: status || null,
        minLastContactDate: minLastContactDate || null,
        maxLastContactDate: maxLastContactDate || null,
        sort,
      },
    };
  },

  getCustomerStats: () => {
    const statusMap = new Map();
    const tagMap = new Map();
    for (const c of state.customers) {
      statusMap.set(c.status, (statusMap.get(c.status) || 0) + 1);
      for (const t of c.tags || []) {
        tagMap.set(t, (tagMap.get(t) || 0) + 1);
      }
    }
    const byStatus = [...statusMap.entries()].map(([status, count]) => ({ status, count }));
    const topTags = [...tagMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([tag, count]) => ({ tag, count }));

    return {
      totalCustomers: state.customers.length,
      byStatus,
      topTags,
    };
  },

  getCustomerById: (id) => {
    const c = state.customers.find((x) => x._id === id);
    if (!c) return null;
    const recentInteractions = state.interactions
      .filter((i) => i.customer === id)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 10)
      .map((i) => ({ ...i, staff: populateUser(i.staff) }));
    const recentPurchases = state.purchases
      .filter((p) => p.customer === id)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 10)
      .map((p) => ({ ...p, recordedBy: populateUser(p.recordedBy) }));

    return {
      customer: { ...c, createdBy: populateUser(c.createdBy) },
      recentInteractions,
      recentPurchases,
    };
  },

  createCustomer: (payload, userId) => {
    const email = String(payload.email || '').trim().toLowerCase();
    if (state.customers.some((c) => c.email.toLowerCase() === email)) {
      const err = new Error(`A customer with email '${email}' already exists.`);
      err.statusCode = 409;
      throw err;
    }
    const now = new Date().toISOString();
    const customer = {
      _id: makeId(),
      name: String(payload.name || '').trim(),
      email,
      phone: String(payload.phone || '').trim(),
      company: String(payload.company || '').trim(),
      tags: parseTags(payload.tags),
      status: payload.status || 'lead',
      notes: String(payload.notes || '').trim(),
      lastContactDate: null,
      totalPurchases: 0,
      totalSpent: 0,
      createdBy: userId,
      createdAt: now,
      updatedAt: now,
    };
    state.customers.unshift(customer);
    return { ...customer, createdBy: populateUser(userId) };
  },

  updateCustomer: (id, payload) => {
    const c = state.customers.find((x) => x._id === id);
    if (!c) return null;
    if (payload.email && payload.email.toLowerCase() !== c.email.toLowerCase()) {
      const exists = state.customers.some(
        (x) => x._id !== id && x.email.toLowerCase() === payload.email.toLowerCase()
      );
      if (exists) {
        const err = new Error(`Another customer with email '${payload.email}' already exists.`);
        err.statusCode = 409;
        throw err;
      }
      c.email = payload.email.trim().toLowerCase();
    }
    if (payload.name !== undefined) c.name = String(payload.name).trim();
    if (payload.phone !== undefined) c.phone = String(payload.phone).trim();
    if (payload.company !== undefined) c.company = String(payload.company).trim();
    if (payload.status !== undefined) c.status = payload.status;
    if (payload.notes !== undefined) c.notes = String(payload.notes).trim();
    if (payload.tags !== undefined) c.tags = parseTags(payload.tags);
    c.updatedAt = new Date().toISOString();
    return { ...c, createdBy: populateUser(c.createdBy) };
  },

  deleteCustomer: (id) => {
    const idx = state.customers.findIndex((x) => x._id === id);
    if (idx === -1) return false;
    state.customers.splice(idx, 1);
    state.interactions = state.interactions.filter((i) => i.customer !== id);
    state.purchases = state.purchases.filter((p) => p.customer !== id);
    return true;
  },

  // Interactions
  logInteraction: (customerId, payload, userId) => {
    const c = state.customers.find((x) => x._id === customerId);
    if (!c) return null;
    const inter = {
      _id: makeId(),
      customer: customerId,
      staff: userId,
      type: payload.type || 'note',
      summary: String(payload.summary || '').trim(),
      details: String(payload.details || '').trim(),
      outcome: payload.outcome || 'completed',
      date: payload.date ? new Date(payload.date).toISOString() : new Date().toISOString(),
    };
    state.interactions.unshift(inter);
    c.lastContactDate = inter.date;
    c.updatedAt = new Date().toISOString();
    return { ...inter, staff: populateUser(userId) };
  },

  getCustomerInteractions: (customerId) => {
    if (!state.customers.some((x) => x._id === customerId)) return null;
    return state.interactions
      .filter((i) => i.customer === customerId)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .map((i) => ({ ...i, staff: populateUser(i.staff) }));
  },

  deleteInteraction: (id) => {
    const idx = state.interactions.findIndex((i) => i._id === id);
    if (idx === -1) return false;
    state.interactions.splice(idx, 1);
    return true;
  },

  // Purchases
  recordPurchase: (customerId, payload, userId) => {
    const c = state.customers.find((x) => x._id === customerId);
    if (!c) return null;
    const invoice =
      (payload.invoiceNumber && String(payload.invoiceNumber).trim()) ||
      `INV-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;
    if (state.purchases.some((p) => p.invoiceNumber === invoice)) {
      const err = new Error(`An invoice with number '${invoice}' already exists.`);
      err.statusCode = 409;
      throw err;
    }
    const purchase = {
      _id: makeId(),
      customer: customerId,
      amount: Number(payload.amount) || 0,
      items: Array.isArray(payload.items) ? payload.items : [],
      invoiceNumber: invoice,
      paymentMethod: payload.paymentMethod || 'bank_transfer',
      paymentStatus: payload.paymentStatus || 'paid',
      date: payload.date ? new Date(payload.date).toISOString() : new Date().toISOString(),
      recordedBy: userId,
      notes: String(payload.notes || '').trim(),
    };
    state.purchases.unshift(purchase);
    recalcCustomerTotals(customerId);
    return {
      ...purchase,
      recordedBy: populateUser(userId),
      customer: populateCustomer(customerId),
    };
  },

  getCustomerPurchases: (customerId) => {
    if (!state.customers.some((x) => x._id === customerId)) return null;
    return state.purchases
      .filter((p) => p.customer === customerId)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .map((p) => ({ ...p, recordedBy: populateUser(p.recordedBy) }));
  },

  listPurchases: ({ paymentStatus, paymentMethod, page = 1, limit = 10 } = {}) => {
    let rows = [...state.purchases];
    if (paymentStatus) rows = rows.filter((p) => p.paymentStatus === paymentStatus);
    if (paymentMethod) rows = rows.filter((p) => p.paymentMethod === paymentMethod);
    rows.sort((a, b) => new Date(b.date) - new Date(a.date));

    const total = rows.length;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const start = (pageNum - 1) * limitNum;

    return {
      purchases: rows.slice(start, start + limitNum).map((p) => ({
        ...p,
        customer: populateCustomer(p.customer),
        recordedBy: populateUser(p.recordedBy),
      })),
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    };
  },

  // Owner-only Sales Summary Aggregation
  getSalesSummary: ({ startDate, endDate, limit = 50 } = {}) => {
    const limitNumber = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    let paid = state.purchases.filter((p) => p.paymentStatus === 'paid');

    if (startDate) {
      const startTs = new Date(startDate).getTime();
      paid = paid.filter((p) => new Date(p.date).getTime() >= startTs);
    }
    if (endDate) {
      const endTs = new Date(endDate).getTime() + 24 * 60 * 60 * 1000 - 1;
      paid = paid.filter((p) => new Date(p.date).getTime() <= endTs);
    }

    const round2 = (n) => Math.round(n * 100) / 100;

    // Group by customer
    const byCust = new Map();
    const byMethod = new Map();
    const byMonth = new Map();
    let totalRevenue = 0;
    let minTransaction = paid.length ? Infinity : 0;
    let maxTransaction = 0;

    for (const p of paid) {
      const amt = Number(p.amount) || 0;
      totalRevenue += amt;
      if (amt < minTransaction) minTransaction = amt;
      if (amt > maxTransaction) maxTransaction = amt;

      const cur = byCust.get(p.customer) || {
        amounts: [],
        first: p.date,
        last: p.date,
      };
      cur.amounts.push(amt);
      if (new Date(p.date) < new Date(cur.first)) cur.first = p.date;
      if (new Date(p.date) > new Date(cur.last)) cur.last = p.date;
      byCust.set(p.customer, cur);

      const m = byMethod.get(p.paymentMethod) || { totalAmount: 0, transactionCount: 0 };
      m.totalAmount += amt;
      m.transactionCount += 1;
      byMethod.set(p.paymentMethod, m);

      const d = new Date(p.date);
      const mk = `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}`;
      const mt = byMonth.get(mk) || {
        year: d.getUTCFullYear(),
        month: d.getUTCMonth() + 1,
        monthlyRevenue: 0,
        orderCount: 0,
      };
      mt.monthlyRevenue += amt;
      mt.orderCount += 1;
      byMonth.set(mk, mt);
    }

    const totalSalesPerCustomer = [];
    for (const [custId, agg] of byCust.entries()) {
      const c = state.customers.find((x) => x._id === custId);
      if (!c) continue;
      const sum = agg.amounts.reduce((a, b) => a + b, 0);
      totalSalesPerCustomer.push({
        customerId: c._id,
        customerName: c.name,
        customerEmail: c.email,
        customerCompany: c.company,
        customerTags: c.tags,
        customerStatus: c.status,
        totalSpent: round2(sum),
        purchaseCount: agg.amounts.length,
        averageOrderValue: round2(sum / agg.amounts.length),
        firstPurchaseDate: agg.first,
        lastPurchaseDate: agg.last,
      });
    }
    totalSalesPerCustomer.sort((a, b) => b.totalSpent - a.totalSpent);

    const paymentMethodsBreakdown = [...byMethod.entries()]
      .map(([paymentMethod, info]) => ({
        paymentMethod,
        totalAmount: round2(info.totalAmount),
        transactionCount: info.transactionCount,
      }))
      .sort((a, b) => b.totalAmount - a.totalAmount);

    const monthlyTrends = [...byMonth.values()]
      .map((t) => ({ ...t, monthlyRevenue: round2(t.monthlyRevenue) }))
      .sort((a, b) => b.year - a.year || b.month - a.month)
      .slice(0, 12);

    return {
      overview: {
        totalRevenue: round2(totalRevenue),
        totalTransactions: paid.length,
        averageTransactionValue: paid.length ? round2(totalRevenue / paid.length) : 0,
        minTransaction,
        maxTransaction,
        payingCustomersCount: byCust.size,
      },
      paymentMethodsBreakdown,
      monthlyTrends,
      totalSalesPerCustomer: totalSalesPerCustomer.slice(0, limitNumber),
      filtersApplied: {
        startDate: startDate || null,
        endDate: endDate || null,
        limit: limitNumber,
      },
    };
  },
};
