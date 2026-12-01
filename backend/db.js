const mongoose = require('mongoose');

let cached = global._mongooseCache;
if (!cached) {
    cached = global._mongooseCache = { conn: null, promise: null };
}

/**
 * Connect to MongoDB with connection caching for serverless (Vercel) & local reuse.
 * @param {string} [uriOverride] - Optional MongoDB URI override (used in tests).
 * @returns {Promise<typeof mongoose>}
 */
async function connectDB(uriOverride) {
    const uri = uriOverride || process.env.MONGODB_URI;
    if (!uri) {
        throw new Error(
            'MONGODB_URI environment variable is not defined. Please set MONGODB_URI in your .env or Vercel Environment Variables.'
        );
    }

    if (cached.conn && mongoose.connection.readyState === 1) {
        return cached.conn;
    }

    if (!cached.promise) {
        const opts = {
            bufferCommands: false,
            serverSelectionTimeoutMS: 10000,
        };
        cached.promise = mongoose.connect(uri, opts).then((m) => m);
    }

    try {
        cached.conn = await cached.promise;
    } catch (err) {
        cached.promise = null;
        throw err;
    }

    return cached.conn;
}

/**
 * Gracefully close the MongoDB connection and clear the cache.
 */
async function disconnectDB() {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
    }
    cached.conn = null;
    cached.promise = null;
}

module.exports = { connectDB, disconnectDB };
