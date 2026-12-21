const app = require('../src/app');
const connectDB = require('../src/config/db');

module.exports = async (req, res) => {
  // Always let health check respond immediately even before DB warms up
  if (req.url === '/api/health' || req.url === '/health') {
    return app(req, res);
  }

  try {
    await connectDB({ exitOnError: false });
  } catch (error) {
    return res.status(503).json({
      success: false,
      statusCode: 503,
      message: `Database unavailable: ${error.message}`,
      hint: 'Set MONGODB_URI (MongoDB Atlas connection string) in Vercel Environment Variables and allow 0.0.0.0/0 in Atlas Network Access.',
    });
  }

  return app(req, res);
};
