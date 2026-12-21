const demoApp = require('../src/demo/demoApp');

let prodApp = null;
let connectDB = null;

module.exports = async (req, res) => {
  const mongoUri = process.env.MONGODB_URI || '';
  const isLocalUriOnCloud = Boolean(process.env.VERCEL && /(127\.0\.0\.1|localhost)/i.test(mongoUri));
  const useDemoMode = process.env.DEMO_MODE === 'true' || !mongoUri || isLocalUriOnCloud;

  if (useDemoMode) {
    return demoApp(req, res);
  }

  // Lazy-load MongoDB/Express app only when a real remote MONGODB_URI is configured
  if (!prodApp) {
    prodApp = require('../src/app');
    connectDB = require('../src/config/db');
  }

  if (req.url === '/api/health' || req.url === '/health') {
    return prodApp(req, res);
  }

  try {
    await connectDB({ exitOnError: false });
  } catch (error) {
    return res.status(503).json({
      success: false,
      statusCode: 503,
      message: `Database unavailable: ${error.message}`,
      hint: 'Check MONGODB_URI and Atlas Network Access, or remove MONGODB_URI to run in built-in demo mode.',
    });
  }

  return prodApp(req, res);
};
