const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const store = require('./demoStore');
const { generateToken, verifyToken } = require('../utils/jwt');
const ApiResponse = require('../utils/apiResponse');

const demoApp = express();

demoApp.use(helmet());
demoApp.use(cors({ origin: true, credentials: true }));
demoApp.use(express.json({ limit: '100kb' }));

const router = express.Router();

// Health check clearly indicating demo data mode
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    mode: 'demo',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    service: 'Artha. Client & Revenue Ledger API (In-Memory Demo)',
    version: '1.0.0',
  });
});

// Auth routes
router.post('/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ success: false, statusCode: 400, message: 'Email and password are required.' });
  }
  const user = store.findUserByEmail(email);
  if (!user || user.password !== String(password)) {
    return res.status(401).json({ success: false, statusCode: 401, message: 'Invalid email or password.' });
  }
  const token = generateToken({ id: user._id, role: user.role, email: user.email });
  return ApiResponse.success(res, 'Login successful', {
    user: store.sanitizeUser(user),
    token,
  });
});

router.post('/auth/register', (req, res) => {
  const { name, email, password, role, phone } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, statusCode: 400, message: 'Name, email, and password are required.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ success: false, statusCode: 400, message: 'Password must be at least 6 characters long.' });
  }
  if (store.findUserByEmail(email)) {
    return res.status(409).json({ success: false, statusCode: 409, message: `An account with email '${email}' already exists.` });
  }
  const user = store.createUser({ name, email, password, role, phone });
  const token = generateToken({ id: user._id, role: user.role, email: user.email });
  return ApiResponse.created(res, 'User registered successfully', {
    user: store.sanitizeUser(user),
    token,
  });
});

// JWT Protection middleware
const protectDemo = (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      statusCode: 401,
      message: 'Authentication required. Please provide a valid Bearer token.',
    });
  }
  try {
    const decoded = verifyToken(header.slice(7));
    const user = store.findUserById(decoded.id);
    if (!user) {
      return res.status(401).json({ success: false, statusCode: 401, message: 'Session user not found.' });
    }
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ success: false, statusCode: 401, message: 'Invalid or expired token.' });
  }
};

const requireOwner = (req, res, next) => {
  if (req.user?.role !== 'owner') {
    return res.status(403).json({
      success: false,
      statusCode: 403,
      message: `Access denied. Role '${req.user?.role}' is not authorized to access this resource.`,
    });
  }
  return next();
};

// Protected Routes
router.use(protectDemo);

router.get('/auth/profile', (req, res) => {
  return ApiResponse.success(res, 'Profile retrieved successfully', {
    user: store.sanitizeUser(req.user),
  });
});

// Customers
router.get('/customers/stats/summary', (req, res) => {
  return ApiResponse.success(res, 'Customer statistics retrieved successfully', store.getCustomerStats());
});

router.get('/customers', (req, res) => {
  return ApiResponse.success(res, 'Customers retrieved successfully', store.listCustomers(req.query));
});

router.post('/customers', (req, res) => {
  try {
    const customer = store.createCustomer(req.body || {}, req.user._id);
    return ApiResponse.created(res, 'Customer created successfully', { customer });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, statusCode: err.statusCode || 400, message: err.message });
  }
});

router.get('/customers/:id', (req, res) => {
  const result = store.getCustomerById(req.params.id);
  if (!result) {
    return res.status(404).json({ success: false, statusCode: 404, message: `Customer with ID '${req.params.id}' not found.` });
  }
  return ApiResponse.success(res, 'Customer details retrieved successfully', result);
});

router.put('/customers/:id', (req, res) => {
  try {
    const customer = store.updateCustomer(req.params.id, req.body || {});
    if (!customer) {
      return res.status(404).json({ success: false, statusCode: 404, message: `Customer with ID '${req.params.id}' not found.` });
    }
    return ApiResponse.success(res, 'Customer updated successfully', { customer });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, statusCode: err.statusCode || 400, message: err.message });
  }
});

router.delete('/customers/:id', (req, res) => {
  const deleted = store.deleteCustomer(req.params.id);
  if (!deleted) {
    return res.status(404).json({ success: false, statusCode: 404, message: `Customer with ID '${req.params.id}' not found.` });
  }
  return ApiResponse.success(res, 'Customer and all associated records deleted successfully', {
    deletedCustomerId: req.params.id,
  });
});

// Interactions
router.post('/customers/:id/interactions', (req, res) => {
  const interaction = store.logInteraction(req.params.id, req.body || {}, req.user._id);
  if (!interaction) {
    return res.status(404).json({ success: false, statusCode: 404, message: `Customer with ID '${req.params.id}' not found.` });
  }
  return ApiResponse.created(res, 'Interaction logged successfully', { interaction });
});

router.get('/customers/:id/interactions', (req, res) => {
  const interactions = store.getCustomerInteractions(req.params.id);
  if (!interactions) {
    return res.status(404).json({ success: false, statusCode: 404, message: `Customer with ID '${req.params.id}' not found.` });
  }
  return ApiResponse.success(res, 'Interactions retrieved successfully', {
    total: interactions.length,
    customerId: req.params.id,
    interactions,
  });
});

router.delete('/interactions/:id', (req, res) => {
  const ok = store.deleteInteraction(req.params.id);
  if (!ok) {
    return res.status(404).json({ success: false, statusCode: 404, message: `Interaction with ID '${req.params.id}' not found.` });
  }
  return ApiResponse.success(res, 'Interaction deleted successfully', { deletedId: req.params.id });
});

// Purchases
router.get('/purchases', (req, res) => {
  return ApiResponse.success(res, 'Purchases retrieved successfully', store.listPurchases(req.query));
});

router.post('/customers/:id/purchases', (req, res) => {
  try {
    const purchase = store.recordPurchase(req.params.id, req.body || {}, req.user._id);
    if (!purchase) {
      return res.status(404).json({ success: false, statusCode: 404, message: `Customer with ID '${req.params.id}' not found.` });
    }
    return ApiResponse.created(res, 'Purchase recorded successfully', { purchase });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, statusCode: err.statusCode || 400, message: err.message });
  }
});

router.get('/customers/:id/purchases', (req, res) => {
  const purchases = store.getCustomerPurchases(req.params.id);
  if (!purchases) {
    return res.status(404).json({ success: false, statusCode: 404, message: `Customer with ID '${req.params.id}' not found.` });
  }
  return ApiResponse.success(res, 'Purchases retrieved successfully', {
    total: purchases.length,
    customerId: req.params.id,
    purchases,
  });
});

// Owner-Only Sales Summary
router.get('/sales-summary', requireOwner, (req, res) => {
  return ApiResponse.success(
    res,
    'Sales summary generated successfully (Owner Access — Demo Data)',
    store.getSalesSummary(req.query)
  );
});

demoApp.use('/api', router);
demoApp.use('/', router);

demoApp.use((req, res) => {
  res.status(404).json({ success: false, statusCode: 404, message: `Route not found: ${req.method} ${req.originalUrl}` });
});

module.exports = demoApp;
