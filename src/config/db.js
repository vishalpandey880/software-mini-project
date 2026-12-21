const mongoose = require('mongoose');
const config = require('./env');

// Cache connection across serverless invocations (Vercel) and hot reloads
const globalCache = global.__arthaMongoose || (global.__arthaMongoose = { conn: null, promise: null });
let listenersAttached = false;

/**
 * Connect to MongoDB with connection reuse for both long-running Node and Vercel serverless.
 */
const connectDB = async ({ exitOnError = true } = {}) => {
  if (globalCache.conn && mongoose.connection.readyState === 1) {
    return globalCache.conn;
  }

  if (!config.MONGODB_URI) {
    const err = new Error('MONGODB_URI is not configured.');
    if (exitOnError) {
      console.error(`[Database Error] ${err.message}`);
      process.exit(1);
    }
    throw err;
  }

  if (!globalCache.promise) {
    globalCache.promise = mongoose
      .connect(config.MONGODB_URI, {
        autoIndex: config.NODE_ENV !== 'production',
        serverSelectionTimeoutMS: 10000,
      })
      .then((conn) => {
        console.log(`[Database] Connected: ${conn.connection.host} / ${conn.connection.name}`);
        return conn;
      })
      .catch((err) => {
        globalCache.promise = null;
        throw err;
      });
  }

  try {
    globalCache.conn = await globalCache.promise;

    if (!listenersAttached) {
      listenersAttached = true;
      mongoose.connection.on('error', (err) => {
        console.error(`[Database Error] Runtime error: ${err.message}`);
      });
      mongoose.connection.on('disconnected', () => {
        globalCache.conn = null;
        console.warn('[Database Warning] MongoDB disconnected.');
      });
      mongoose.connection.on('reconnected', () => {
        console.log('[Database Info] MongoDB reconnected.');
      });

      if (exitOnError) {
        const shutdown = async (signal) => {
          await mongoose.connection.close();
          console.log(`[Database] Closed on ${signal}.`);
          process.exit(0);
        };
        process.on('SIGINT', () => shutdown('SIGINT'));
        process.on('SIGTERM', () => shutdown('SIGTERM'));
      }
    }

    return globalCache.conn;
  } catch (error) {
    console.error(`[Database Error] Could not connect to MongoDB: ${error.message}`);
    console.error('Verify MONGODB_URI and MongoDB Atlas Network Access (0.0.0.0/0 for cloud hosts).');
    if (exitOnError) {
      process.exit(1);
    }
    throw error;
  }
};

module.exports = connectDB;
